import { Mic, MicOff, RotateCcw, Settings } from 'lucide-react';
import type { MicPermissionStatus } from '../types/tuner';
import { isNativeAndroid, openAndroidAppSettings } from '../utils/nativeSettings';

export interface MicPermissionBannerProps {
  status: MicPermissionStatus;
  errorMessage: string | null;
  isDismissed: boolean;
  onRequestMic: () => void;
  onDismissIdle: () => void;
}

export function MicPermissionBanner({
  status,
  errorMessage,
  isDismissed,
  onRequestMic,
  onDismissIdle,
}: MicPermissionBannerProps) {
  if (status === 'listening') return null;

  // When user chose to tune by ear without mic, show a compact unobtrusive pill
  if (isDismissed && status !== 'requesting') {
    return (
      <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 -translate-x-1/2 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={onRequestMic}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-body-md font-semibold text-text-primary shadow-headstock transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.97]"
        >
          <Mic className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
          <span>Aktifkan Mikrofon</span>
        </button>
      </div>
    );
  }

  const isDenied = status === 'denied';
  const isError = status === 'error';
  const isRequesting = status === 'requesting';
  const showAndroidSettingsButton = isDenied && isNativeAndroid();

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="mic-banner-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-canvas/75 px-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[340px] rounded-lg border border-border bg-surface p-6 shadow-headstock">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
              isDenied || isError
                ? 'border-tertiary/40 bg-tertiary/15 text-out-of-tune-soft'
                : 'border-primary/35 bg-primary/15 text-primary'
            }`}
          >
            {isDenied || isError ? (
              <MicOff className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </div>

          <div>
            <h2 id="mic-banner-title" className="text-heading-sm text-text-primary">
              {isDenied
                ? 'Izin Mikrofon Diperlukan'
                : isError
                  ? 'Mikrofon Tidak Tersedia'
                  : 'Mulai Menyetem Gitar'}
            </h2>
            <p className="mt-0.5 text-[12px] font-medium text-text-secondary">
              {isRequesting ? 'Menunggu izin mikrofon...' : '100% offline di perangkat Anda'}
            </p>
          </div>
        </div>

        <p className="text-body-md mt-4 text-text-secondary">
          {isDenied
            ? errorMessage ??
              'Akses mikrofon ditolak. Buka Pengaturan Aplikasi lalu izinkan Mikrofon untuk TuneBox agar nada senar dapat terdeteksi.'
            : isError
              ? errorMessage ??
                'Perangkat tidak dapat membaca input mikrofon saat ini.'
              : 'TuneBox mendengarkan getaran senar langsung melalui mikrofon tanpa mengirim audio ke server.'}
        </p>

        {isDenied && (
          <div className="mt-3 flex items-start gap-2.5 rounded-md border border-border bg-surface-elevated px-3 py-2.5 text-[12px] text-text-secondary">
            <Settings
              className="mt-0.5 h-4 w-4 shrink-0 text-text-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>
              Android: Pengaturan &gt; Aplikasi &gt; TuneBox &gt; Izin &gt; Mikrofon.
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {showAndroidSettingsButton && (
            <button
              type="button"
              onClick={() => void openAndroidAppSettings()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-body-md font-semibold text-on-primary transition-opacity duration-150 hover:opacity-95 active:scale-[0.98]"
            >
              <Settings className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Buka Pengaturan</span>
            </button>
          )}

          <button
            type="button"
            disabled={isRequesting}
            onClick={onRequestMic}
            className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-body-md font-semibold transition-opacity duration-150 active:scale-[0.98] disabled:opacity-60 ${
              showAndroidSettingsButton
                ? 'border border-border bg-surface-elevated text-text-primary hover:border-text-muted/60'
                : 'bg-primary text-on-primary hover:opacity-95'
            }`}
          >
            {isDenied || isError ? (
              <>
                <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Coba Lagi</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>
                  {isRequesting ? 'Meminta Izin...' : 'Aktifkan Mikrofon'}
                </span>
              </>
            )}
          </button>

          {!isRequesting && (
            <button
              type="button"
              onClick={onDismissIdle}
              className="inline-flex h-10 w-full items-center justify-center rounded-full text-[13px] font-medium text-text-secondary transition-colors duration-150 hover:text-text-primary"
            >
              Setem manual dengan nada referensi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
