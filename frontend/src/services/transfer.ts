import type { FileMetadata, TransferProgress } from '@/types';
import type { SelectedFileEntry } from '@/components/sender/FileDropzone';
import { StreamingSha256 } from './verification';
import { ReceiverFileWriterFactory, type ActiveFileWriteSession } from './fileWriter';
import { clearSessionRecovery, loadRecoveryState, saveRecoveryState } from './recoveryStore';

/**
 * Binary frame layout (16-byte header + payload):
 *   bytes 0..3   uint32  fileIndex
 *   bytes 4..7   uint32  packetIndex
 *   bytes 8..15  float64 byteOffset (exact up to 2^53 bytes = 9 PB)
 *   bytes 16..   raw file bytes
 */
const HEADER_SIZE = 16;
export const DEFAULT_DISK_READ_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB disk slice
export const DATACHANNEL_PACKET_BYTES = 64 * 1024; // 64 KB SCTP-friendly binary frame
const HIGH_WATER_BUFFER_BYTES = 8 * 1024 * 1024; // 8 MB pipeline ceiling

export function encodeDataPacket(
  fileIndex: number,
  packetIndex: number,
  byteOffset: number,
  payload: Uint8Array
): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_SIZE + payload.byteLength);
  const view = new DataView(buffer);
  view.setUint32(0, fileIndex, false);
  view.setUint32(4, packetIndex, false);
  view.setFloat64(8, byteOffset, false);
  new Uint8Array(buffer, HEADER_SIZE).set(payload);
  return buffer;
}

export function decodeDataPacket(buffer: ArrayBuffer): {
  fileIndex: number;
  packetIndex: number;
  byteOffset: number;
  payload: Uint8Array;
} {
  if (buffer.byteLength < HEADER_SIZE) {
    throw new Error('Corrupted DropNext binary frame: shorter than 16-byte header.');
  }
  const view = new DataView(buffer);
  return {
    fileIndex: view.getUint32(0, false),
    packetIndex: view.getUint32(4, false),
    byteOffset: view.getFloat64(8, false),
    payload: new Uint8Array(buffer, HEADER_SIZE),
  };
}

type ControlMessage =
  | { type: 'file:start'; fileIndex: number; fileId: string; startOffset: number }
  | { type: 'file:hash'; fileIndex: number; fileId: string; sha256: string }
  | { type: 'file:ack'; fileIndex: number; fileId: string; verified: boolean; actualSha256: string }
  | { type: 'resume:request'; fileId: string; resumeOffset: number }
  | { type: 'transfer:pause' }
  | { type: 'transfer:resume' }
  | { type: 'transfer:cancel'; reason?: string }
  | { type: 'transfer:complete' };

export interface CompletedFileResult {
  fileId: string;
  fileName: string;
  size: number;
  expectedSha256?: string;
  actualSha256: string;
  verified: boolean;
  downloadUrl?: string;
  savedToFolder: boolean;
}

export interface TransferEngineCallbacks {
  onProgress: (progress: TransferProgress) => void;
  onComplete: (results: CompletedFileResult[], durationSeconds: number, averageSpeedBps: number) => void;
  onError: (message: string) => void;
  onCancelled: (reason?: string) => void;
}

class SpeedTracker {
  private samples: Array<{ t: number; bytes: number }> = [];
  private startTime = performance.now();
  private peakBps = 0;

  record(totalBytesTransferred: number): {
    currentSpeedBps: number;
    averageSpeedBps: number;
    peakSpeedBps: number;
  } {
    const now = performance.now();
    this.samples.push({ t: now, bytes: totalBytesTransferred });
    const cutoff = now - 2000;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }

    let currentSpeedBps = 0;
    if (this.samples.length >= 2) {
      const first = this.samples[0];
      const last = this.samples[this.samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.05) {
        currentSpeedBps = Math.max(0, (last.bytes - first.bytes) / dt);
      }
    }

