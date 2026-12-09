/**
 * Core domain types for TuneBox (Offline Guitar Tuner).
 */

export type NoteName =
  | 'C'
  | 'C#'
  | 'D'
  | 'D#'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'G#'
  | 'A'
  | 'A#'
  | 'B';

export type NoteNotation = 'standard' | 'solfege';

export type GuitarStringNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface Note {
  /** Chromatic note name in standard A-B-C notation. */
  name: NoteName;
  /** Scientific pitch octave (e.g., 2 for E2, 4 for A4). */
  octave: number;
  /** MIDI note number (A4 = 69). */
  midi: number;
  /** Combined note + octave label (e.g., "E2"). */
  label: string;
  /** Frequency in Hz at the active A4 reference pitch. */
  frequency: number;
}

export interface StringTarget {
  /** Guitar string number: 6 (lowest pitch) to 1 (highest pitch). */
  stringNumber: GuitarStringNumber;
  /** Target chromatic note name. */
  note: NoteName;
  /** Target octave number. */
  octave: number;
  /** MIDI note number for dynamic A4 pitch recalculation. */
  midi: number;
  /** Target frequency in Hz at A4 = 440 Hz. */
  frequency: number;
}

export type TuningCategory =
  | 'standard'
  | 'drop'
  | 'down-tune'
  | 'open'
  | 'chromatic'
  | 'custom';

export interface TuningPreset {
  id: string;
  name: string;
  category: TuningCategory;
  /** Ordered from String 6 -> String 1; empty for Chromatic Mode. */
  strings: StringTarget[];
  isChromatic?: boolean;
  isCustom?: boolean;
}

export interface TunerSettings {
  /** Reference pitch for A4 in Hz (range: 415–465 Hz, default: 440 Hz). */
  a4Reference: number;
  /** Enables ±1 cent strict target & Hz/A4 telemetry strip. */
  proAccuracyMode: boolean;
  /** Mirrors the 3+3 headstock layout horizontally for left-handed players. */
  leftHandedMode: boolean;
  /** Display notation: A-B-C ('standard') or Do-Re-Mi ('solfege'). */
  noteNotation: NoteNotation;
  /** Play subtle chime sound when string locks in tune. */
  inTuneChimeEnabled: boolean;
  /** Trigger short Capacitor haptic pulse when string locks in tune. */
  hapticEnabled: boolean;
  /** RMS amplitude threshold for the audio noise gate (default: 0.01). */
  noiseGateThreshold: number;
}

export type MicPermissionStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'denied'
  | 'error';

export type TuningDirection = 'flat' | 'sharp' | 'in-tune' | 'idle';

export interface PitchDetectionResult {
  /** Detected fundamental frequency in Hz. */
  frequency: number;
  /** Pitch clarity score from Pitchy (0.0 to 1.0). */
  clarity: number;
  /** Input frame Root Mean Square amplitude. */
  rms: number;
  /** Continuous MIDI pitch value (can be fractional). */
  midi: number;
  /** Nearest note name. */
  note: NoteName;
  /** Nearest note octave. */
  octave: number;
  /** Formatted note label using active notation. */
  noteLabel: string;
  /** Deviation in cents relative to targetFrequency (-50 to +50+ range). */
  cents: number;
  /** Matched guitar string target (null in Chromatic Mode or idle). */
  targetString: StringTarget | null;
  /** Reference target frequency in Hz calibrated to referenceA4. */
  targetFrequency: number;
  /** Tuning guidance state. */
  direction: TuningDirection;
  /** True when within ±15 cents approach window (Amber warning state). */
  isClose: boolean;
  /** True when within in-tune threshold (±3 cents standard, ±1 cent Pro). */
  isInTune: boolean;
  /** Detection timestamp in milliseconds (performance.now() or Date.now()). */
  timestamp: number;
}

export const DEFAULT_TUNER_SETTINGS: TunerSettings = {
  a4Reference: 440,
  proAccuracyMode: false,
  leftHandedMode: false,
  noteNotation: 'standard',
  inTuneChimeEnabled: true,
  hapticEnabled: true,
  noiseGateThreshold: 0.01,
};
