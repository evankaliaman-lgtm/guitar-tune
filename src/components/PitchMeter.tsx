import { ArrowLeft, ArrowRight, Check, Mic } from 'lucide-react';
import type {
  MicPermissionStatus,
  PitchDetectionResult,
  StringTarget,
  TunerSettings,
} from '../types/tuner';
import { formatNoteWithOctave, getCalibratedTargetFrequency } from '../utils/musicMath';

export interface PitchMeterProps {
  result: PitchDetectionResult | null;
  isLocked: boolean;
  micStatus: MicPermissionStatus;
  settings: TunerSettings;
  manualTarget: StringTarget | null;
}

const TRACK_TICKS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50] as const;
const MAX_DISPLAY_CENTS = 50;
const TRACK_TRAVEL_PERCENT = 44;

function clampCents(cents: number): number {
  return Math.max(-MAX_DISPLAY_CENTS, Math.min(MAX_DISPLAY_CENTS, cents));
}

function formatCentsValue(cents: number, proMode: boolean): string {
  const value = proMode ? Number(cents.toFixed(1)) : Math.round(cents);
  if (Object.is(value, -0) || value === 0) {
    return proMode ? '0.0 c' : '0 c';
  }
  const formatted = proMode ? value.toFixed(1) : String(value);
  return value > 0 ? `+${formatted} c` : `${formatted} c`;
}