    const totalElapsed = Math.max(0.1, (now - this.startTime) / 1000);
    const averageSpeedBps = totalBytesTransferred / totalElapsed;
    if (currentSpeedBps > this.peakBps) {
      this.peakBps = currentSpeedBps;
    }

    return {
      currentSpeedBps,
      averageSpeedBps,
      peakSpeedBps: this.peakBps,
    };
  }

  getElapsedSeconds(): number {
    return Math.max(0.1, (performance.now() - this.startTime) / 1000);
  }
}

async function waitForBufferDrain(dc: RTCDataChannel): Promise<void> {
  if (dc.bufferedAmount < HIGH_WATER_BUFFER_BYTES) return;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      dc.removeEventListener('bufferedamountlow', onLow);
      window.clearInterval(poll);
      resolve();
    };
    const onLow = () => {
      if (dc.bufferedAmount < HIGH_WATER_BUFFER_BYTES) done();
    };
    const poll = window.setInterval(() => {
      if (dc.readyState !== 'open') {
        settled = true;
        dc.removeEventListener('bufferedamountlow', onLow);
        window.clearInterval(poll);
        reject(new Error('DataChannel closed during transfer.'));
        return;
      }
      if (dc.bufferedAmount < HIGH_WATER_BUFFER_BYTES) {
        done();
      }
    }, 25);

    dc.addEventListener('bufferedamountlow', onLow);
  });
}

export class SenderTransferEngine {
  private paused = false;
  private cancelled = false;
  private pauseWaiters: Array<() => void> = [];
  private pendingAckResolvers = new Map<string, (ack: { verified: boolean; actualSha256: string }) => void>();
  private resumeOffsets = new Map<string, number>();
  private progressState: TransferProgress;
  private speedTracker = new SpeedTracker();
  private completedResults: CompletedFileResult[] = [];

  constructor(
    private readonly sessionId: string,
    private readonly files: SelectedFileEntry[],
    private readonly diskChunkSize: number,
    private readonly callbacks: TransferEngineCallbacks
  ) {
    const totalBytes = files.reduce((sum, f) => sum + f.metadata.size, 0);
    this.progressState = {
      sessionId,
      status: 'transferring',
      bytesTransferred: 0,
      totalBytes,
      percentage: 0,
      currentSpeedBps: 0,
      averageSpeedBps: 0,
      peakSpeedBps: 0,
      estimatedRemainingSeconds: null,
      completedFilesCount: 0,
      totalFilesCount: files.length,
      currentFileId: files[0]?.metadata.id ?? null,
      files: files.map((f) => ({
        fileId: f.metadata.id,
        fileName: f.metadata.name,
        bytesTransferred: 0,
        totalBytes: f.metadata.size,
        percentage: 0,
        status: 'waiting_for_peer',
      })),
    };
  }

