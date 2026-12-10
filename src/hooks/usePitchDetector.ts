import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { PitchDetector } from 'pitchy';
import type {
  GuitarStringNumber,
  MicPermissionStatus,
  PitchDetectionResult,
  StringTarget,
  TunerSettings,
  TuningPreset,
} from '../types/tuner';
import { getOutputBusyUntil } from '../utils/audioFeedback';
import {
  evaluateTuningState,
  findClosestString,
  formatNoteWithOctave,
  frequencyToChromaticNote,
  frequencyToMidi,
  getCalibratedTargetFrequency,
  getCentsOffset,
  MAX_DETECT_HZ,
  MIN_DETECT_HZ,
} from '../utils/musicMath';

const FFT_SIZE = 4096;
const MIN_CLARITY = 0.85;
const MEDIAN_WINDOW_SIZE = 5;
const EMA_ALPHA = 0.28;
const SILENCE_RESET_MS = 350;
const LOCK_STABILITY_MS = 400;

function computeRms(samples: Float32Array): number {
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i];
    sumSquares += sample * sample;
  }
  return Math.sqrt(sumSquares / samples.length);
}

function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function mapMicError(error: unknown): {
  status: MicPermissionStatus;
  message: string;
} {
  if (error instanceof DOMException) {
    if (
      error.name === 'NotAllowedError' ||
      error.name === 'PermissionDeniedError'
    ) {
      return {
        status: 'denied',
        message:
          'Izin mikrofon ditolak. Aktifkan akses mikrofon di Pengaturan Aplikasi untuk menyetem gitar.',
      };
    }

    if (
      error.name === 'NotFoundError' ||
      error.name === 'DevicesNotFoundError'
    ) {
      return {
        status: 'error',
        message: 'Mikrofon tidak ditemukan pada perangkat ini.',
      };
    }

    if (
      error.name === 'NotReadableError' ||
      error.name === 'TrackStartError'
    ) {
      return {
        status: 'error',
        message:
          'Mikrofon sedang digunakan oleh aplikasi lain atau tidak dapat diakses.',
      };
    }
  }

  return {
    status: 'error',
    message: 'Gagal mengaktifkan mikrofon. Pastikan perangkat mendukung audio input.',
  };
}

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.onended = null;
    try {
      track.stop();
    } catch {
      // Ignore track stop errors.
    }
  }
}

function closeAudioContext(audioContext: AudioContext | null): void {
  if (!audioContext || audioContext.state === 'closed') return;
  audioContext.onstatechange = null;
  audioContext.close().catch(() => {});
}

export interface UsePitchDetectorOptions {
  preset: TuningPreset;
  settings: TunerSettings;
  /** In Manual Mode, locks detection target to a specific string (1..6). Null/undefined = Auto Mode. */
  manualStringNumber?: GuitarStringNumber | null;
  /** Pauses pitch analysis frames while modal sheets or builders are open. */
  paused?: boolean;
  /** Fired once per pluck/string when pitch remains inside the in-tune window for >= 400 ms. */
  onStringLocked?: (result: PitchDetectionResult) => void;
}

export interface UsePitchDetectorReturn {
  status: MicPermissionStatus;
  errorMessage: string | null;
  result: PitchDetectionResult | null;
  isLocked: boolean;
  start: () => Promise<void>;
  stop: () => void;
}

interface AudioPipeline {
  audioContext: AudioContext;
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  detector: PitchDetector<Float32Array>;
  buffer: Float32Array<ArrayBuffer>;
}

/**
 * Real-time guitar pitch detection hook powered by Web Audio API + Pitchy (MPM).
 * Disables voice-call DSP filters (AEC/NS/AGC), applies RMS noise gating,
 * 5-frame median + EMA visual smoothing, and 400 ms stability lock detection.
 */
