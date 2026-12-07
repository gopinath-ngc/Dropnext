import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { X, Camera, AlertCircle } from 'lucide-react';
import { Button } from './Button';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanned: (text: string) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ open, onClose, onScanned }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId: number | null = null;

    const startCamera = async () => {
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is unavailable in this browser or non-HTTPS origin.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scanFrame = () => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState >= 2 && v.videoWidth > 0) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded && decoded.data) {
                onScanned(decoded.data);
                onClose();
                return;
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch (err) {
        setError(
          err instanceof Error
            ? `Camera access denied or unavailable: ${err.message}`
            : 'Unable to open camera for QR scanning.'
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [open, onClose, onScanned]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan DropNext QR code"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dn-navy/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-dn-border bg-white shadow-editorial-lg">
        <div className="flex items-center justify-between border-b border-dn-border px-5 py-4">
          <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
            <Camera className="h-4 w-4 text-dn-blue" />
            <span>Scan Sender QR Code</span>
          </div>
          <button
            type="button"
            aria-label="Close scanner"
            onClick={onClose}
            className="rounded-lg p-1 text-dn-muted hover:bg-dn-bg hover:text-dn-navy"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {error ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-dn-error/30 bg-dn-error/10 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-dn-border bg-dn-navy">
              <video
                ref={videoRef}
                muted
                playsInline
                className="aspect-square w-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}

          <p className="mt-3 text-center text-xs text-dn-muted">
            Point your camera at the QR code displayed on the sender&apos;s screen.
          </p>

          <div className="mt-4 flex justify-end">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