  attachChannel(dc: RTCDataChannel): void {
    dc.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      try {
        const msg = JSON.parse(event.data) as ControlMessage;
        if (msg.type === 'file:ack') {
          const resolver = this.pendingAckResolvers.get(msg.fileId);
          if (resolver) {
            this.pendingAckResolvers.delete(msg.fileId);
            resolver({ verified: msg.verified, actualSha256: msg.actualSha256 });
          }
        } else if (msg.type === 'resume:request') {
          this.resumeOffsets.set(msg.fileId, msg.resumeOffset);
        } else if (msg.type === 'transfer:pause') {
          this.setPaused(true, dc, false);
        } else if (msg.type === 'transfer:resume') {
          this.setPaused(false, dc, false);
        } else if (msg.type === 'transfer:cancel') {
          this.cancelled = true;
          this.releasePauseWaiters();
          this.callbacks.onCancelled(msg.reason ?? 'Cancelled by receiver');
        }
      } catch {
        // Ignore malformed control frame
      }
    };
  }

  async run(dc: RTCDataChannel): Promise<void> {
    this.attachChannel(dc);
    this.speedTracker = new SpeedTracker();

    try {
      for (let fileIndex = 0; fileIndex < this.files.length; fileIndex += 1) {
        if (this.cancelled) return;
        const entry = this.files[fileIndex];
        const file = entry.file;
        const meta = entry.metadata;
        const fileProgress = this.progressState.files[fileIndex];
        fileProgress.status = 'transferring';
        this.progressState.currentFileId = meta.id;

        const startOffset = Math.min(this.resumeOffsets.get(meta.id) ?? 0, file.size);
        fileProgress.bytesTransferred = startOffset;

        dc.send(
          JSON.stringify({
            type: 'file:start',
            fileIndex,
            fileId: meta.id,
            startOffset,
          } satisfies ControlMessage)
        );

        const hasher = new StreamingSha256();
        await hasher.init();

        // If resuming mid-file, hash prefix cleanly in streaming slices so final SHA-256 matches full file
        if (startOffset > 0) {
          let preOffset = 0;
          while (preOffset < startOffset) {
            const preEnd = Math.min(preOffset + this.diskChunkSize, startOffset);
            const preBuf = await file.slice(preOffset, preEnd).arrayBuffer();
            hasher.update(new Uint8Array(preBuf));
            preOffset = preEnd;
          }
        }

        let offset = startOffset;
        let packetIndex = Math.floor(startOffset / DATACHANNEL_PACKET_BYTES);
        let lastUiEmit = 0;

        while (offset < file.size) {
          await this.waitIfPaused();
          if (this.cancelled) return;
          if (dc.readyState !== 'open') {
            throw new Error('Connection interrupted while streaming file chunks.');
          }

          const sliceEnd = Math.min(offset + this.diskChunkSize, file.size);
          const diskBuffer = await file.slice(offset, sliceEnd).arrayBuffer();
          const sliceBytes = new Uint8Array(diskBuffer);
          hasher.update(sliceBytes);

          for (let inner = 0; inner < sliceBytes.byteLength; inner += DATACHANNEL_PACKET_BYTES) {
            await this.waitIfPaused();
            if (this.cancelled) return;
            await waitForBufferDrain(dc);

            const frameEnd = Math.min(inner + DATACHANNEL_PACKET_BYTES, sliceBytes.byteLength);
            const payload = sliceBytes.subarray(inner, frameEnd);
            const frame = encodeDataPacket(fileIndex, packetIndex, offset + inner, payload);
            dc.send(frame);

            packetIndex += 1;
            const newFileBytes = offset + frameEnd;
            fileProgress.bytesTransferred = newFileBytes;
            fileProgress.percentage = file.size === 0 ? 100 : (newFileBytes / file.size) * 100;

            const now = performance.now();
            if (now - lastUiEmit >= 120 || newFileBytes === file.size) {
              lastUiEmit = now;
              this.emitOverallProgress();
            }
          }

          offset = sliceEnd;
        }

        fileProgress.status = 'verifying';
        this.emitOverallProgress();

        const expectedSha256 = hasher.digestHex();
        dc.send(
          JSON.stringify({
            type: 'file:hash',
            fileIndex,
            fileId: meta.id,
            sha256: expectedSha256,
          } satisfies ControlMessage)
        );

        const ack = await new Promise<{ verified: boolean; actualSha256: string }>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            this.pendingAckResolvers.delete(meta.id);
            reject(new Error(`Timed out waiting for receiver verification of ${meta.name}.`));
          }, 120_000);

          this.pendingAckResolvers.set(meta.id, (res) => {
            window.clearTimeout(timeout);
            resolve(res);
          });
        });

        fileProgress.status = ack.verified ? 'completed' : 'failed';
        fileProgress.expectedSha256 = expectedSha256;
        fileProgress.actualSha256 = ack.actualSha256;
        fileProgress.sha256Verified = ack.verified;
        this.progressState.completedFilesCount += 1;
        this.completedResults.push({
          fileId: meta.id,
          fileName: meta.name,
          size: meta.size,
          expectedSha256,
          actualSha256: ack.actualSha256,
          verified: ack.verified,
          savedToFolder: false,
        });

        if (!ack.verified) {
          throw new Error(
            `SHA-256 verification failed for ${meta.name} (expected ${expectedSha256.slice(0, 12)}..., got ${ack.actualSha256.slice(0, 12)}...).`
          );
        }
        this.emitOverallProgress();
      }

      dc.send(JSON.stringify({ type: 'transfer:complete' } satisfies ControlMessage));
      this.progressState.status = 'completed';
      this.progressState.percentage = 100;
      this.emitOverallProgress();

      const durationSeconds = this.speedTracker.getElapsedSeconds();
      const avgSpeed = this.progressState.totalBytes / durationSeconds;
      await clearSessionRecovery(this.sessionId);
      this.callbacks.onComplete(this.completedResults, durationSeconds, avgSpeed);
    } catch (err) {
      if (!this.cancelled) {
        this.progressState.status = 'recovering';
        this.emitOverallProgress();
        this.callbacks.onError(
          err instanceof Error ? err.message : 'Unexpected sender transfer error.'
        );
      }
    }
  }

  setPaused(paused: boolean, dc?: RTCDataChannel | null, notifyPeer = true): void {
    this.paused = paused;
    this.progressState.status = paused ? 'paused' : 'transferring';
    if (!paused) {
      this.releasePauseWaiters();
    }
    if (notifyPeer && dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: paused ? 'transfer:pause' : 'transfer:resume' }));
    }
    this.emitOverallProgress();
  }

  cancel(dc?: RTCDataChannel | null, reason = 'Cancelled by sender'): void {
    this.cancelled = true;
    this.releasePauseWaiters();
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'transfer:cancel', reason } satisfies ControlMessage));
    }
    this.progressState.status = 'cancelled';
    this.callbacks.onCancelled(reason);
  }

  private releasePauseWaiters(): void {
    while (this.pauseWaiters.length > 0) {
      this.pauseWaiters.shift()?.();
    }
  }

  private async waitIfPaused(): Promise<void> {
    while (this.paused && !this.cancelled) {
      await new Promise<void>((resolve) => {
        this.pauseWaiters.push(resolve);
      });
    }
  }

  private emitOverallProgress(): void {
    const transferred = this.progressState.files.reduce((sum, f) => sum + f.bytesTransferred, 0);
    const total = this.progressState.totalBytes;
    const speeds = this.speedTracker.record(transferred);
    const remainingBytes = Math.max(0, total - transferred);
    const eta =
      speeds.currentSpeedBps > 1024
        ? Math.ceil(remainingBytes / speeds.currentSpeedBps)
        : speeds.averageSpeedBps > 1024
          ? Math.ceil(remainingBytes / speeds.averageSpeedBps)
          : null;

    this.progressState = {
      ...this.progressState,
      bytesTransferred: transferred,
      percentage: total === 0 ? 100 : (transferred / total) * 100,
      currentSpeedBps: speeds.currentSpeedBps,
      averageSpeedBps: speeds.averageSpeedBps,
      peakSpeedBps: speeds.peakSpeedBps,
      estimatedRemainingSeconds: eta,
    };
    this.callbacks.onProgress({ ...this.progressState, files: [...this.progressState.files] });
  }
}

