import { useCallback, useMemo, useState } from 'react';
import {
  DEFAULT_PRESET_ID,
  getPresetById,
} from '../constants/presets';
import {
  DEFAULT_TUNER_SETTINGS,
  type GuitarStringNumber,
  type NoteName,
  type NoteNotation,
  type StringTarget,
  type TunerSettings,
  type TuningPreset,
} from '../types/tuner';
import {
  clampA4,
  DEFAULT_A4_HZ,
  MAX_GUITAR_MIDI,
  MIN_GUITAR_MIDI,
  midiToFrequency,
  NOTE_NAMES,
} from '../utils/musicMath';

const STORAGE_KEYS = {
  settings: 'tunebox:v1:settings',
  activePresetId: 'tunebox:v1:activePresetId',
  customTunings: 'tunebox:v1:customTunings',
} as const;

const MIN_NOISE_GATE = 0.001;
const MAX_NOISE_GATE = 0.15;

function clampNoiseGate(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TUNER_SETTINGS.noiseGateThreshold;
  return Math.min(MAX_NOISE_GATE, Math.max(MIN_NOISE_GATE, value));
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

function sanitizeSettings(raw: Partial<TunerSettings> | null | undefined): TunerSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TUNER_SETTINGS };
  }

  const notation: NoteNotation =
    raw.noteNotation === 'solfege' ? 'solfege' : 'standard';

  return {
    a4Reference:
      typeof raw.a4Reference === 'number'
        ? clampA4(raw.a4Reference)
        : DEFAULT_TUNER_SETTINGS.a4Reference,
    proAccuracyMode:
      typeof raw.proAccuracyMode === 'boolean'
        ? raw.proAccuracyMode
        : DEFAULT_TUNER_SETTINGS.proAccuracyMode,
    leftHandedMode:
      typeof raw.leftHandedMode === 'boolean'
        ? raw.leftHandedMode
        : DEFAULT_TUNER_SETTINGS.leftHandedMode,
    noteNotation: notation,
    inTuneChimeEnabled:
      typeof raw.inTuneChimeEnabled === 'boolean'
        ? raw.inTuneChimeEnabled
        : DEFAULT_TUNER_SETTINGS.inTuneChimeEnabled,
    hapticEnabled:
      typeof raw.hapticEnabled === 'boolean'
        ? raw.hapticEnabled
        : DEFAULT_TUNER_SETTINGS.hapticEnabled,
    noiseGateThreshold:
      typeof raw.noiseGateThreshold === 'number'
        ? clampNoiseGate(raw.noiseGateThreshold)
        : DEFAULT_TUNER_SETTINGS.noiseGateThreshold,
  };
}

const MAX_CUSTOM_NAME_LENGTH = 32;

function sanitizeCustomStringTarget(raw: unknown): StringTarget | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<StringTarget>;

  if (
    typeof candidate.stringNumber !== 'number' ||
    !Number.isInteger(candidate.stringNumber) ||
    candidate.stringNumber < 1 ||
    candidate.stringNumber > 6
  ) {
    return null;
  }

  if (
    typeof candidate.note !== 'string' ||
    !NOTE_NAMES.includes(candidate.note as NoteName)
  ) {
    return null;
  }

  if (
    typeof candidate.midi !== 'number' ||
    !Number.isInteger(candidate.midi) ||
    candidate.midi < MIN_GUITAR_MIDI ||
    candidate.midi > MAX_GUITAR_MIDI
  ) {
    return null;
  }

  if (
    typeof candidate.octave !== 'number' ||
    !Number.isInteger(candidate.octave)
  ) {
    return null;
  }

  return {
    stringNumber: candidate.stringNumber as GuitarStringNumber,
    note: candidate.note as NoteName,
    octave: candidate.octave,
    midi: candidate.midi,
    frequency: Number(midiToFrequency(candidate.midi, DEFAULT_A4_HZ).toFixed(2)),
  };
}

function sanitizeCustomPreset(item: unknown): TuningPreset | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as Partial<TuningPreset>;

  if (typeof candidate.id !== 'string' || candidate.id.trim().length === 0) {
    return null;
  }

  if (typeof candidate.name !== 'string') {
    return null;
  }
  const cleanName = candidate.name.trim().slice(0, MAX_CUSTOM_NAME_LENGTH);
  if (cleanName.length === 0) {
    return null;
  }

  if (!Array.isArray(candidate.strings) || candidate.strings.length !== 6) {
    return null;
  }

  const sanitizedStrings: StringTarget[] = [];
  const seenStringNumbers = new Set<number>();

  for (const rawTarget of candidate.strings) {
    const cleanTarget = sanitizeCustomStringTarget(rawTarget);
    if (!cleanTarget || seenStringNumbers.has(cleanTarget.stringNumber)) {
      return null;
    }
    seenStringNumbers.add(cleanTarget.stringNumber);
    sanitizedStrings.push(cleanTarget);
  }

  // Keep canonical string order 6 -> 1
  sanitizedStrings.sort((a, b) => b.stringNumber - a.stringNumber);

  return {
    id: candidate.id.trim(),
    name: cleanName,
    category: 'custom',
    isCustom: true,
    strings: sanitizedStrings,
  };
}