export function PitchMeter({
  result,
  isLocked,
  micStatus,
  settings,
  manualTarget,
}: PitchMeterProps) {
  const hasSignal = result !== null && micStatus === 'listening';
  const clampedCents = hasSignal ? clampCents(result.cents) : 0;
  const translatePercent = (clampedCents / MAX_DISPLAY_CENTS) * TRACK_TRAVEL_PERCENT;

  const isInTuneState = hasSignal && (isLocked || result.isInTune);
  const isAmberApproach = hasSignal && !isInTuneState && result.isClose;

  // Target metadata when idle in Manual Mode vs active detection
  const displayTargetHz = hasSignal
    ? result.targetFrequency
    : manualTarget
      ? getCalibratedTargetFrequency(manualTarget, settings.a4Reference)
      : null;

  const manualTargetLabel = manualTarget
    ? formatNoteWithOctave(
        manualTarget.note,
        manualTarget.octave,
        settings.noteNotation,
      )
    : null;

  // Semantic colors for cursor and connector
  const cursorClasses = !hasSignal
    ? 'border-border bg-surface-elevated text-text-muted opacity-30'
    : isInTuneState
      ? `border-primary bg-primary text-on-primary shadow-in-tune-glow ${
          isLocked ? 'animate-in-tune-pop' : ''
        }`
      : isAmberApproach
        ? 'border-warning-close bg-warning-close text-on-primary'
        : 'border-tertiary bg-tertiary text-on-tertiary';

  const trailColorClass = isInTuneState
    ? 'bg-primary/60'
    : isAmberApproach
      ? 'bg-warning-close/65'
      : 'bg-tertiary/65';

  // Directional status pill
  let pillContent: {
    text: string;
    className: string;
    icon: 'left' | 'right' | 'check' | 'idle';
  };

  if (!hasSignal) {
    pillContent = {
      text: manualTargetLabel
        ? `Petik senar ${manualTarget?.stringNumber} (${manualTargetLabel})...`
        : 'Petik satu senar...',
      className: 'border border-border bg-surface text-text-secondary',
      icon: 'idle',
    };
  } else if (isInTuneState) {
    pillContent = {
      text: 'Pas',
      className: 'bg-primary text-on-primary shadow-in-tune-glow',
      icon: 'check',
    };
  } else if (result.cents < 0) {
    pillContent = {
      text: 'Terlalu Rendah — Kencangkan',
      className: isAmberApproach
        ? 'bg-warning-close text-on-primary'
        : 'bg-tertiary text-on-tertiary',
      icon: 'left',
    };
  } else {
    pillContent = {
      text: 'Terlalu Tinggi — Kendurkan',
      className: isAmberApproach
        ? 'bg-warning-close text-on-primary'
        : 'bg-tertiary text-on-tertiary',
      icon: 'right',
    };
  }

  return (
    <section
      aria-label="Pitch Meter"
      className="flex flex-[32] min-h-[168px] flex-col justify-between px-4 pt-2 pb-2"
    >
      {/* Directional Status Pill */}
      <div className="flex justify-center">
        <div
          role="status"
          aria-live="polite"
          className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-body-md font-semibold transition-[background-color,color,border-color] duration-150 ${pillContent.className}`}
        >
          {pillContent.icon === 'left' && (
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          )}
          {pillContent.icon === 'check' && (
            <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          )}
          {pillContent.icon === 'idle' && (
            <Mic className="h-4 w-4 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{pillContent.text}</span>
          {pillContent.icon === 'right' && (
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          )}
        </div>
      </div>

      {/* Horizontal Precision Tick Track */}
      <div className="flex items-center gap-2 py-1">
        <span
          aria-hidden="true"
          className={`w-6 text-center text-lg font-bold transition-colors duration-150 ${
            hasSignal && result.cents < -3
              ? isAmberApproach
                ? 'text-warning-close'
                : 'text-tertiary'
              : 'text-text-muted'
          }`}
        >
          ♭
        </span>

        <div className="relative flex h-14 flex-1 items-center">
          {/* Base rail hairline */}
          <div className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rounded-full bg-border" />

          {/* Precision vertical tick marks */}
          <div className="pointer-events-none absolute inset-x-[6%] top-1/2 flex -translate-y-1/2 items-center justify-between">
            {TRACK_TICKS.map((tick) => {
              const isCenter = tick === 0;
              const isMajor = tick % 20 === 0;
              return (
                <span
                  key={tick}
                  className={`block w-[1.5px] rounded-full ${
                    isCenter
                      ? 'h-9 opacity-0'
                      : isMajor
                        ? 'h-5 bg-text-muted/70'
                        : 'h-3 bg-border'
                  }`}
                />
              );
            })}
          </div>

          {/* Fixed vertical Center Target Line at exact 50% */}
          <div
            className={`pointer-events-none absolute top-1 bottom-1 left-1/2 w-[2px] -translate-x-1/2 rounded-full transition-[background-color,box-shadow] duration-150 ${
              isInTuneState
                ? 'bg-primary shadow-in-tune-glow'
                : 'bg-border'
            }`}
          />

          {/* Soft GPU-accelerated trailing line from center (50%) to cursor */}
          {hasSignal && Math.abs(clampedCents) > 1 && (
            <>
              {clampedCents > 0 ? (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 left-1/2 h-[3px] -translate-y-1/2 rounded-full will-change-transform ${trailColorClass}`}
                  style={{
                    width: `${TRACK_TRAVEL_PERCENT}%`,
                    transformOrigin: 'left center',
                    transform: `scaleX(${clampedCents / MAX_DISPLAY_CENTS})`,
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 right-1/2 h-[3px] -translate-y-1/2 rounded-full will-change-transform ${trailColorClass}`}
                  style={{
                    width: `${TRACK_TRAVEL_PERCENT}%`,
                    transformOrigin: 'right center',
                    transform: `scaleX(${Math.abs(clampedCents) / MAX_DISPLAY_CENTS})`,
                  }}
                />
              )}
            </>
          )}

          {/* GPU-accelerated Floating Pitch Cursor */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
            style={{
              transform: `translate3d(${translatePercent}%, 0, 0)`,
            }}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-[background-color,border-color,color,opacity,box-shadow] duration-150 ${cursorClasses}`}
            >
              {isInTuneState ? (
                <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
              ) : hasSignal ? (
                <span className="text-mono-metric text-[11px] leading-none font-bold">
                  {settings.proAccuracyMode
                    ? result.cents.toFixed(0)
                    : Math.round(result.cents)}
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-text-muted" />
              )}
            </div>
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`w-6 text-center text-lg font-bold transition-colors duration-150 ${
            hasSignal && result.cents > 3
              ? isAmberApproach
                ? 'text-warning-close'
                : 'text-tertiary'
              : 'text-text-muted'
          }`}
        >
          ♯
        </span>
      </div>

      {/* Compact Tabular Telemetry Strip */}
      <div className="flex items-center justify-center">
        <div className="text-mono-metric inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-md border border-border bg-surface px-3 py-1.5 text-text-secondary">
          <span
            className={
              !hasSignal
                ? 'text-text-muted'
                : isInTuneState
                  ? 'text-primary'
                  : isAmberApproach
                    ? 'text-warning-close'
                    : 'text-out-of-tune-soft'
            }
          >
            {hasSignal
              ? formatCentsValue(result.cents, settings.proAccuracyMode)
              : settings.proAccuracyMode
                ? '--.- c'
                : '-- c'}
          </span>

          <span className="text-border" aria-hidden="true">
            |
          </span>

          {settings.proAccuracyMode ? (
            <span>
              {hasSignal ? `${result.frequency.toFixed(1)} Hz` : '--.- Hz'}
              {' / '}
              <span className="text-text-muted">
                target {displayTargetHz !== null ? `${displayTargetHz.toFixed(1)} Hz` : '--.- Hz'}
              </span>
            </span>
          ) : (
            <span>
              {hasSignal ? `${result.frequency.toFixed(1)} Hz` : '--.- Hz'}
            </span>
          )}

          <span className="text-border" aria-hidden="true">
            |
          </span>

          <span className="text-text-muted">A4 = {settings.a4Reference} Hz</span>
        </div>
      </div>
    </section>
  );
}
