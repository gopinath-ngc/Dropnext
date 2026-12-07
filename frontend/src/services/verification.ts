import { createSHA256, type IHasher } from 'hash-wasm';

export class StreamingSha256 {
  private hasher: IHasher | null = null;

  async init(): Promise<void> {
    this.hasher = await createSHA256();
    this.hasher.init();
  }

  update(chunk: Uint8Array): void {
    if (!this.hasher) {
      throw new Error('StreamingSha256 not initialized');
    }
    this.hasher.update(chunk);
  }

  digestHex(): string {
    if (!this.hasher) {
      throw new Error('StreamingSha256 not initialized');
    }
    return this.hasher.digest('hex');
  }
}

export async function computeFileSha256Streaming(
  file: File,
  chunkSizeBytes = 2 * 1024 * 1024,
  onProgress?: (hashedBytes: number) => void
): Promise<string> {
  const hasher = await createSHA256();
  hasher.init();

  let offset = 0;
  while (offset < file.size) {
    const end = Math.min(offset + chunkSizeBytes, file.size);
    const buffer = await file.slice(offset, end).arrayBuffer();
    hasher.update(new Uint8Array(buffer));
    offset = end;
    onProgress?.(offset);
  }

  return hasher.digest('hex');
}