function readCustomTunings(): TuningPreset[] {
  const parsed = readStorage<unknown>(STORAGE_KEYS.customTunings, []);
  if (!Array.isArray(parsed)) return [];
  const result: TuningPreset[] = [];
  for (const item of parsed) {
    const clean = sanitizeCustomPreset(item);
    if (clean) {
      result.push(clean);
    }
  }
  return result;
}

export interface CreateCustomTuningInput {
  name: string;
  strings: StringTarget[];
}

export interface UseTunerStorageReturn {
  settings: TunerSettings;
  activePresetId: string;
  activePreset: TuningPreset;
  customTunings: TuningPreset[];
  updateSettings: (partial: Partial<TunerSettings>) => void;
  resetA4Calibration: () => void;
  setActivePresetId: (presetId: string) => void;
  addCustomTuning: (input: CreateCustomTuningInput) => TuningPreset;
  updateCustomTuning: (
    id: string,
    updates: Partial<Pick<TuningPreset, 'name' | 'strings'>>,
  ) => void;
  deleteCustomTuning: (id: string) => void;
}

/**
 * Manages TuneBox offline persistence in localStorage for user settings,
 * active preset selection, and custom 6-string tunings.
 */
export function useTunerStorage(): UseTunerStorageReturn {
  const [settings, setSettings] = useState<TunerSettings>(() =>
    sanitizeSettings(readStorage<Partial<TunerSettings>>(STORAGE_KEYS.settings, {})),
  );

  const [customTunings, setCustomTunings] = useState<TuningPreset[]>(() =>
    readCustomTunings(),
  );

  const [activePresetId, setActivePresetIdState] = useState<string>(() => {
    const stored = readStorage<string>(
      STORAGE_KEYS.activePresetId,
      DEFAULT_PRESET_ID,
    );
    return typeof stored === 'string' && stored.length > 0
      ? stored
      : DEFAULT_PRESET_ID;
  });

  const updateSettings = useCallback((partial: Partial<TunerSettings>) => {
    setSettings((prev) => {
      const next = sanitizeSettings({ ...prev, ...partial });
      writeStorage(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const resetA4Calibration = useCallback(() => {
    updateSettings({ a4Reference: DEFAULT_A4_HZ });
  }, [updateSettings]);

  const setActivePresetId = useCallback((presetId: string) => {
    setActivePresetIdState(presetId);
    writeStorage(STORAGE_KEYS.activePresetId, presetId);
  }, []);

  const addCustomTuning = useCallback(
    (input: CreateCustomTuningInput): TuningPreset => {
      const trimmedName =
        input.name.trim().slice(0, MAX_CUSTOM_NAME_LENGTH) || 'Custom Tuning';
      const newPreset: TuningPreset = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        category: 'custom',
        isCustom: true,
        strings: input.strings.map((s) => ({ ...s })),
      };

      setCustomTunings((prev) => {
        const next = [...prev, newPreset];
        writeStorage(STORAGE_KEYS.customTunings, next);
        return next;
      });

      return newPreset;
    },
    [],
  );

  const updateCustomTuning = useCallback(
    (
      id: string,
      updates: Partial<Pick<TuningPreset, 'name' | 'strings'>>,
    ) => {
      setCustomTunings((prev) => {
        const next = prev.map((preset) => {
          if (preset.id !== id) return preset;
          return {
            ...preset,
            name:
              typeof updates.name === 'string'
                ? updates.name.trim().slice(0, MAX_CUSTOM_NAME_LENGTH) || preset.name
                : preset.name,
            strings: updates.strings
              ? updates.strings.map((s) => ({ ...s }))
              : preset.strings,
          };
        });
        writeStorage(STORAGE_KEYS.customTunings, next);
        return next;
      });
    },
    [],
  );

  const deleteCustomTuning = useCallback(
    (id: string) => {
      setCustomTunings((prev) => {
        const next = prev.filter((preset) => preset.id !== id);
        writeStorage(STORAGE_KEYS.customTunings, next);
        return next;
      });

      setActivePresetIdState((currentId) => {
        if (currentId !== id) return currentId;
        writeStorage(STORAGE_KEYS.activePresetId, DEFAULT_PRESET_ID);
        return DEFAULT_PRESET_ID;
      });
    },
    [],
  );

  const activePreset = useMemo(
    () => getPresetById(activePresetId, customTunings),
    [activePresetId, customTunings],
  );

  return {
    settings,
    activePresetId,
    activePreset,
    customTunings,
    updateSettings,
    resetA4Calibration,
    setActivePresetId,
    addCustomTuning,
    updateCustomTuning,
    deleteCustomTuning,
  };
}
