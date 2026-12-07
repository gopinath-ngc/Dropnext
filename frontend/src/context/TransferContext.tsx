import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  PeerJoinedPayload,
  SessionCreatedPayload,
  SessionJoinedPayload,
  SignalingErrorPayload,
  WebRtcIceCandidatePayload,
  WebRtcSdpPayload,
} from '@shared/protocol/signaling';
import type {
  ConnectionMode,
  FileMetadata,
  IceServerConfig,
  PeerConnection,
  SessionExpiryMinutes,
  TransferHistoryEntry,
  TransferProgress,
  TransferSession,
} from '@/types';
import type { SelectedFileEntry } from '@/components/sender/FileDropzone';
import { SignalingClient } from '@/services/signaling';
import { WebRtcPeerManager } from '@/services/webrtc';
import { ReceiverFileWriterFactory } from '@/services/fileWriter';
import {
  DEFAULT_DISK_READ_CHUNK_BYTES,
  ReceiverTransferEngine,
  SenderTransferEngine,
  type CompletedFileResult,
} from '@/services/transfer';
import {
  appendLocalHistory,
  clearLocalHistory,
  loadLocalHistory,
} from '@/services/recoveryStore';
import { getDeviceDisplayName } from '@/utils/format';

export interface AppSettings {
  deviceName: string;
  preferredConnectionMode: ConnectionMode;
  chunkSizeMb: 1 | 2 | 4;
  autoRecovery: boolean;
  defaultExpiryMinutes: SessionExpiryMinutes;
  requireReceiverApproval: boolean;
  desktopNotifications: boolean;
}

const SETTINGS_KEY = 'dropnext_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  deviceName: getDeviceDisplayName(),
  preferredConnectionMode: 'auto',
  chunkSizeMb: 2,
  autoRecovery: true,
  defaultExpiryMinutes: 60,
  requireReceiverApproval: true,
  desktopNotifications: false,
};

