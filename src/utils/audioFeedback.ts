import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

interface ActiveVoice {
  oscillators: OscillatorNode[];
  filter: BiquadFilterNode;
  masterGain: GainNode;
  cleanupTimer: number | null;
}

const OUTPUT_FEEDBACK_MARGIN_MS = 180;
const CHIME_TOTAL_DURATION_MS = 405;

let sharedAudioContext: AudioContext | null = null;
let activeReferenceVoice: ActiveVoice | null = null;
let outputBusyUntilMs = 0;

function extendOutputBusy(durationMs: number): void {
  if (typeof performance === 'undefined') return;
  const target = performance.now() + Math.max(0, durationMs) + OUTPUT_FEEDBACK_MARGIN_MS;
  if (target > outputBusyUntilMs) {
    outputBusyUntilMs = target;
  }
}

/**
 * Returns the performance.now() timestamp until which speaker output
 * (reference tone or in-tune chime + room decay margin) may be audible to the mic.
 */
export function getOutputBusyUntil(): number {
  return outputBusyUntilMs;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const legacyWindow = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext ?? legacyWindow.webkitAudioContext ?? null;
}

async function getReadyAudioContext(): Promise<AudioContext | null> {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new Ctor();
  }

  if (sharedAudioContext.state === 'suspended') {
    await sharedAudioContext.resume();
  }

  return sharedAudioContext;
}

function teardownVoice(voice: ActiveVoice): void {
  if (voice.cleanupTimer !== null) {
    window.clearTimeout(voice.cleanupTimer);
    voice.cleanupTimer = null;
  }

  for (const osc of voice.oscillators) {
    try {
      osc.stop();
    } catch {
      // Oscillator may already be stopped.
    }
    try {
      osc.disconnect();
    } catch {
      // Ignore disconnect errors on already-cleaned nodes.
    }
  }

  try {
    voice.filter.disconnect();
    voice.masterGain.disconnect();
  } catch {
    // Ignore disconnect errors.
  }
}

/**
 * Stops any currently playing reference tone smoothly to prevent clicks or overlap
 * when the user taps multiple string pegs rapidly.
 */
export function stopReferenceTone(): void {
  const voice = activeReferenceVoice;
  if (!voice) return;
  activeReferenceVoice = null;

  if (typeof performance !== 'undefined') {
    outputBusyUntilMs = Math.min(
      outputBusyUntilMs,
      performance.now() + OUTPUT_FEEDBACK_MARGIN_MS,
    );
  }

  const ctx = sharedAudioContext;
  if (!ctx || ctx.state === 'closed') {
    teardownVoice(voice);
    return;
  }

  const now = ctx.currentTime;
  try {
    voice.masterGain.gain.cancelScheduledValues(now);
    voice.masterGain.gain.setValueAtTime(
      Math.max(voice.masterGain.gain.value, 0.0001),
      now,
    );
    voice.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
  } catch {
    teardownVoice(voice);
    return;
  }

  if (voice.cleanupTimer !== null) {
    window.clearTimeout(voice.cleanupTimer);
  }
  voice.cleanupTimer = window.setTimeout(() => {
    teardownVoice(voice);
  }, 30);
}

/**
 * Synthesizes a warm plucked acoustic guitar reference tone for Manual Mode
 * using dual oscillators, a decaying lowpass filter, and a fast pluck ADSR envelope.
 */