export class ReceiverTransferEngine {
  private activeWriter: ActiveFileWriteSession | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private progressState: TransferProgress;
  private speedTracker = new SpeedTracker();
  private completedResults: CompletedFileResult[] = [];
  private lastUiEmit = 0;

  constructor(
    private readonly sessionId: string,
    private readonly files: FileMetadata[],
    private readonly writerFactory: ReceiverFileWriterFactory,
    private readonly callbacks: TransferEngineCallbacks
  ) {
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    this.progressState = {
      sessionId,
      status: 'transferring',
      bytesTransferred: 0,
      totalBytes,
      percentage: 0,
      currentSpeedBps: 0,
      averageSpeedBps: 0,
      peakSpeedBps: 0,
      estimatedRemainingSeconds: null,
      completedFilesCount: 0,
      totalFilesCount: files.length,
      currentFileId: files[0]?.id ?? null,
      files: files.map((f) => ({
        fileId: f.id,
        fileName: f.name,
        bytesTransferred: 0,
        totalBytes: f.size,
        percentage: 0,
        status: 'waiting_for_peer',
      })),
    };
  }

  attachChannel(dc: RTCDataChannel): void {
    this.speedTracker = new SpeedTracker();

    // Report any previously saved resume offsets on reconnect
    void this.sendResumeOffsets(dc);

    dc.onmessage = (event) => {
      if (typeof event.data === 'string') {
        this.writeChain = this.writeChain.then(() => this.handleControlMessage(event.data as string, dc));
      } else if (event.data instanceof ArrayBuffer) {
        this.writeChain = this.writeChain.then(() => this.handleBinaryFrame(event.data as ArrayBuffer));
      }
    };
  }

