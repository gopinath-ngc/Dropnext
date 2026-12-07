import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { JoinSessionForm } from '@/components/receiver/JoinSessionForm';
import { StorageCheckCard } from '@/components/receiver/StorageCheckCard';
import { TransferPreviewPanel } from '@/components/receiver/TransferPreviewPanel';
import { useTransferContext } from '@/context/TransferContext';
import { useStorageEstimate } from '@/hooks/useStorageEstimate';
import { extractSessionCodeFromInput, sanitizeCodeInput } from '@/utils/fileUtils';

function extractTokenFromRaw(raw: string): string | undefined {
  try {
    if (/^https?:\/\//i.test(raw.trim())) {
      const url = new URL(raw.trim());
      return url.searchParams.get('token') ?? undefined;
    }
  } catch {
    // ignore
  }
  return undefined;
}

export const JoinTransferPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = extractSessionCodeFromInput(searchParams.get('code') ?? '');
  const initialToken = searchParams.get('token') ?? undefined;

  const {
    settings,
    session,
    joiningSession,
    errorMessage,
    destinationFolderName,
    joinTransferSession,
    pickDestinationFolder,
    acceptIncomingTransfer,
    rejectIncomingTransfer,
    clearError,
  } = useTransferContext();

  const storageEstimate = useStorageEstimate();

  const [code, setCode] = useState(initialCode);
  const [sessionToken, setSessionToken] = useState<string | undefined>(initialToken);
  const [inviteLink, setInviteLink] = useState('');
  const [receiverDeviceName, setReceiverDeviceName] = useState(settings.deviceName);
  const [password, setPassword] = useState('');
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (
      session &&
      session.role === 'receiver' &&
      (session.status === 'connecting' ||
        session.status === 'transferring' ||
        session.status === 'completed')
    ) {
      navigate('/transfer');
    }
  }, [navigate, session]);

  // Reveal password box automatically if server indicates password is required
  useEffect(() => {
    if (errorMessage && /password/i.test(errorMessage)) {
      setShowPasswordField(true);
    }
  }, [errorMessage]);

  const handleScannedOrPasted = (raw: string) => {
    const extractedCode = extractSessionCodeFromInput(raw);
    if (extractedCode) {
      setCode(extractedCode);
    }
    const token = extractTokenFromRaw(raw);
    if (token) {
      setSessionToken(token);
    }
  };

  const handleJoin = async () => {
    const resolved = sanitizeCodeInput(code) || extractSessionCodeFromInput(inviteLink);
    if (!resolved || resolved.length < 4) {
      setValidationError(
        'Enter a valid session pairing code or paste a complete DropNext invitation link.'
      );
      return;
    }
    if (!receiverDeviceName.trim()) {
      setValidationError('Enter a label for your receiver device.');
      return;
    }

    setValidationError(null);
    clearError();
    try {
      await joinTransferSession({
        pairingCode: resolved,
        sessionToken: sessionToken ?? extractTokenFromRaw(inviteLink),
        receiverDeviceName: receiverDeviceName.trim(),
        password: password || undefined,
      });
    } catch {
      // Server errors displayed via TransferContext errorMessage
    }
  };

  return (
    <AppLayout
      title="Join a Transfer"
      subtitle="Enter a pairing code or scan a QR code, inspect the sender & storage, then accept."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <JoinSessionForm
            code={code}
            inviteLink={inviteLink}
            receiverDeviceName={receiverDeviceName}
            password={password}
            showPasswordField={showPasswordField}
            joining={joiningSession}
            onCodeChange={(val) => {
              setCode(val);
              setValidationError(null);
              clearError();
            }}
            onInviteLinkChange={(val) => {
              setInviteLink(val);
              setValidationError(null);
              clearError();
            }}
            onDeviceNameChange={(val) => setReceiverDeviceName(val)}
            onPasswordChange={(val) => setPassword(val)}
            onTogglePasswordField={setShowPasswordField}
            onScannedUrlOrCode={handleScannedOrPasted}
            onSubmit={() => void handleJoin()}
            validationError={validationError}
            serverError={errorMessage}
          />
          <StorageCheckCard />
        </div>

        <div className="lg:col-span-6">
          <TransferPreviewPanel
            session={session?.role === 'receiver' ? session : null}
            availableStorageBytes={storageEstimate.availableBytes}
            destinationFolderName={destinationFolderName}
            onPickFolder={pickDestinationFolder}
            onAccept={acceptIncomingTransfer}
            onReject={rejectIncomingTransfer}
          />
        </div>
      </div>
    </AppLayout>
  );
};
