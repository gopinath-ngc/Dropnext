import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { FileDropzone, type SelectedFileEntry } from '@/components/sender/FileDropzone';
import { SelectedFileList } from '@/components/sender/SelectedFileList';
import {
  SessionConfigPanel,
  type SessionConfigState,
} from '@/components/sender/SessionConfigPanel';
import { SessionShareStatus } from '@/components/sender/SessionShareStatus';
import { useTransferContext } from '@/context/TransferContext';

export const CreateTransferPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    settings,
    session,
    creatingSession,
    errorMessage,
    createTransferSession,
    cancelTransfer,
    resetSession,
    clearError,
  } = useTransferContext();

  const [files, setFiles] = useState<SelectedFileEntry[]>([]);
  const [config, setConfig] = useState<SessionConfigState>(() => ({
    senderDeviceName: settings.deviceName,
    expiryMinutes: settings.defaultExpiryMinutes,
    passwordEnabled: false,
    password: '',
    requireReceiverApproval: settings.requireReceiverApproval,
    connectionMode: settings.preferredConnectionMode,
  }));
  const [validationError, setValidationError] = useState<string | null>(null);

  const totalBytes = useMemo(
    () => files.reduce((sum, entry) => sum + entry.metadata.size, 0),
    [files]
  );

  // Navigate automatically to the live Transfer Dashboard once receiver approves and WebRTC connects
  useEffect(() => {
    if (
      session &&
      session.role === 'sender' &&
      (session.status === 'connecting' ||
        session.status === 'transferring' ||
        session.status === 'completed')
    ) {
      navigate('/transfer');
    }
  }, [navigate, session]);

  const handleAddFiles = (incoming: SelectedFileEntry[]) => {
    setFiles((prev) => [...prev, ...incoming]);
    setValidationError(null);
    clearError();
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((item) => item.metadata.id !== id));
  };

  const handleClearAll = () => {
    setFiles([]);
    setValidationError(null);
    clearError();
  };

  const handleCreateTransfer = async () => {
    if (files.length === 0) {
      setValidationError('Please select at least one file or folder before creating a transfer.');
      return;
    }
    if (!config.senderDeviceName.trim()) {
      setValidationError('Please enter a label for your sender device.');
      return;
    }
    if (config.passwordEnabled && config.password.trim().length < 4) {
      setValidationError('Session password must be at least 4 characters long.');
      return;
    }

    setValidationError(null);
    try {
      await createTransferSession({
        senderDeviceName: config.senderDeviceName.trim(),
        files,
        connectionMode: config.connectionMode,
        expiryMinutes: config.expiryMinutes,
        requireReceiverApproval: config.requireReceiverApproval,
        password: config.passwordEnabled ? config.password : undefined,
      });
    } catch {
      // Error surfaced cleanly via TransferContext errorMessage
    }
  };

  return (
    <AppLayout
      title="Create a Transfer"
      subtitle="Select files or folders, configure security & expiry, and generate your pairing code immediately."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <FileDropzone onAddFiles={handleAddFiles} />
          <SelectedFileList
            files={files}
            totalBytes={totalBytes}
            onRemoveFile={handleRemoveFile}
            onClearAll={handleClearAll}
          />
          <SessionConfigPanel
            config={config}
            onChange={(next) => {
              setConfig(next);
              setValidationError(null);
            }}
            onSubmit={() => void handleCreateTransfer()}
            hasFiles={files.length > 0 && !creatingSession}
            validationError={validationError}
          />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-8">
            <SessionShareStatus
              session={session?.role === 'sender' ? session : null}
              creating={creatingSession}
              errorMessage={errorMessage}
              onCancelSession={() => {
                void cancelTransfer().then(() => resetSession());
              }}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