  private async sendResumeOffsets(dc: RTCDataChannel): Promise<void> {
    for (const meta of this.files) {
      const rec = await loadRecoveryState(this.sessionId, meta.id);
      if (rec && rec.bytesWritten > 0 && rec.bytesWritten < meta.size && dc.readyState === 'open') {
        dc.send(
          JSON.stringify({
            type: 'resume:request',
            fileId: meta.id,
            resumeOffset: rec.bytesWritten,
          } satisfies ControlMessage)
        );
      }
    }
  }

  private async handleControlMessage(raw: string, dc: RTCDataChannel): Promise<void> {
    let msg: ControlMessage;
    try {
      msg = JSON.parse(raw) as ControlMessage;
    } catch {
      return;
    }

    if (msg.type === 'file:start') {
      const meta = this.files[msg.fileIndex];
      if (!meta) return;
      this.progressState.currentFileId = meta.id;
      this.progressState.files[msg.fileIndex].status = 'transferring';
      this.activeWriter = await this.writerFactory.openFileWriter({
        fileId: meta.id,
        fileName: meta.name,
        relativePath: meta.relativePath,
        totalSize: meta.size,
        resumeOffset: msg.startOffset,
      });
      this.emitProgress(true);
    } else if (msg.type === 'file:hash') {
      const meta = this.files[msg.fileIndex];
      const fileProgress = this.progressState.files[msg.fileIndex];
      if (!meta || !fileProgress || !this.activeWriter) return;

      fileProgress.status = 'verifying';
      this.emitProgress(true);

      const finalized = await this.activeWriter.finalize();
      this.activeWriter = null;

      const verified = finalized.sha256Hex.toLowerCase() === msg.sha256.toLowerCase();
      fileProgress.status = verified ? 'completed' : 'failed';
      fileProgress.expectedSha256 = msg.sha256;
      fileProgress.actualSha256 = finalized.sha256Hex;
      fileProgress.sha256Verified = verified;
      this.progressState.completedFilesCount += 1;

      this.completedResults.push({
        fileId: meta.id,
        fileName: meta.name,
        size: meta.size,
        expectedSha256: msg.sha256,
        actualSha256: finalized.sha256Hex,
        verified,
        downloadUrl: finalized.downloadUrl,
        savedToFolder: finalized.savedToFolder,
      });

      if (dc.readyState === 'open') {
        dc.send(
          JSON.stringify({
            type: 'file:ack',
            fileIndex: msg.fileIndex,
            fileId: msg.fileId,
            verified,
            actualSha256: finalized.sha256Hex,
          } satisfies ControlMessage)
        );
      }

      if (!verified) {
        this.callbacks.onError(
          `SHA-256 integrity mismatch on ${meta.name}. File may be corrupted.`
        );
      }
      this.emitProgress(true);
    } else if (msg.type === 'transfer:pause') {
      this.progressState.status = 'paused';
      this.emitProgress(true);
    } else if (msg.type === 'transfer:resume') {
      this.progressState.status = 'transferring';
      this.emitProgress(true);
    } else if (msg.type === 'transfer:cancel') {
      await this.activeWriter?.abort();
      this.activeWriter = null;
      this.progressState.status = 'cancelled';
      this.callbacks.onCancelled(msg.reason ?? 'Cancelled by sender');
    } else if (msg.type === 'transfer:complete') {
      this.progressState.status = 'completed';
      this.progressState.percentage = 100;
      this.emitProgress(true);
      const durationSeconds = this.speedTracker.getElapsedSeconds();
      const avgSpeed = this.progressState.totalBytes / durationSeconds;
      await clearSessionRecovery(this.sessionId);
      this.callbacks.onComplete(this.completedResults, durationSeconds, avgSpeed);
    }
  }