function loadSettings(): AppSettings {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface TransferContextValue {
  settings: AppSettings;
  updateSettings: (next: Partial<AppSettings>) => void;
  history: TransferHistoryEntry[];
  clearHistory: () => void;

  signaling: SignalingClient;
  session: TransferSession | null;
  peerConnection: PeerConnection | null;
  progress: TransferProgress | null;
  completedResults: CompletedFileResult[];
  completedDurationSeconds: number;
  completedAverageSpeedBps: number;
  destinationFolderName: string | null;
  sasConfirmedByLocal: boolean;
  sasConfirmedByRemote: boolean;
  errorMessage: string | null;
  creatingSession: boolean;
  joiningSession: boolean;

  createTransferSession: (params: {
    senderDeviceName: string;
    files: SelectedFileEntry[];
    connectionMode: ConnectionMode;
    expiryMinutes: SessionExpiryMinutes;
    requireReceiverApproval: boolean;
    password?: string;
  }) => Promise<void>;

  joinTransferSession: (params: {
    pairingCode: string;
    sessionToken?: string;
    receiverDeviceName: string;
    password?: string;
  }) => Promise<void>;

  pickDestinationFolder: () => Promise<string | null>;
  acceptIncomingTransfer: () => Promise<void>;
  rejectIncomingTransfer: () => Promise<void>;
  confirmSasMatch: () => Promise<void>;
  pauseTransfer: () => void;
  resumeTransfer: () => void;
  cancelTransfer: () => Promise<void>;
  resetSession: () => void;
  clearError: () => void;
}

const TransferContext = createContext<TransferContextValue | null>(null);

export const TransferProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [history, setHistory] = useState<TransferHistoryEntry[]>(loadLocalHistory);

  const [session, setSession] = useState<TransferSession | null>(null);
  const [peerConnection, setPeerConnection] = useState<PeerConnection | null>(null);
  const [progress, setProgress] = useState<TransferProgress | null>(null);
  const [completedResults, setCompletedResults] = useState<CompletedFileResult[]>([]);
  const [completedDurationSeconds, setCompletedDurationSeconds] = useState(0);
  const [completedAverageSpeedBps, setCompletedAverageSpeedBps] = useState(0);
  const [destinationFolderName, setDestinationFolderName] = useState<string | null>(null);
  const [sasConfirmedByLocal, setSasConfirmedByLocal] = useState(false);
  const [sasConfirmedByRemote, setSasConfirmedByRemote] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [creatingSession, setCreatingSession] = useState(false);
  const [joiningSession, setJoiningSession] = useState(false);

  const signalingRef = useRef<SignalingClient>(new SignalingClient());
  const webrtcRef = useRef<WebRtcPeerManager | null>(null);
  const senderEngineRef = useRef<SenderTransferEngine | null>(null);
  const receiverEngineRef = useRef<ReceiverTransferEngine | null>(null);
  const writerFactoryRef = useRef<ReceiverFileWriterFactory>(new ReceiverFileWriterFactory());
  const selectedSenderFilesRef = useRef<SelectedFileEntry[]>([]);
  const iceServersRef = useRef<IceServerConfig[]>([]);
  const peerTokenRef = useRef<string | null>(null);
  const sessionRef = useRef<TransferSession | null>(null);
  const peerConnectionRef = useRef<PeerConnection | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    peerConnectionRef.current = peerConnection;
  }, [peerConnection]);

  const updateSettings = useCallback((next: Partial<AppSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...next };
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
      }
      return merged;
    });
  }, []);

  const clearHistory = useCallback(() => {
    clearLocalHistory();
    setHistory([]);
  }, []);

  const recordHistory = useCallback(
    (
      currentSession: TransferSession,
      status: 'completed' | 'failed' | 'cancelled',
      results: CompletedFileResult[],
      durationSeconds: number,
      averageSpeedBps: number
    ) => {
      const entry: TransferHistoryEntry = {
        id: crypto.randomUUID(),
        sessionId: currentSession.id,
        role: currentSession.role === 'sender' ? 'sent' : 'received',
        peerDeviceName:
          currentSession.role === 'sender'
            ? currentSession.receiverDeviceName ?? 'Receiver'
            : currentSession.senderDeviceName,
        files: currentSession.files.map((f) => {
          const matched = results.find((r) => r.fileId === f.id);
          return {
            name: f.name,
            size: f.size,
            sha256Verified: matched?.verified,
          };
        }),
        totalBytes: currentSession.totalBytes,
        durationSeconds,
        averageSpeedBps,
        status,
        connectionType: peerConnectionRef.current?.transportType ?? 'unknown',
        timestamp: new Date().toISOString(),
      };
      setHistory(appendLocalHistory(entry));
    },
    []
  );

  const setupWebRtcForSession = useCallback(
    (activeSession: TransferSession, iceServers: IceServerConfig[]) => {
      webrtcRef.current?.close();
      const signaling = signalingRef.current;

      const manager = new WebRtcPeerManager(
        activeSession.id,
        activeSession.role,
        activeSession.connectionMode,
        iceServers,
        signaling,
        {
          onDataChannelOpen: (dc) => {
            if (activeSession.role === 'sender') {
              const chunkSize = (settings.chunkSizeMb || 2) * 1024 * 1024;
              const engine = new SenderTransferEngine(
                activeSession.id,
                selectedSenderFilesRef.current,
                chunkSize || DEFAULT_DISK_READ_CHUNK_BYTES,
                {
                  onProgress: (p) => {
                    setProgress(p);
                    setSession((prev) => (prev ? { ...prev, status: p.status } : prev));
                  },
                  onComplete: (results, dur, avg) => {
                    setCompletedResults(results);
                    setCompletedDurationSeconds(dur);
                    setCompletedAverageSpeedBps(avg);
                    setSession((prev) => (prev ? { ...prev, status: 'completed' } : prev));
                    recordHistory(activeSession, 'completed', results, dur, avg);
                  },
                  onError: (msg) => {
                    setErrorMessage(msg);
                    setSession((prev) => (prev ? { ...prev, status: 'failed' } : prev));
                    recordHistory(activeSession, 'failed', [], 0, 0);
                  },
                  onCancelled: (reason) => {
                    setErrorMessage(reason ?? 'Transfer cancelled.');
                    setSession((prev) => (prev ? { ...prev, status: 'cancelled' } : prev));
                    recordHistory(activeSession, 'cancelled', [], 0, 0);
                  },
                }
              );
              senderEngineRef.current = engine;
              setSession((prev) => (prev ? { ...prev, status: 'transferring' } : prev));
              void engine.run(dc);
            } else {
              const engine = new ReceiverTransferEngine(
                activeSession.id,
                activeSession.files,
                writerFactoryRef.current,
                {
                  onProgress: (p) => {
                    setProgress(p);
                    setSession((prev) => (prev ? { ...prev, status: p.status } : prev));
                  },
                  onComplete: (results, dur, avg) => {
                    setCompletedResults(results);
                    setCompletedDurationSeconds(dur);
                    setCompletedAverageSpeedBps(avg);
                    setSession((prev) => (prev ? { ...prev, status: 'completed' } : prev));
                    recordHistory(activeSession, 'completed', results, dur, avg);
                  },
                  onError: (msg) => {
                    setErrorMessage(msg);
                    setSession((prev) => (prev ? { ...prev, status: 'failed' } : prev));
                    recordHistory(activeSession, 'failed', [], 0, 0);
                  },
                  onCancelled: (reason) => {
                    setErrorMessage(reason ?? 'Transfer cancelled.');
                    setSession((prev) => (prev ? { ...prev, status: 'cancelled' } : prev));
                    recordHistory(activeSession, 'cancelled', [], 0, 0);
                  },
                }
              );
              receiverEngineRef.current = engine;
              setSession((prev) => (prev ? { ...prev, status: 'transferring' } : prev));
              engine.attachChannel(dc);
            }
          },
          onTelemetry: (t) => {
            setPeerConnection((prev) =>
              prev
                ? {
                    ...prev,
                    iceConnectionState: t.iceConnectionState,
                    dataChannelState: t.dataChannelState,
                    transportType: t.transportType,
                    quality: t.quality,
                  }
                : {
                    peerId: activeSession.id,
                    deviceName:
                      activeSession.role === 'sender'
                        ? activeSession.receiverDeviceName ?? 'Receiver'
                        : activeSession.senderDeviceName,
                    verified: false,
                    iceConnectionState: t.iceConnectionState,
                    dataChannelState: t.dataChannelState,
                    transportType: t.transportType,
                    quality: t.quality,
                  }
            );
          },
          onSasDerived: (sasCode) => {
            setPeerConnection((prev) =>
              prev
                ? { ...prev, sasVerificationCode: sasCode }
                : {
                    peerId: activeSession.id,
                    deviceName:
                      activeSession.role === 'sender'
                        ? activeSession.receiverDeviceName ?? 'Receiver'
                        : activeSession.senderDeviceName,
                    sasVerificationCode: sasCode,
                    verified: false,
                    transportType: 'unknown',
                    quality: 'unknown',
                    iceConnectionState: 'checking',
                    dataChannelState: 'connecting',
                  }
            );
          },
          onDisconnected: () => {
            if (settings.autoRecovery && sessionRef.current?.status === 'transferring') {
              setSession((prev) => (prev ? { ...prev, status: 'recovering' } : prev));
            }
          },
          onError: (msg) => {
            setErrorMessage(msg);
          },
        }
      );

      webrtcRef.current = manager;
      return manager;
    },
    [recordHistory, settings.autoRecovery, settings.chunkSizeMb]
  );

  // Subscribe to persistent signaling events
  useEffect(() => {
    const signaling = signalingRef.current;

    const unsubs = [
      signaling.on('peer:joined', (env) => {
        const p = env.payload as PeerJoinedPayload;
        setSession((prev) =>
          prev && prev.id === p.sessionId
            ? { ...prev, receiverDeviceName: p.receiverDeviceName, status: 'awaiting_approval' }
            : prev
        );
        setPeerConnection({
          peerId: p.sessionId,
          deviceName: p.receiverDeviceName,
          verified: false,
          transportType: 'unknown',
          quality: 'unknown',
          iceConnectionState: 'new',
          dataChannelState: 'connecting',
        });
      }),

      signaling.on('session:approved', (env) => {
        const p = env.payload as { sessionId: string; approved: boolean; reason?: string };
        const current = sessionRef.current;
        if (!current || current.id !== p.sessionId) return;
        if (!p.approved) {
          setErrorMessage(p.reason ?? 'The receiver rejected the transfer.');
          setSession((prev) => (prev ? { ...prev, status: 'rejected' } : prev));
          return;
        }
        setSession((prev) => (prev ? { ...prev, status: 'connecting' } : prev));
        const mgr = setupWebRtcForSession(current, iceServersRef.current);
        void mgr.createAndSendOffer();
      }),

      signaling.on('webrtc:offer', (env) => {
        const p = env.payload as WebRtcSdpPayload;
        const current = sessionRef.current;
        if (!current || current.id !== p.sessionId) return;
        const mgr = webrtcRef.current ?? setupWebRtcForSession(current, iceServersRef.current);
        void mgr.handleRemoteOffer(p.sdp);
      }),

      signaling.on('webrtc:answer', (env) => {
        const p = env.payload as WebRtcSdpPayload;
        void webrtcRef.current?.handleRemoteAnswer(p.sdp);
      }),

      signaling.on('webrtc:ice-candidate', (env) => {
        const p = env.payload as WebRtcIceCandidatePayload;
        void webrtcRef.current?.handleRemoteIceCandidate(p.candidate);
      }),

      signaling.on('peer:sas-confirmed', (env) => {
        const p = env.payload as { confirmed: boolean };
        if (p.confirmed) {
          setSasConfirmedByRemote(true);
        }
      }),

      signaling.on('session:cancelled', (env) => {
        const p = env.payload as { by: string; reason?: string };
        setErrorMessage(p.reason ?? `Transfer cancelled by ${p.by}.`);
        setSession((prev) => (prev ? { ...prev, status: 'cancelled' } : prev));
        webrtcRef.current?.close();
      }),

      signaling.on('session:expired', () => {
        setErrorMessage('This transfer session has expired.');
        setSession((prev) => (prev ? { ...prev, status: 'expired' } : prev));
        webrtcRef.current?.close();
      }),

      signaling.on('peer:disconnected', (env) => {
        const payload = env.payload as { localSocketClosed?: boolean; by?: string };
        if (payload.localSocketClosed) return;
        const current = sessionRef.current;
        if (current && current.status === 'transferring') {
          setErrorMessage(`${payload.by ?? 'Peer'} disconnected. Waiting for reconnection…`);
          setSession((prev) => (prev ? { ...prev, status: 'recovering' } : prev));
        }
      }),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [setupWebRtcForSession]);

  const createTransferSession = useCallback(
    async (params: {
      senderDeviceName: string;
      files: SelectedFileEntry[];
      connectionMode: ConnectionMode;
      expiryMinutes: SessionExpiryMinutes;
      requireReceiverApproval: boolean;
      password?: string;
    }) => {
      setErrorMessage(null);
      setCreatingSession(true);
      setCompletedResults([]);
      setProgress(null);
      setSasConfirmedByLocal(false);
      setSasConfirmedByRemote(false);

      selectedSenderFilesRef.current = params.files;
      const filesMeta: FileMetadata[] = params.files.map((e) => e.metadata);
      const totalBytes = filesMeta.reduce((sum, f) => sum + f.size, 0);

      try {
        const signaling = signalingRef.current;
        await signaling.connect();

        const created = await new Promise<SessionCreatedPayload>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            unsubCreated();
            unsubErr();
            reject(new Error('Timed out waiting for signaling server to create session.'));
          }, 8000);

          const unsubCreated = signaling.on('session:created', (env) => {
            window.clearTimeout(timeout);
            unsubCreated();
            unsubErr();
            resolve(env.payload as SessionCreatedPayload);
          });

          const unsubErr = signaling.on('error', (env) => {
            window.clearTimeout(timeout);
            unsubCreated();
            unsubErr();
            const err = env.payload as SignalingErrorPayload;
            reject(new Error(err.message));
          });

          void signaling
            .send('session:create', {
              senderDeviceName: params.senderDeviceName,
              files: filesMeta,
              totalBytes,
              connectionMode: params.connectionMode,
              expiryMinutes: params.expiryMinutes,
              requireReceiverApproval: params.requireReceiverApproval,
              ...(params.password ? { password: params.password } : {}),
            })
            .catch((err) => {
              window.clearTimeout(timeout);
              unsubCreated();
              unsubErr();
              reject(err);
            });
        });

        iceServersRef.current = created.iceServers;
        peerTokenRef.current = created.peerToken;
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const invitationUrl = `${origin}${created.invitationPath}`;

        setSession({
          id: created.sessionId,
          role: 'sender',
          status: 'waiting_for_peer',
          connectionMode: params.connectionMode,
          expiryMinutes: params.expiryMinutes,
          requireReceiverApproval: params.requireReceiverApproval,
          passwordProtected: created.passwordProtected,
          senderDeviceName: params.senderDeviceName,
          files: filesMeta,
          totalBytes,
          createdAt: new Date().toISOString(),
          expiresAt: created.expiresAt,
          credentials: {
            sessionId: created.sessionId,
            pairingCode: created.pairingCode,
            sessionToken: created.sessionToken,
            invitationUrl,
            expiresAt: created.expiresAt,
            passwordProtected: created.passwordProtected,
          },
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to create transfer session.'
        );
        throw err;
      } finally {
        setCreatingSession(false);
      }
    },
    []
  );

  const joinTransferSession = useCallback(
    async (params: {
      pairingCode: string;
      sessionToken?: string;
      receiverDeviceName: string;
      password?: string;
    }) => {
      setErrorMessage(null);
      setJoiningSession(true);
      setCompletedResults([]);
      setProgress(null);
      setSasConfirmedByLocal(false);
      setSasConfirmedByRemote(false);

      try {
        const signaling = signalingRef.current;
        await signaling.connect();

        const joined = await new Promise<SessionJoinedPayload>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            unsubJoined();
            unsubErr();
            reject(new Error('Timed out waiting for session lookup.'));
          }, 8000);

          const unsubJoined = signaling.on('session:joined', (env) => {
            window.clearTimeout(timeout);
            unsubJoined();
            unsubErr();
            resolve(env.payload as SessionJoinedPayload);
          });

          const unsubErr = signaling.on('error', (env) => {
            window.clearTimeout(timeout);
            unsubJoined();
            unsubErr();
            const err = env.payload as SignalingErrorPayload;
            reject(new Error(err.message));
          });

          void signaling
            .send('session:join', {
              pairingCode: params.pairingCode,
              ...(params.sessionToken ? { sessionToken: params.sessionToken } : {}),
              receiverDeviceName: params.receiverDeviceName,
              ...(params.password ? { password: params.password } : {}),
            })
            .catch((err) => {
              window.clearTimeout(timeout);
              unsubJoined();
              unsubErr();
              reject(err);
            });
        });

        iceServersRef.current = joined.iceServers;
        peerTokenRef.current = joined.peerToken;

        const newSession: TransferSession = {
          id: joined.sessionId,
          role: 'receiver',
          status: 'awaiting_approval',
          connectionMode: joined.connectionMode,
          expiryMinutes: 60,
          requireReceiverApproval: joined.requireReceiverApproval,
          passwordProtected: Boolean(params.password),
          senderDeviceName: joined.senderDeviceName,
          receiverDeviceName: joined.receiverDeviceName,
          files: joined.files,
          totalBytes: joined.totalBytes,
          createdAt: new Date().toISOString(),
          expiresAt: joined.expiresAt,
        };
        setSession(newSession);
        setPeerConnection({
          peerId: joined.sessionId,
          deviceName: joined.senderDeviceName,
          verified: false,
          transportType: 'unknown',
          quality: 'unknown',
          iceConnectionState: 'new',
          dataChannelState: 'connecting',
        });
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to join transfer session.');
        throw err;
      } finally {
        setJoiningSession(false);
      }
    },
    []
  );

  const pickDestinationFolder = useCallback(async () => {
    const name = await writerFactoryRef.current.promptDestinationFolder();
    setDestinationFolderName(name);
    return name;
  }, []);

  const acceptIncomingTransfer = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || current.role !== 'receiver') return;
    setErrorMessage(null);
    setupWebRtcForSession(current, iceServersRef.current);
    setSession((prev) => (prev ? { ...prev, status: 'connecting' } : prev));
    await signalingRef.current.send(
      'session:approve',
      { sessionId: current.id, approved: true },
      current.id
    );
  }, [setupWebRtcForSession]);

  const rejectIncomingTransfer = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || current.role !== 'receiver') return;
    await signalingRef.current.send(
      'session:approve',
      { sessionId: current.id, approved: false, reason: 'Transfer declined by receiver' },
      current.id
    );
    webrtcRef.current?.close();
    setSession((prev) => (prev ? { ...prev, status: 'rejected' } : prev));
  }, []);

  const confirmSasMatch = useCallback(async () => {
    const current = sessionRef.current;
    const sasCode = peerConnectionRef.current?.sasVerificationCode;
    if (!current || !sasCode) return;
    setSasConfirmedByLocal(true);
    setPeerConnection((prev) => (prev ? { ...prev, verified: true } : prev));
    await signalingRef.current.send(
      'peer:sas-confirm',
      { sessionId: current.id, confirmed: true, sasCode },
      current.id
    );
  }, []);

  const pauseTransfer = useCallback(() => {
    const dc = webrtcRef.current?.dataChannel ?? null;
    if (sessionRef.current?.role === 'sender') {
      senderEngineRef.current?.setPaused(true, dc, true);
    } else {
      receiverEngineRef.current?.pause(dc);
    }
  }, []);

  const resumeTransfer = useCallback(() => {
    const dc = webrtcRef.current?.dataChannel ?? null;
    if (sessionRef.current?.role === 'sender') {
      senderEngineRef.current?.setPaused(false, dc, true);
    } else {
      receiverEngineRef.current?.resume(dc);
    }
  }, []);

  const cancelTransfer = useCallback(async () => {
    const current = sessionRef.current;
    const dc = webrtcRef.current?.dataChannel ?? null;
    if (current?.role === 'sender') {
      senderEngineRef.current?.cancel(dc, 'Cancelled by sender');
    } else if (current?.role === 'receiver') {
      await receiverEngineRef.current?.cancel(dc, 'Cancelled by receiver');
    }
    if (current) {
      await signalingRef.current
        .send('session:cancel', { sessionId: current.id, reason: 'Cancelled by user' }, current.id)
        .catch(() => undefined);
    }
    webrtcRef.current?.close();
    setSession((prev) => (prev ? { ...prev, status: 'cancelled' } : prev));
  }, []);

  const resetSession = useCallback(() => {
    webrtcRef.current?.close();
    webrtcRef.current = null;
    senderEngineRef.current = null;
    receiverEngineRef.current = null;
    selectedSenderFilesRef.current = [];
    setSession(null);
    setPeerConnection(null);
    setProgress(null);
    setCompletedResults([]);
    setSasConfirmedByLocal(false);
    setSasConfirmedByRemote(false);
    setErrorMessage(null);
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  return (
    <TransferContext.Provider
      value={{
        settings,
        updateSettings,
        history,
        clearHistory,
        signaling: signalingRef.current,
        session,
        peerConnection,
        progress,
        completedResults,
        completedDurationSeconds,
        completedAverageSpeedBps,
        destinationFolderName,
        sasConfirmedByLocal,
        sasConfirmedByRemote,
        errorMessage,
        creatingSession,
        joiningSession,
        createTransferSession,
        joinTransferSession,
        pickDestinationFolder,
        acceptIncomingTransfer,
        rejectIncomingTransfer,
        confirmSasMatch,
        pauseTransfer,
        resumeTransfer,
        cancelTransfer,
        resetSession,
        clearError,
      }}
    >
      {children}
    </TransferContext.Provider>
  );
};

export function useTransferContext(): TransferContextValue {
  const ctx = useContext(TransferContext);
  if (!ctx) {
    throw new Error('useTransferContext must be used inside TransferProvider');
  }
  return ctx;
}