export async function playReferenceTone(
  frequency: number,
  durationSeconds: number = 1.4,
): Promise<void> {
  if (!Number.isFinite(frequency) || frequency <= 0) return;

  try {
    const clampedDuration = Math.max(0.35, durationSeconds);
    // Reserve busy window immediately before async resume/start to prevent mic self-feedback race.
    extendOutputBusy((clampedDuration + 0.02) * 1000);

    const ctx = await getReadyAudioContext();
    if (!ctx) {
      outputBusyUntilMs = 0;
      return;
    }

    stopReferenceTone();
    extendOutputBusy((clampedDuration + 0.02) * 1000);

    const now = ctx.currentTime;

    // Warm plucked acoustic string blend: triangle fundamental + subtle 2nd/3rd harmonics
    const fundamentalOsc = ctx.createOscillator();
    fundamentalOsc.type = 'triangle';
    fundamentalOsc.frequency.setValueAtTime(frequency, now);

    const fundamentalGain = ctx.createGain();
    fundamentalGain.gain.setValueAtTime(0.76, now);

    const secondHarmonicOsc = ctx.createOscillator();
    secondHarmonicOsc.type = 'sine';
    secondHarmonicOsc.frequency.setValueAtTime(frequency * 2, now);

    const secondHarmonicGain = ctx.createGain();
    secondHarmonicGain.gain.setValueAtTime(0.22, now);

    const thirdHarmonicOsc = ctx.createOscillator();
    thirdHarmonicOsc.type = 'sine';
    thirdHarmonicOsc.frequency.setValueAtTime(frequency * 3, now);

    const thirdHarmonicGain = ctx.createGain();
    thirdHarmonicGain.gain.setValueAtTime(0.06, now);

    // Lowpass filter simulates string harmonic damping right after the pluck
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.9, now);
    const initialCutoff = Math.min(Math.max(frequency * 5.5, 900), 3600);
    const sustainCutoff = Math.max(frequency * 2.0, 380);
    filter.frequency.setValueAtTime(initialCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(sustainCutoff, now + 0.55);

    // Fast pluck ADSR envelope
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.32, now + 0.008);
    masterGain.gain.exponentialRampToValueAtTime(0.14, now + 0.14);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + clampedDuration);

    fundamentalOsc.connect(fundamentalGain);
    secondHarmonicOsc.connect(secondHarmonicGain);
    thirdHarmonicOsc.connect(thirdHarmonicGain);

    fundamentalGain.connect(filter);
    secondHarmonicGain.connect(filter);
    thirdHarmonicGain.connect(filter);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    const voice: ActiveVoice = {
      oscillators: [fundamentalOsc, secondHarmonicOsc, thirdHarmonicOsc],
      filter,
      masterGain,
      cleanupTimer: null,
    };
    activeReferenceVoice = voice;

    fundamentalOsc.start(now);
    secondHarmonicOsc.start(now);
    thirdHarmonicOsc.start(now);

    const stopAt = now + clampedDuration + 0.02;
    fundamentalOsc.stop(stopAt);
    secondHarmonicOsc.stop(stopAt);
    thirdHarmonicOsc.stop(stopAt);

    voice.cleanupTimer = window.setTimeout(() => {
      if (activeReferenceVoice === voice) {
        activeReferenceVoice = null;
      }
      teardownVoice(voice);
    }, Math.ceil((clampedDuration + 0.08) * 1000));
  } catch {
    // Ignore audio context errors (e.g., browser autoplay policy before gesture).
  }
}

/**
 * Plays a gentle, short harmonic sine chime when a string locks in tune.
 */
export async function playInTuneChime(): Promise<void> {
  try {
    extendOutputBusy(CHIME_TOTAL_DURATION_MS);

    const ctx = await getReadyAudioContext();
    if (!ctx) return;

    extendOutputBusy(CHIME_TOTAL_DURATION_MS);
    const now = ctx.currentTime;
    const notes: ReadonlyArray<{ freq: number; delay: number; peak: number; dur: number }> = [
      { freq: 880, delay: 0, peak: 0.11, dur: 0.28 },
      { freq: 1318.51, delay: 0.045, peak: 0.08, dur: 0.34 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + note.delay);
      gain.gain.linearRampToValueAtTime(note.peak, now + note.delay + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.delay + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.delay);
      osc.stop(now + note.delay + note.dur + 0.02);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors.
        }
      };
    }
  } catch {
    // Ignore audio errors safely.
  }
}

/**
 * Triggers a short tactile haptic pulse when a string locks in tune.
 * Uses Capacitor Haptics on native Android with navigator.vibrate(35) fallback on web.
 */
export async function triggerInTuneHaptic(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success });
      return;
    }

    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(35);
      }
    } catch {
      // Ignore on unsupported desktop browsers.
    }
  }
}

/**
 * Releases shared audio synthesis resources when tearing down.
 */
export function disposeAudioFeedback(): void {
  stopReferenceTone();
  outputBusyUntilMs = 0;
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') {
    sharedAudioContext.close().catch(() => {});
  }
  sharedAudioContext = null;
}
