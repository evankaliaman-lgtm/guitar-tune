import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

const STORAGE_PREFIX = 'tunebox:v1:';

function clearTuneBoxStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted WebViews.
  }
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || null,
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[TuneBox] Uncaught UI error:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetAndReload = (): void => {
    clearTuneBoxStorage();
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex h-[100dvh] w-full items-center justify-center bg-canvas px-4 text-text-primary">
        <div className="w-full max-w-[360px] rounded-[20px] border border-border bg-surface p-6 shadow-headstock">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-tertiary/40 bg-tertiary/15 text-out-of-tune-soft">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-heading-sm text-text-primary">
                Terjadi Kesalahan Aplikasi
              </h1>
              <p className="mt-0.5 text-[12px] text-text-secondary">
                TuneBox mengalami kendala tak terduga
              </p>
            </div>
          </div>

          <p className="text-body-md mt-4 text-text-secondary">
            Anda dapat memuat ulang aplikasi, atau mengatur ulang data tersimpan jika terdapat preset atau pengaturan yang rusak.
          </p>

          {this.state.errorMessage && (
            <p className="text-mono-metric mt-3 truncate rounded-[12px] border border-border bg-surface-elevated px-3 py-2 text-[12px] text-text-muted">
              {this.state.errorMessage}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-body-md font-semibold text-on-primary transition-opacity duration-150 hover:opacity-95 active:scale-[0.98]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Reset Data &amp; Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface-elevated px-4 text-body-md font-semibold text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </main>
    );
  }
}
