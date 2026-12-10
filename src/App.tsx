import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { ChromaticStage } from './components/ChromaticStage';
import { CustomTuningBuilder } from './components/CustomTuningBuilder';
import { GuitarHeadstock } from './components/GuitarHeadstock';
import { MicPermissionBanner } from './components/MicPermissionBanner';
import { PitchMeter } from './components/PitchMeter';
import { SettingsSheet } from './components/SettingsSheet';
import { TopControlBar } from './components/TopControlBar';
import { TuningPresetSheet } from './components/TuningPresetSheet';
import { BUILT_IN_PRESETS } from './constants/presets';
import { usePitchDetector } from './hooks/usePitchDetector';
import { useTunerStorage } from './hooks/useTunerStorage';
import { useWakeLock } from './hooks/useWakeLock';
import type {
  GuitarStringNumber,
  PitchDetectionResult,
  StringTarget,
  TuningPreset,
} from './types/tuner';
import {
  playInTuneChime,
  playReferenceTone,
  triggerInTuneHaptic,
} from './utils/audioFeedback';

export function App() {
  const {
    settings,
    activePreset,
    customTunings,
    updateSettings,
    resetA4Calibration,
    setActivePresetId,
    addCustomTuning,
    updateCustomTuning,
    deleteCustomTuning,
  } = useTunerStorage();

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
  const [isBuilderOpen, setIsBuilderOpen] = useState<boolean>(false);
  const [editingCustomPreset, setEditingCustomPreset] =
    useState<TuningPreset | null>(null);

  // Reset tuned string progress, manual target, and restore Auto Mode on preset change
  useEffect(() => {
    setTunedStringNumbers(new Set());
    setSelectedStringNumber(null);
    setIsAutoMode(true);
  }, [activePreset.id]);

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
  const isAnySheetOpen =
    isTuningSheetOpen || isSettingsSheetOpen || isBuilderOpen;

  const { status, errorMessage, result, isLocked, start } = usePitchDetector({
    preset: activePreset,
    settings,
    manualStringNumber: effectiveManualString,
    paused: isAnySheetOpen,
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
  }, [
    activePreset.isChromatic,
    activePreset.strings,
    result?.targetString?.stringNumber,
  ]);

  const handleSelectString = useCallback(
    (target: StringTarget, calibratedFrequency: number) => {
      setIsAutoMode(false);
      setSelectedStringNumber(target.stringNumber);
      void playReferenceTone(calibratedFrequency);
    },
    [],
  );

  const handleOpenCreateCustom = useCallback(() => {
    setIsTuningSheetOpen(false);
    setEditingCustomPreset(null);
    setIsBuilderOpen(true);
  }, []);

  const handleOpenEditCustom = useCallback((preset: TuningPreset) => {
    setIsTuningSheetOpen(false);
    setEditingCustomPreset(preset);
    setIsBuilderOpen(true);
  }, []);

  const handleBackFromBuilder = useCallback(() => {
    setIsBuilderOpen(false);
    setEditingCustomPreset(null);
    setIsTuningSheetOpen(true);
  }, []);

  // Android hardware/gesture Back button priority: Builder -> Open Sheet -> Exit App
  const backStateRef = useRef({
    isBuilderOpen,
    isTuningSheetOpen,
    isSettingsSheetOpen,
    handleBackFromBuilder,
  });
  backStateRef.current = {
    isBuilderOpen,
    isTuningSheetOpen,
    isSettingsSheetOpen,
    handleBackFromBuilder,
  };

  useEffect(() => {
    let isUnmounted = false;
    let backHandle: PluginListenerHandle | null = null;

    void CapacitorApp.addListener('backButton', () => {
      const current = backStateRef.current;
      if (current.isBuilderOpen) {
        current.handleBackFromBuilder();
      } else if (current.isTuningSheetOpen) {
        setIsTuningSheetOpen(false);
      } else if (current.isSettingsSheetOpen) {
        setIsSettingsSheetOpen(false);
      } else {
        void CapacitorApp.exitApp();
      }
    })
      .then((handle) => {
        if (isUnmounted) {
          void handle.remove();
        } else {
          backHandle = handle;
        }
      })
      .catch(() => {
        // Ignore on environments without native App plugin support.
      });

    return () => {
      isUnmounted = true;
      if (backHandle) {
        void backHandle.remove();
      }
    };
  }, []);

  const handleSaveCustomTuning = useCallback(
    (payload: { id?: string; name: string; strings: StringTarget[] }) => {
      if (payload.id) {
        updateCustomTuning(payload.id, {
          name: payload.name,
          strings: payload.strings,
        });
        setActivePresetId(payload.id);
      } else {
        const created = addCustomTuning({
          name: payload.name,
          strings: payload.strings,
        });
        setActivePresetId(created.id);
      }

      setTunedStringNumbers(new Set());
      setSelectedStringNumber(null);
      setIsBuilderOpen(false);
      setEditingCustomPreset(null);
    },
    [addCustomTuning, setActivePresetId, updateCustomTuning],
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

  const builderBaseStrings = useMemo<StringTarget[]>(() => {
    if (activePreset.isChromatic || activePreset.strings.length !== 6) {
      return BUILT_IN_PRESETS[0].strings;
    }
    return activePreset.strings;
  }, [activePreset.isChromatic, activePreset.strings]);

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

      <TuningPresetSheet
        isOpen={isTuningSheetOpen}
        activePresetId={activePreset.id}
        customTunings={customTunings}
        settings={settings}
        onClose={() => setIsTuningSheetOpen(false)}
        onSelectPreset={setActivePresetId}
        onOpenCreateCustom={handleOpenCreateCustom}
        onOpenEditCustom={handleOpenEditCustom}
        onDeleteCustom={deleteCustomTuning}
      />

      <CustomTuningBuilder
        isOpen={isBuilderOpen}
        editingPreset={editingCustomPreset}
        baseStrings={builderBaseStrings}
        defaultName={`Custom Tuning ${customTunings.length + 1}`}
        settings={settings}
        onBack={handleBackFromBuilder}
        onClose={() => {
          setIsBuilderOpen(false);
          setEditingCustomPreset(null);
        }}
        onSave={handleSaveCustomTuning}
      />

      <SettingsSheet
        isOpen={isSettingsSheetOpen}
        settings={settings}
        onClose={() => setIsSettingsSheetOpen(false)}
        onUpdateSettings={updateSettings}
        onResetA4={resetA4Calibration}
      />
    </main>
  );
}

export default App;