export function usePitchDetector({
  preset,
  settings,
  manualStringNumber = null,
  paused = false,
  onStringLocked,
}: UsePitchDetectorOptions): UsePitchDetectorReturn {
  const [status, setStatus] = useState<MicPermissionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<PitchDetectionResult | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);

  // Sync reactive props into refs so the 60fps loop reads latest values without restarting audio.
  const presetRef = useRef<TuningPreset>(preset);
  const settingsRef = useRef<TunerSettings>(settings);
  const manualStringRef = useRef<GuitarStringNumber | null>(manualStringNumber);
  const pausedRef = useRef<boolean>(paused);
  const statusRef = useRef<MicPermissionStatus>(status);
  const onStringLockedRef = useRef(onStringLocked);

  presetRef.current = preset;
  settingsRef.current = settings;
  manualStringRef.current = manualStringNumber;
  pausedRef.current = paused;
  statusRef.current = status;
  onStringLockedRef.current = onStringLocked;

  // Audio graph & RAF handles
  const pipelineRef = useRef<AudioPipeline | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const sessionTokenRef = useRef<number>(0);
  const isStartingRef = useRef<boolean>(false);
  const wasListeningRef = useRef<boolean>(false);

  // Smoothing & stability lock tracking refs
  const centsWindowRef = useRef<number[]>([]);
  const freqWindowRef = useRef<number[]>([]);
  const emaCentsRef = useRef<number | null>(null);
  const emaFreqRef = useRef<number | null>(null);
  const lastValidSignalAtRef = useRef<number>(0);
  const lastTargetKeyRef = useRef<string | null>(null);
  const inTuneSinceRef = useRef<number | null>(null);
  const hasFiredLockRef = useRef<boolean>(false);

  const resetSmoothingAndLock = useCallback((rearmLock: boolean) => {
    centsWindowRef.current = [];
    freqWindowRef.current = [];
    emaCentsRef.current = null;
    emaFreqRef.current = null;
    inTuneSinceRef.current = null;
    if (rearmLock) {
      hasFiredLockRef.current = false;
      lastTargetKeyRef.current = null;
    }
    setIsLocked(false);
  }, []);

  // Re-arm and clear smoothing when preset or manual string selection changes.
  useEffect(() => {
    resetSmoothingAndLock(true);
    setResult(null);
  }, [preset.id, manualStringNumber, resetSmoothingAndLock]);

  const teardownPipeline = useCallback(() => {
    sessionTokenRef.current += 1;
    isStartingRef.current = false;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const pipeline = pipelineRef.current;
    pipelineRef.current = null;

    if (pipeline) {
      try {
        pipeline.source.disconnect();
        pipeline.analyser.disconnect();
      } catch {
        // Ignore already-disconnected nodes.
      }

      stopStreamTracks(pipeline.stream);
      closeAudioContext(pipeline.audioContext);
    }

    lastValidSignalAtRef.current = 0;
    resetSmoothingAndLock(true);
    setResult(null);
  }, [resetSmoothingAndLock]);

  const stop = useCallback(() => {
    wasListeningRef.current = false;
    teardownPipeline();
    setStatus('idle');
    setErrorMessage(null);
  }, [teardownPipeline]);

  // Clear stale pitch state when paused (e.g. while modal sheets are open).
  useEffect(() => {
    if (!paused) return;
    lastValidSignalAtRef.current = 0;
    resetSmoothingAndLock(true);
    setResult((prev) => (prev === null ? prev : null));
  }, [paused, resetSmoothingAndLock]);

  const runAnalysisFrame = useCallback(() => {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;

    const now = performance.now();

    // Ignore analysis while UI is paused or speaker output (reference tone / chime) is audible
    if (pausedRef.current || now < getOutputBusyUntil()) {
      rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
      return;
    }

    const currentSettings = settingsRef.current;
    const currentPreset = presetRef.current;
    const lockedManualString = manualStringRef.current;

    pipeline.analyser.getFloatTimeDomainData(pipeline.buffer);
    const rms = computeRms(pipeline.buffer);

    const handleSilenceTimeout = () => {
      if (
        lastValidSignalAtRef.current > 0 &&
        now - lastValidSignalAtRef.current > SILENCE_RESET_MS
      ) {
        lastValidSignalAtRef.current = 0;
        resetSmoothingAndLock(true);
        setResult((prev) => (prev === null ? prev : null));
      }
    };

    // 1. RMS Noise Gate
    if (rms < currentSettings.noiseGateThreshold) {
      handleSilenceTimeout();
      rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
      return;
    }

    // 2. Pitch detection via Pitchy (MPM)
    const [rawFreq, clarity] = pipeline.detector.findPitch(
      pipeline.buffer,
      pipeline.audioContext.sampleRate,
    );

    if (
      clarity < MIN_CLARITY ||
      !Number.isFinite(rawFreq) ||
      rawFreq < MIN_DETECT_HZ ||
      rawFreq > MAX_DETECT_HZ
    ) {
      handleSilenceTimeout();
      rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
      return;
    }

    // 3. Resolve target note / string (Chromatic, Manual, or Auto)
    let targetString: StringTarget | null = null;
    let targetFrequency = 0;
    let rawCents = 0;
    let noteName = 'E' as PitchDetectionResult['note'];
    let octave = 2;
    let targetKey = '';

    if (currentPreset.isChromatic || currentPreset.strings.length === 0) {
      const chromatic = frequencyToChromaticNote(
        rawFreq,
        currentSettings.a4Reference,
      );
      targetString = null;
      targetFrequency = chromatic.targetFrequency;
      rawCents = chromatic.cents;
      noteName = chromatic.note;
      octave = chromatic.octave;
      targetKey = `chromatic:${chromatic.midi}`;
    } else if (lockedManualString !== null) {
      const matched =
        currentPreset.strings.find(
          (s) => s.stringNumber === lockedManualString,
        ) ?? currentPreset.strings[0];
      targetString = matched;
      targetFrequency = getCalibratedTargetFrequency(
        matched,
        currentSettings.a4Reference,
      );
      rawCents = getCentsOffset(rawFreq, targetFrequency);
      noteName = matched.note;
      octave = matched.octave;
      targetKey = `manual:${matched.stringNumber}:${matched.midi}`;
    } else {
      const closest = findClosestString(
        rawFreq,
        currentPreset.strings,
        currentSettings.a4Reference,
      );
      if (!closest) {
        rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
        return;
      }
      targetString = closest.stringTarget;
      targetFrequency = closest.targetFrequency;
      rawCents = closest.cents;
      noteName = closest.stringTarget.note;
      octave = closest.stringTarget.octave;
      targetKey = `auto:${closest.stringTarget.stringNumber}:${closest.stringTarget.midi}`;
    }

    lastValidSignalAtRef.current = now;

    // 4. Fast reset if target string or chromatic note changed
    if (lastTargetKeyRef.current !== null && lastTargetKeyRef.current !== targetKey) {
      resetSmoothingAndLock(true);
    }
    lastTargetKeyRef.current = targetKey;

    // 5. Visual smoothing: 5-frame median filter + EMA for jitter-free 60fps needle
    const centsWin = centsWindowRef.current;
    centsWin.push(rawCents);
    if (centsWin.length > MEDIAN_WINDOW_SIZE) centsWin.shift();
    const medianCents = computeMedian(centsWin);

    const freqWin = freqWindowRef.current;
    freqWin.push(rawFreq);
    if (freqWin.length > MEDIAN_WINDOW_SIZE) freqWin.shift();
    const medianFreq = computeMedian(freqWin);

    const smoothedCents =
      emaCentsRef.current === null
        ? medianCents
        : EMA_ALPHA * medianCents + (1 - EMA_ALPHA) * emaCentsRef.current;
    emaCentsRef.current = smoothedCents;

    const smoothedFreq =
      emaFreqRef.current === null
        ? medianFreq
        : EMA_ALPHA * medianFreq + (1 - EMA_ALPHA) * emaFreqRef.current;
    emaFreqRef.current = smoothedFreq;

    const evaluation = evaluateTuningState(
      smoothedCents,
      currentSettings.proAccuracyMode,
    );

    const frameResult: PitchDetectionResult = {
      frequency: Number(smoothedFreq.toFixed(2)),
      clarity: Number(clarity.toFixed(3)),
      rms: Number(rms.toFixed(4)),
      midi: frequencyToMidi(smoothedFreq, currentSettings.a4Reference),
      note: noteName,
      octave,
      noteLabel: formatNoteWithOctave(
        noteName,
        octave,
        currentSettings.noteNotation,
      ),
      cents: Number(smoothedCents.toFixed(1)),
      targetString,
      targetFrequency,
      direction: evaluation.direction,
      isClose: evaluation.isClose,
      isInTune: evaluation.isInTune,
      timestamp: now,
    };

    // 6. In-Tune Lock Stability (>= 400 ms continuous inside zone)
    if (evaluation.isInTune) {
      if (inTuneSinceRef.current === null) {
        inTuneSinceRef.current = now;
      }
      const heldDuration = now - inTuneSinceRef.current;
      if (heldDuration >= LOCK_STABILITY_MS) {
        setIsLocked(true);
        if (!hasFiredLockRef.current) {
          hasFiredLockRef.current = true;
          onStringLockedRef.current?.(frameResult);
        }
      } else {
        setIsLocked(false);
      }
    } else {
      inTuneSinceRef.current = null;
      setIsLocked(false);
    }

    setResult(frameResult);
    rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
  }, [resetSmoothingAndLock]);

  const start = useCallback(async () => {
    if (pipelineRef.current || isStartingRef.current) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      statusRef.current = 'error';
      setStatus('error');
      setErrorMessage(
        'Akses mikrofon tidak tersedia. Pastikan aplikasi berjalan pada konteks HTTPS / Capacitor yang aman.',
      );
      return;
    }

    isStartingRef.current = true;
    const myToken = ++sessionTokenRef.current;
    statusRef.current = 'requesting';
    setStatus('requesting');
    setErrorMessage(null);

    let stream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      // Abort cleanly if stop() or unmount occurred while awaiting permission.
      if (sessionTokenRef.current !== myToken) {
        stopStreamTracks(stream);
        stream = null;
        return;
      }

      const LegacyWindow = window as Window & {
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = window.AudioContext ?? LegacyWindow.webkitAudioContext;
      if (!AudioCtx) {
        stopStreamTracks(stream);
        stream = null;
        statusRef.current = 'error';
        setStatus('error');
        setErrorMessage('Web Audio API tidak didukung pada perangkat ini.');
        return;
      }

      audioContext = new AudioCtx();
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      if (sessionTokenRef.current !== myToken) {
        stopStreamTracks(stream);
        closeAudioContext(audioContext);
        stream = null;
        audioContext = null;
        return;
      }

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      source.connect(analyser);

      const detector = PitchDetector.forFloat32Array(FFT_SIZE);
      const buffer = new Float32Array(new ArrayBuffer(FFT_SIZE * 4));

      const activeStream = stream;
      const activeAudioContext = audioContext;

      for (const track of activeStream.getAudioTracks()) {
        track.onended = () => {
          if (pipelineRef.current?.stream !== activeStream) return;
          wasListeningRef.current = false;
          teardownPipeline();
          statusRef.current = 'error';
          setStatus('error');
          setErrorMessage(
            'Mikrofon terputus atau digunakan oleh aplikasi lain. Ketuk "Coba Lagi" untuk mengaktifkan kembali.',
          );
        };
      }

      activeAudioContext.onstatechange = () => {
        if (pipelineRef.current?.audioContext !== activeAudioContext) return;
        const ctxState = activeAudioContext.state as string;
        if (
          (ctxState === 'suspended' || ctxState === 'interrupted') &&
          (typeof document === 'undefined' ||
            document.visibilityState === 'visible')
        ) {
          activeAudioContext.resume().catch(() => {});
        }
      };

      pipelineRef.current = {
        audioContext: activeAudioContext,
        stream: activeStream,
        source,
        analyser,
        detector,
        buffer,
      };

      wasListeningRef.current = false;
      statusRef.current = 'listening';
      setStatus('listening');
      rafIdRef.current = requestAnimationFrame(runAnalysisFrame);
    } catch (error) {
      stopStreamTracks(stream);
      closeAudioContext(audioContext);
      if (sessionTokenRef.current !== myToken) return;
      const mapped = mapMicError(error);
      statusRef.current = mapped.status;
      setStatus(mapped.status);
      setErrorMessage(mapped.message);
    } finally {
      if (sessionTokenRef.current === myToken) {
        isStartingRef.current = false;
      }
    }
  }, [runAnalysisFrame, teardownPipeline]);

  const startRef = useRef(start);
  const teardownRef = useRef(teardownPipeline);
  startRef.current = start;
  teardownRef.current = teardownPipeline;

  // Release microphone in background / screen-off and auto-recover on foreground return.
  useEffect(() => {
    let isUnmounted = false;
    let appStateHandle: PluginListenerHandle | null = null;

    const handleBackground = () => {
      const isPageHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (pipelineRef.current !== null || (isStartingRef.current && isPageHidden)) {
        wasListeningRef.current = true;
        teardownRef.current();
        statusRef.current = 'idle';
        setStatus('idle');
        setErrorMessage(null);
      }
    };

    const handleForeground = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (wasListeningRef.current) {
        wasListeningRef.current = false;
        void startRef.current();
      } else if (
        statusRef.current === 'denied' ||
        statusRef.current === 'error'
      ) {
        void startRef.current();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBackground();
      } else if (document.visibilityState === 'visible') {
        handleForeground();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        handleForeground();
      } else {
        handleBackground();
      }
    })
      .then((handle) => {
        if (isUnmounted) {
          void handle.remove();
        } else {
          appStateHandle = handle;
        }
      })
      .catch(() => {
        // Ignore on environments without native App plugin support.
      });

    return () => {
      isUnmounted = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (appStateHandle) {
        void appStateHandle.remove();
      }
      teardownRef.current();
    };
  }, []);

  return {
    status,
    errorMessage,
    result,
    isLocked,
    start,
    stop,
  };
}
