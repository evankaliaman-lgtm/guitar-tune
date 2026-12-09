import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ChromaticStage } from './components/ChromaticStage';
import { GuitarHeadstock } from './components/GuitarHeadstock';
import { MicPermissionBanner } from './components/MicPermissionBanner';
import { PitchMeter } from './components/PitchMeter';
import { TopControlBar } from './components/TopControlBar';
import { usePitchDetector } from './hooks/usePitchDetector';
import { useTunerStorage } from './hooks/useTunerStorage';
import { useWakeLock } from './hooks/useWakeLock';
import type {
  GuitarStringNumber,
  PitchDetectionResult,
  StringTarget,
} from './types/tuner';
import {
  playInTuneChime,
  playReferenceTone,
  triggerInTuneHaptic,
} from './utils/audioFeedback';

interface PlaceholderSheetProps {
  isOpen: boolean;
  title: string;
  description: string;
  onClose: () => void;
}

function PlaceholderSheet({
  isOpen,
  title,
  description,
  onClose,
}: PlaceholderSheetProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-[28px] border-t border-border bg-surface px-5 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-text-muted" />
        <div className="flex items-center justify-between">
          <h2 className="text-heading-md text-text-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary transition-colors duration-150 hover:text-text-primary"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <p className="text-body-md mt-3 text-text-secondary">{description}</p>
      </div>
    </div>
  );
}

export function App() {
  const { settings, activePreset } = useTunerStorage();

  const [isAutoMode, setIsAutoMode] = useState<boolean>(true);
  const [selectedStringNumber, setSelectedStringNumber] =
    useState<GuitarStringNumber | null>(null);
  const [tunedStringNumbers, setTunedStringNumbers] = useState<
    Set<GuitarStringNumber>
  >(() => new Set());
  const [isMicBannerDismissed, setIsMicBannerDismissed] =
    useState<boolean>(false);
  const [isTuningSheetOpen, setIsTuningSheetOpen] = useState<boolean>(false);
  const [isSettingsSheetOpen, setIsSettingsSheetOpen] = useState<boolean>(false);

  // Reset tuned string progress & manual target whenever the active preset changes
  useEffect(() => {
    setTunedStringNumbers(new Set());
    if (activePreset.isChromatic) {
      setIsAutoMode(true);
      setSelectedStringNumber(null);
    } else {
      setSelectedStringNumber(null);
    }
  }, [activePreset.id, activePreset.isChromatic]);

  const handleStringLocked = useCallback(
    (lockedResult: PitchDetectionResult) => {
      if (lockedResult.targetString) {
        const stringNum = lockedResult.targetString.stringNumber;
        setTunedStringNumbers((prev) => {
          if (prev.has(stringNum)) return prev;
          const next = new Set(prev);
          next.add(stringNum);
          return next;
        });
      }

      if (settings.inTuneChimeEnabled) {
        void playInTuneChime();
      }
      if (settings.hapticEnabled) {
        void triggerInTuneHaptic();
      }
    },
    [settings.hapticEnabled, settings.inTuneChimeEnabled],
  );

  const effectiveManualString =
    activePreset.isChromatic || isAutoMode ? null : selectedStringNumber;

  const { status, errorMessage, result, isLocked, start } = usePitchDetector({
    preset: activePreset,
    settings,
    manualStringNumber: effectiveManualString,
    onStringLocked: handleStringLocked,
  });

  // Keep device screen awake while microphone tuner is actively listening
  useWakeLock(status === 'listening');

  const handleRequestMic = useCallback(() => {
    setIsMicBannerDismissed(false);
    void start();
  }, [start]);

  const handleToggleAutoMode = useCallback(() => {
    if (activePreset.isChromatic) return;
    setIsAutoMode((prev) => {
      const next = !prev;
      if (next) {
        setSelectedStringNumber(null);
      } else {
        setSelectedStringNumber(
          (current) =>
            current ??
            result?.targetString?.stringNumber ??
            activePreset.strings[0]?.stringNumber ??
            6,
        );
      }
      return next;
    });
  }, [activePreset.isChromatic, activePreset.strings, result?.targetString?.stringNumber]);

  const handleSelectString = useCallback(
    (target: StringTarget, calibratedFrequency: number) => {
      setIsAutoMode(false);
      setSelectedStringNumber(target.stringNumber);
      void playReferenceTone(calibratedFrequency);
    },
    [],
  );

  const manualTarget = useMemo<StringTarget | null>(() => {
    if (activePreset.isChromatic || isAutoMode || selectedStringNumber === null) {
      return null;
    }
    return (
      activePreset.strings.find(
        (s) => s.stringNumber === selectedStringNumber,
      ) ?? null
    );
  }, [
    activePreset.isChromatic,
    activePreset.strings,
    isAutoMode,
    selectedStringNumber,
  ]);

  return (
    <main className="flex h-[100dvh] w-full flex-col overflow-hidden bg-canvas pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-text-primary">
      <TopControlBar
        activePreset={activePreset}
        isAutoMode={activePreset.isChromatic ? true : isAutoMode}
        onOpenTuningSheet={() => setIsTuningSheetOpen(true)}
        onToggleAutoMode={handleToggleAutoMode}
        onOpenSettings={() => setIsSettingsSheetOpen(true)}
      />

      <PitchMeter
        result={result}
        isLocked={isLocked}
        micStatus={status}
        settings={settings}
        manualTarget={manualTarget}
      />

      {activePreset.isChromatic ? (
        <ChromaticStage
          result={result}
          isLocked={isLocked}
          micStatus={status}
          settings={settings}
        />
      ) : (
        <GuitarHeadstock
          preset={activePreset}
          settings={settings}
          isAutoMode={isAutoMode}
          selectedStringNumber={selectedStringNumber}
          tunedStringNumbers={tunedStringNumbers}
          pitchResult={result}
          isListening={status === 'listening'}
          onSelectString={handleSelectString}
        />
      )}

      <MicPermissionBanner
        status={status}
        errorMessage={errorMessage}
        isDismissed={isMicBannerDismissed}
        onRequestMic={handleRequestMic}
        onDismissIdle={() => setIsMicBannerDismissed(true)}
      />

      <PlaceholderSheet
        isOpen={isTuningSheetOpen}
        title="Pilih Tuning"
        description="Daftar lengkap 12 preset tuning dan Custom Tuning Builder akan dihadirkan pada Tahap 4."
        onClose={() => setIsTuningSheetOpen(false)}
      />

      <PlaceholderSheet
        isOpen={isSettingsSheetOpen}
        title="Pengaturan Tuner"
        description="Pengaturan kalibrasi A4, Pro Accuracy, Mode Kidal, notasi nada, chime, haptik, dan noise gate akan dihadirkan pada Tahap 4."
        onClose={() => setIsSettingsSheetOpen(false)}
      />
    </main>
  );
}

export default App;
