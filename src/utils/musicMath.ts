import type {
  GuitarStringNumber,
  Note,
  NoteName,
  NoteNotation,
  StringTarget,
  TuningDirection,
} from '../types/tuner';

export const NOTE_NAMES: readonly NoteName[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

const SOLFEGE_MAP: Record<NoteName, string> = {
  C: 'Do',
  'C#': 'Do#',
  D: 'Re',
  'D#': 'Re#',
  E: 'Mi',
  F: 'Fa',
  'F#': 'Fa#',
  G: 'Sol',
  'G#': 'Sol#',
  A: 'La',
  'A#': 'La#',
  B: 'Si',
};

export const DEFAULT_A4_HZ = 440;
export const MIN_A4_HZ = 415;
export const MAX_A4_HZ = 465;

/** Safe guitar custom tuning bounds from PRD.md section 4.2: B1 (35) to G4 (67). */
export const MIN_GUITAR_MIDI = 35; // B1
export const MAX_GUITAR_MIDI = 67; // G4

/** Chromatic mode bounds from PRD.md section 4.1: C1 (24) to B5 (83). */
export const MIN_CHROMATIC_MIDI = 24; // C1
export const MAX_CHROMATIC_MIDI = 83; // B5

/** Valid guitar pitch detection band from PRD.md section 5.2. */
export const MIN_DETECT_HZ = 55;
export const MAX_DETECT_HZ = 1200;

export function clampA4(refA4: number): number {
  if (!Number.isFinite(refA4)) return DEFAULT_A4_HZ;
  return Math.min(MAX_A4_HZ, Math.max(MIN_A4_HZ, Math.round(refA4)));
}

/**
 * Converts note name + octave (scientific pitch notation) to MIDI note number.
 * C4 = 60, A4 = 69.
 */
export function noteToMidi(note: NoteName, octave: number): number {
  const index = NOTE_NAMES.indexOf(note);
  return (octave + 1) * 12 + index;
}

/**
 * Calculates frequency (Hz) for a given MIDI number under dynamic A4 calibration.
 */
export function midiToFrequency(
  midi: number,
  refA4: number = DEFAULT_A4_HZ,
): number {
  return refA4 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Converts frequency (Hz) to continuous MIDI note number under dynamic A4 calibration.
 * Formula: midi = 12 * log2(freq / refA4) + 69
 */
export function frequencyToMidi(
  frequency: number,
  refA4: number = DEFAULT_A4_HZ,
): number {
  if (frequency <= 0 || refA4 <= 0) return 0;
  return 12 * Math.log2(frequency / refA4) + 69;
}

/**
 * Converts an integer MIDI note number into a structured Note object.
 */
export function midiToNoteInfo(
  midi: number,
  refA4: number = DEFAULT_A4_HZ,
): Note {
  const roundedMidi = Math.round(midi);
  const noteIndex = ((roundedMidi % 12) + 12) % 12;
  const name = NOTE_NAMES[noteIndex];
  const octave = Math.floor(roundedMidi / 12) - 1;
  const frequency = Number(midiToFrequency(roundedMidi, refA4).toFixed(2));

  return {
    name,
    octave,
    midi: roundedMidi,
    label: `${name}${octave}`,
    frequency,
  };
}

/**
 * Computes cent deviation between measured frequency and target frequency.
 * Formula: cents = 1200 * log2(freq / targetFreq)
 */
export function getCentsOffset(
  frequency: number,
  targetFrequency: number,
): number {
  if (frequency <= 0 || targetFrequency <= 0) return 0;
  return 1200 * Math.log2(frequency / targetFrequency);
}

/**
 * Computes the calibrated target frequency for a guitar string under custom A4 reference.
 */
export function getCalibratedTargetFrequency(
  target: Pick<StringTarget, 'midi' | 'frequency'>,
  refA4: number = DEFAULT_A4_HZ,
): number {
  if (refA4 === DEFAULT_A4_HZ) {
    return target.frequency;
  }
  return Number(midiToFrequency(target.midi, refA4).toFixed(2));
}

/**
 * Formats a note name in either standard A-B-C or Solfège Do-Re-Mi notation.
 */
export function formatNoteName(
  note: NoteName,
  notation: NoteNotation = 'standard',
): string {
  return notation === 'solfege' ? SOLFEGE_MAP[note] : note;
}

/**
 * Formats a note with octave in the selected notation (e.g., "E2" or "Mi2").
 */
export function formatNoteWithOctave(
  note: NoteName,
  octave: number,
  notation: NoteNotation = 'standard',
): string {
  return `${formatNoteName(note, notation)}${octave}`;
}

/**
 * Maps an incoming frequency to the nearest chromatic note (clamped to C1–B5)
 * and returns its cent offset relative to that note.
 */
export function frequencyToChromaticNote(
  frequency: number,
  refA4: number = DEFAULT_A4_HZ,
): {
  note: NoteName;
  octave: number;
  midi: number;
  cents: number;
  targetFrequency: number;
} {
  const continuousMidi = frequencyToMidi(frequency, refA4);
  const nearestMidi = Math.min(
    MAX_CHROMATIC_MIDI,
    Math.max(MIN_CHROMATIC_MIDI, Math.round(continuousMidi)),
  );
  const noteInfo = midiToNoteInfo(nearestMidi, refA4);
  const exactTargetFreq = midiToFrequency(nearestMidi, refA4);
  const cents = getCentsOffset(frequency, exactTargetFreq);

  return {
    note: noteInfo.name,
    octave: noteInfo.octave,
    midi: nearestMidi,
    cents,
    targetFrequency: Number(exactTargetFreq.toFixed(2)),
  };
}

/**
 * Finds the closest guitar string target from an active preset for Auto Mode.
 */
export function findClosestString(
  frequency: number,
  strings: StringTarget[],
  refA4: number = DEFAULT_A4_HZ,
): {
  stringTarget: StringTarget;
  targetFrequency: number;
  cents: number;
} | null {
  if (strings.length === 0 || frequency <= 0) return null;

  let bestMatch = strings[0];
  let bestTargetFreq = midiToFrequency(bestMatch.midi, refA4);
  let bestCents = getCentsOffset(frequency, bestTargetFreq);
  let minAbsCents = Math.abs(bestCents);

  for (let i = 1; i < strings.length; i += 1) {
    const candidate = strings[i];
    const targetFreq = midiToFrequency(candidate.midi, refA4);
    const cents = getCentsOffset(frequency, targetFreq);
    const absCents = Math.abs(cents);

    if (absCents < minAbsCents) {
      minAbsCents = absCents;
      bestMatch = candidate;
      bestTargetFreq = targetFreq;
      bestCents = cents;
    }
  }

  return {
    stringTarget: bestMatch,
    targetFrequency: Number(bestTargetFreq.toFixed(2)),
    cents: bestCents,
  };
}

/**
 * Classifies cent deviation into direction and status thresholds.
 * Standard in-tune threshold: ±3 cents; Pro Accuracy mode: ±1 cent.
 * Amber approach threshold: ±15 cents.
 */
export function evaluateTuningState(
  cents: number,
  proAccuracy: boolean = false,
): {
  direction: TuningDirection;
  isInTune: boolean;
  isClose: boolean;
} {
  const inTuneLimit = proAccuracy ? 1 : 3;
  const absCents = Math.abs(cents);

  if (absCents <= inTuneLimit) {
    return {
      direction: 'in-tune',
      isInTune: true,
      isClose: true,
    };
  }

  return {
    direction: cents < 0 ? 'flat' : 'sharp',
    isInTune: false,
    isClose: absCents <= 15,
  };
}

/**
 * Builds a StringTarget from a string number and MIDI pitch (clamped to B1–G4).
 */
export function createCustomStringTarget(
  stringNumber: GuitarStringNumber,
  midi: number,
  refA4: number = DEFAULT_A4_HZ,
): StringTarget {
  const clampedMidi = Math.min(
    MAX_GUITAR_MIDI,
    Math.max(MIN_GUITAR_MIDI, Math.round(midi)),
  );
  const info = midiToNoteInfo(clampedMidi, refA4);

  return {
    stringNumber,
    note: info.name,
    octave: info.octave,
    midi: clampedMidi,
    frequency: info.frequency,
  };
}

/**
 * Shifts a string target by ±N semitones within safe guitar range (B1 to G4)
 * and recalculates its frequency.
 */
export function shiftStringTargetSemitone(
  target: StringTarget,
  deltaSemitones: number,
  refA4: number = DEFAULT_A4_HZ,
): StringTarget {
  return createCustomStringTarget(
    target.stringNumber,
    target.midi + deltaSemitones,
    refA4,
  );
}

/**
 * Builds a complete 6-string custom tuning array (Strings 6 -> 1) from MIDI numbers.
 */
export function createCustomTuningStrings(
  midiList: readonly [number, number, number, number, number, number],
  refA4: number = DEFAULT_A4_HZ,
): StringTarget[] {
  const stringNumbers: readonly GuitarStringNumber[] = [6, 5, 4, 3, 2, 1];
  return stringNumbers.map((stringNumber, idx) =>
    createCustomStringTarget(stringNumber, midiList[idx], refA4),
  );
}
