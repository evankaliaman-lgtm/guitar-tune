import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  leftAction?: ReactNode;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function BottomSheet({
  isOpen,
  title,
  onClose,
  leftAction,
  headerExtra,
  footer,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-black/65"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-sheet-up box-border flex max-h-[85dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[28px] border-t border-border bg-[#181E25] px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))] text-text-primary shadow-headstock"
      >
        {/* Top drag handle (36x4px, #6B7886) */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 shrink-0 rounded-full bg-text-muted"
        />

        {/* Sheet Header */}
        <div className="box-border flex w-full shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {leftAction}
            <h2 className="text-heading-md truncate text-text-primary">{title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary transition-colors duration-150 hover:text-text-primary active:scale-[0.96]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Optional pinned controls (search + filter chips) */}
        {headerExtra && (
          <div className="box-border w-full shrink-0 pb-3">{headerExtra}</div>
        )}

        {/* Scrollable Sheet Content */}
        <div className="box-border min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pr-0.5">
          {children}
        </div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="box-border mt-4 w-full shrink-0 border-t border-border pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
