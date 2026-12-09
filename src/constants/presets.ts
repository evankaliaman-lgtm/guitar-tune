import type {
  GuitarStringNumber,
  NoteName,
  StringTarget,
  TuningCategory,
  TuningPreset,
} from '../types/tuner';
import { noteToMidi } from '../utils/musicMath';

function makeString(
  stringNumber: GuitarStringNumber,
  note: NoteName,
  octave: number,
  frequency: number,
): StringTarget {
  return {
    stringNumber,
    note,
    octave,
    midi: noteToMidi(note, octave),
    frequency,
  };
}

/**
 * Complete list of 12 built-in tuning presets (100% unlocked offline)
 * matching PRD.md section 4.1 (A4 = 440 Hz reference frequencies, Strings 6 -> 1).
 */
export const BUILT_IN_PRESETS: TuningPreset[] = [
  {
    id: 'standard-e',
    name: 'Standard (E)',
    category: 'standard',
    strings: [
      makeString(6, 'E', 2, 82.41),
      makeString(5, 'A', 2, 110.0),
      makeString(4, 'D', 3, 146.83),
      makeString(3, 'G', 3, 196.0),
      makeString(2, 'B', 3, 246.94),
      makeString(1, 'E', 4, 329.63),
    ],
  },
  {
    id: 'drop-d',
    name: 'Drop D',
    category: 'drop',
    strings: [
      makeString(6, 'D', 2, 73.42),
      makeString(5, 'A', 2, 110.0),
      makeString(4, 'D', 3, 146.83),
      makeString(3, 'G', 3, 196.0),
      makeString(2, 'B', 3, 246.94),
      makeString(1, 'E', 4, 329.63),
    ],
  },
  {
    id: 'drop-csharp',
    name: 'Drop C# / Db',
    category: 'drop',
    strings: [
      makeString(6, 'C#', 2, 69.3),
      makeString(5, 'G#', 2, 103.83),
      makeString(4, 'C#', 3, 138.59),
      makeString(3, 'F#', 3, 185.0),
      makeString(2, 'A#', 3, 233.08),
      makeString(1, 'D#', 4, 311.13),
    ],
  },
  {
    id: 'drop-c',
    name: 'Drop C',
    category: 'drop',
    strings: [
      makeString(6, 'C', 2, 65.41),
      makeString(5, 'G', 2, 98.0),
      makeString(4, 'C', 3, 130.81),
      makeString(3, 'F', 3, 174.61),
      makeString(2, 'A', 3, 220.0),
      makeString(1, 'D', 4, 293.66),
    ],
  },
  {
    id: 'half-step-down',
    name: 'Half-Step Down (Eb)',
    category: 'down-tune',
    strings: [
      makeString(6, 'D#', 2, 77.78),
      makeString(5, 'G#', 2, 103.83),
      makeString(4, 'C#', 3, 138.59),
      makeString(3, 'F#', 3, 185.0),
      makeString(2, 'A#', 3, 233.08),
      makeString(1, 'D#', 4, 311.13),
    ],
  },
  {
    id: 'full-step-down',
    name: 'Full-Step Down (D)',
    category: 'down-tune',
    strings: [
      makeString(6, 'D', 2, 73.42),
      makeString(5, 'G', 2, 98.0),
      makeString(4, 'C', 3, 130.81),
      makeString(3, 'F', 3, 174.61),
      makeString(2, 'A', 3, 220.0),
      makeString(1, 'D', 4, 293.66),
    ],
  },
  {
    id: 'c-standard',
    name: 'C Standard',
    category: 'down-tune',
    strings: [
      makeString(6, 'C', 2, 65.41),
      makeString(5, 'F', 2, 87.31),
      makeString(4, 'A#', 2, 116.54),
      makeString(3, 'D#', 3, 155.56),
      makeString(2, 'G', 3, 196.0),
      makeString(1, 'C', 4, 261.63),
    ],
  },
  {
    id: 'open-c',
    name: 'Open C',
    category: 'open',
    strings: [
      makeString(6, 'C', 2, 65.41),
      makeString(5, 'G', 2, 98.0),
      makeString(4, 'C', 3, 130.81),
      makeString(3, 'G', 3, 196.0),
      makeString(2, 'C', 4, 261.63),
      makeString(1, 'E', 4, 329.63),
    ],
  },
  {
    id: 'open-d',
    name: 'Open D',
    category: 'open',
    strings: [
      makeString(6, 'D', 2, 73.42),
      makeString(5, 'A', 2, 110.0),
      makeString(4, 'D', 3, 146.83),
      makeString(3, 'F#', 3, 185.0),
      makeString(2, 'A', 3, 220.0),
      makeString(1, 'D', 4, 293.66),
    ],
  },
  {
    id: 'open-g',
    name: 'Open G',
    category: 'open',
    strings: [
      makeString(6, 'D', 2, 73.42),
      makeString(5, 'G', 2, 98.0),
      makeString(4, 'D', 3, 146.83),
      makeString(3, 'G', 3, 196.0),
      makeString(2, 'B', 3, 246.94),
      makeString(1, 'D', 4, 293.66),
    ],
  },
  {
    id: 'dadgad',
    name: 'DADGAD',
    category: 'open',
    strings: [
      makeString(6, 'D', 2, 73.42),
      makeString(5, 'A', 2, 110.0),
      makeString(4, 'D', 3, 146.83),
      makeString(3, 'G', 3, 196.0),
      makeString(2, 'A', 3, 220.0),
      makeString(1, 'D', 4, 293.66),
    ],
  },
  {
    id: 'chromatic',
    name: 'Chromatic Mode',
    category: 'chromatic',
    isChromatic: true,
    strings: [],
  },
];

export const DEFAULT_PRESET_ID = 'standard-e';

export const PRESET_CATEGORY_LABELS: Record<TuningCategory, string> = {
  standard: 'Standard',
  drop: 'Drop',
  'down-tune': 'Down-Tune',
  open: 'Open',
  chromatic: 'Chromatic',
  custom: 'Custom',
};

export function getPresetById(
  id: string,
  customPresets: TuningPreset[] = [],
): TuningPreset {
  return (
    BUILT_IN_PRESETS.find((preset) => preset.id === id) ??
    customPresets.find((preset) => preset.id === id) ??
    BUILT_IN_PRESETS[0]
  );
}
