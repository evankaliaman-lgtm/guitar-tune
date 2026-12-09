import type {
  MicPermissionStatus,
  PitchDetectionResult,
  TunerSettings,
} from '../types/tuner';
import { formatNoteName } from '../utils/musicMath';

export interface ChromaticStageProps {
  result: PitchDetectionResult | null;
  isLocked: boolean;
  micStatus: MicPermissionStatus;
  settings: TunerSettings;
}

export function ChromaticStage({
  result,
  isLocked,
  micStatus,
  settings,
}: ChromaticStageProps) {
  const hasSignal = result !== null && micStatus === 'listening';
  const isInTune = hasSignal && (isLocked || result.isInTune);
  const isApproaching = hasSignal && !isInTune && result.isClose;
  const isFlat = hasSignal && !isInTune && result.cents < 0;
  const isSharp = hasSignal && !isInTune && result.cents > 0;

  const displayNote = hasSignal
    ? formatNoteName(result.note, settings.noteNotation)
    : '—';

  const noteColorClass = !hasSignal
    ? 'text-text-muted'
    : isInTune
      ? 'text-primary'
      : isApproaching
        ? 'text-warning-close'
        : 'text-text-primary';

  return (
    <section
      aria-label="Mode Kromatik"
      className="flex flex-[58] flex-col items-center justify-center px-6 pb-4"
    >
      <div
        className={`flex w-full max-w-[340px] flex-col items-center rounded-xl border bg-surface px-6 py-8 transition-[border-color,box-shadow] duration-150 ${
          isInTune
            ? 'border-primary shadow-in-tune-glow'
            : 'border-border'
        }`}
      >
        <span className="text-[12px] font-semibold text-text-secondary">
          Deteksi Kromatik · C1 – B5
        </span>

        <div className="mt-6 flex w-full items-center justify-between gap-4">
          <span
            aria-hidden="true"
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-2xl font-bold transition-colors duration-150 ${
              isFlat
                ? isApproaching
                  ? 'border-warning-close bg-warning-close/15 text-warning-close'
                  : 'border-tertiary bg-tertiary/15 text-out-of-tune-soft'
                : 'border-border bg-surface-elevated text-text-muted'
            }`}
          >
            ♭
          </span>

          <div className="flex min-w-[120px] items-baseline justify-center">
            <span
              className={`text-display-note text-[64px] leading-none transition-colors duration-150 ${noteColorClass}`}
            >
              {displayNote}
            </span>
            {hasSignal && (
              <span className="text-heading-md ml-1 text-text-secondary">
                {result.octave}
              </span>
            )}
          </div>

          <span
            aria-hidden="true"
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-2xl font-bold transition-colors duration-150 ${
              isSharp
                ? isApproaching
                  ? 'border-warning-close bg-warning-close/15 text-warning-close'
                  : 'border-tertiary bg-tertiary/15 text-out-of-tune-soft'
                : 'border-border bg-surface-elevated text-text-muted'
            }`}
          >
            ♯
          </span>
        </div>

        <div className="text-mono-metric mt-6 flex items-center gap-3 rounded-md border border-border bg-surface-elevated px-4 py-2 text-text-secondary">
          <span>
            {hasSignal ? `${result.frequency.toFixed(1)} Hz` : '--.- Hz'}
          </span>
          <span className="text-border" aria-hidden="true">
            /
          </span>
          <span className="text-text-muted">
            target{' '}
            {hasSignal ? `${result.targetFrequency.toFixed(1)} Hz` : '--.- Hz'}
          </span>
        </div>
      </div>
    </section>
  );
}