  private async handleBinaryFrame(buffer: ArrayBuffer): Promise<void> {
    if (!this.activeWriter) return;
    const { fileIndex, packetIndex, byteOffset, payload } = decodeDataPacket(buffer);
    const meta = this.files[fileIndex];
    const fileProgress = this.progressState.files[fileIndex];
    if (!meta || !fileProgress) return;

    await this.activeWriter.writeChunk(byteOffset, payload);

    const newBytes = Math.min(meta.size, byteOffset + payload.byteLength);
    fileProgress.bytesTransferred = Math.max(fileProgress.bytesTransferred, newBytes);
    fileProgress.percentage = meta.size === 0 ? 100 : (fileProgress.bytesTransferred / meta.size) * 100;

    // Persist recovery checkpoint every ~4 MB (every 64 packets)
    if (packetIndex % 64 === 0) {
      void saveRecoveryState({
        key: `${this.sessionId}:${meta.id}`,
        sessionId: this.sessionId,
        fileId: meta.id,
        fileName: meta.name,
        totalSize: meta.size,
        packetSize: DATACHANNEL_PACKET_BYTES,
        confirmedOffsets: [fileProgress.bytesTransferred],
        bytesWritten: fileProgress.bytesTransferred,
        updatedAt: Date.now(),
      });
    }

    this.emitProgress(false);
  }

  pause(dc: RTCDataChannel | null): void {
    this.progressState.status = 'paused';
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'transfer:pause' } satisfies ControlMessage));
    }
    this.emitProgress(true);
  }

  resume(dc: RTCDataChannel | null): void {
    this.progressState.status = 'transferring';
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'transfer:resume' } satisfies ControlMessage));
    }
    this.emitProgress(true);
  }

  async cancel(dc: RTCDataChannel | null, reason = 'Cancelled by receiver'): Promise<void> {
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'transfer:cancel', reason } satisfies ControlMessage));
    }
    await this.activeWriter?.abort();
    this.activeWriter = null;
    this.progressState.status = 'cancelled';
    this.callbacks.onCancelled(reason);
  }

  private emitProgress(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastUiEmit < 120) return;
    this.lastUiEmit = now;

    const transferred = this.progressState.files.reduce((sum, f) => sum + f.bytesTransferred, 0);
    const total = this.progressState.totalBytes;
    const speeds = this.speedTracker.record(transferred);
    const remainingBytes = Math.max(0, total - transferred);
    const eta =
      speeds.currentSpeedBps > 1024
        ? Math.ceil(remainingBytes / speeds.currentSpeedBps)
        : speeds.averageSpeedBps > 1024
          ? Math.ceil(remainingBytes / speeds.averageSpeedBps)
          : null;

    this.progressState = {
      ...this.progressState,
      bytesTransferred: transferred,
      percentage: total === 0 ? 100 : (transferred / total) * 100,
      currentSpeedBps: speeds.currentSpeedBps,
      averageSpeedBps: speeds.averageSpeedBps,
      peakSpeedBps: speeds.peakSpeedBps,
      estimatedRemainingSeconds: eta,
    };
    this.callbacks.onProgress({ ...this.progressState, files: [...this.progressState.files] });
  }
}
