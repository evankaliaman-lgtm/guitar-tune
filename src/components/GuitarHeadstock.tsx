import { useState } from 'react';
import { Check } from 'lucide-react';
import type {
  GuitarStringNumber,
  PitchDetectionResult,
  StringTarget,
  TunerSettings,
  TuningPreset,
} from '../types/tuner';
import {
  formatNoteName,
  formatNoteWithOctave,
  getCalibratedTargetFrequency,
} from '../utils/musicMath';

export interface GuitarHeadstockProps {
  preset: TuningPreset;
  settings: TunerSettings;
  isAutoMode: boolean;
  selectedStringNumber: GuitarStringNumber | null;
  tunedStringNumbers: ReadonlySet<GuitarStringNumber>;
  pitchResult: PitchDetectionResult | null;
  isListening: boolean;
  onSelectString: (target: StringTarget, calibratedFrequency: number) => void;
}

interface PegGeometry {
  stringNumber: GuitarStringNumber;
  rowIndex: 0 | 1 | 2;
  postX: number;
  postY: number;
  nutX: number;
  strokeWidth: number;
}

const LEFT_PEG_GEOMETRY: readonly PegGeometry[] = [
  { stringNumber: 4, rowIndex: 0, postX: 132, postY: 84, nutX: 174, strokeWidth: 1.9 },
  { stringNumber: 5, rowIndex: 1, postX: 134, postY: 156, nutX: 162, strokeWidth: 2.3 },
  { stringNumber: 6, rowIndex: 2, postX: 138, postY: 228, nutX: 150, strokeWidth: 2.7 },
];

const RIGHT_PEG_GEOMETRY: readonly PegGeometry[] = [
  { stringNumber: 3, rowIndex: 0, postX: 228, postY: 84, nutX: 186, strokeWidth: 1.6 },
  { stringNumber: 2, rowIndex: 1, postX: 226, postY: 156, nutX: 198, strokeWidth: 1.35 },
  { stringNumber: 1, rowIndex: 2, postX: 222, postY: 228, nutX: 210, strokeWidth: 1.1 },
];

const ROW_TOP_PERCENT = ['23.33%', '43.33%', '63.33%'] as const;

export function GuitarHeadstock({
  preset,
  settings,
  isAutoMode,
  selectedStringNumber,
  tunedStringNumbers,
  pitchResult,
  isListening,
  onSelectString,
}: GuitarHeadstockProps) {
  const [rippleState, setRippleState] = useState<{
    stringNumber: GuitarStringNumber;
    tick: number;
  } | null>(null);

  const stringMap = new Map<GuitarStringNumber, StringTarget>();
  for (const s of preset.strings) {
    stringMap.set(s.stringNumber, s);
  }

  // Active string highlighted either by live pitch detection or manual lock
  const detectedStringNumber =
    isListening && pitchResult?.targetString
      ? pitchResult.targetString.stringNumber
      : null;

  const activeStringNumber: GuitarStringNumber | null = isAutoMode
    ? detectedStringNumber
    : selectedStringNumber;

  const isStringVibrating =
    isListening &&
    pitchResult !== null &&
    activeStringNumber !== null &&
    (isAutoMode || detectedStringNumber === activeStringNumber);

  // Columns swap horizontally when Left-Handed Mode is active
  const leftOrder: readonly GuitarStringNumber[] = settings.leftHandedMode
    ? [3, 2, 1]
    : [4, 5, 6];
  const rightOrder: readonly GuitarStringNumber[] = settings.leftHandedMode
    ? [4, 5, 6]
    : [3, 2, 1];

  const allGeometries = [...LEFT_PEG_GEOMETRY, ...RIGHT_PEG_GEOMETRY];

  const handlePegTap = (target: StringTarget) => {
    const calibratedFreq = getCalibratedTargetFrequency(
      target,
      settings.a4Reference,
    );
    setRippleState((prev) => ({
      stringNumber: target.stringNumber,
      tick: (prev?.tick ?? 0) + 1,
    }));
    onSelectString(target, calibratedFreq);
  };

  const getStringVisualState = (stringNumber: GuitarStringNumber) => {
    const isActive = activeStringNumber === stringNumber;
    const isTuned = tunedStringNumbers.has(stringNumber);
    const hasLivePitchOnThis =
      isListening &&
      pitchResult !== null &&
      pitchResult.targetString?.stringNumber === stringNumber;

    const isCurrentlyInTune = hasLivePitchOnThis && pitchResult.isInTune;
    const isApproaching =
      hasLivePitchOnThis && !pitchResult.isInTune && pitchResult.isClose;

    return {
      isActive,
      isTuned,
      isCurrentlyInTune,
      isApproaching,
    };
  };

  const renderPegButton = (
    stringNumber: GuitarStringNumber,
    side: 'left' | 'right',
    rowIndex: 0 | 1 | 2,
  ) => {
    const target = stringMap.get(stringNumber);
    if (!target) return null;

    const { isActive, isTuned, isCurrentlyInTune, isApproaching } =
      getStringVisualState(stringNumber);

    const noteText = formatNoteName(target.note, settings.noteNotation);
    const fullLabel = formatNoteWithOctave(
      target.note,
      target.octave,
      settings.noteNotation,
    );

    let buttonStyleClass =
      'h-12 w-12 border-[1.5px] border-border bg-surface-elevated text-text-primary hover:border-text-muted/70';

    if (isActive && !isCurrentlyInTune) {
      buttonStyleClass = isApproaching
        ? 'h-[52px] w-[52px] border-2 border-warning-close bg-warning-close text-on-primary ring-4 ring-warning-close/20'
        : 'h-[52px] w-[52px] border-2 border-tertiary bg-tertiary text-on-tertiary ring-4 ring-tertiary/25';
    } else if (isTuned || isCurrentlyInTune) {
      buttonStyleClass =
        'h-[52px] w-[52px] border-2 border-primary bg-primary text-on-primary shadow-in-tune-glow';
    }

    const showRipple = rippleState?.stringNumber === stringNumber;

    return (
      <div
        key={stringNumber}
        style={{
          top: ROW_TOP_PERCENT[rowIndex],
          left: side === 'left' ? '11.67%' : '88.33%',
        }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <div className="relative flex items-center justify-center">
          {showRipple && (
            <span
              key={rippleState.tick}
              aria-hidden="true"
              className="animate-peg-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-text-primary/70"
            />
          )}

          <button
            type="button"
            onClick={() => handlePegTap(target)}
            aria-label={`Senar ${stringNumber}, nada target ${fullLabel}${isTuned ? ', sudah pas' : ''}`}
            aria-pressed={isActive && !isAutoMode}
            className={`text-peg-label relative flex items-center justify-center rounded-full transition-[background-color,border-color,color,transform,box-shadow] duration-150 active:scale-[0.94] ${buttonStyleClass}`}
          >
            <span className="leading-none">
              {noteText}
              {settings.proAccuracyMode && (
                <sup className="ml-0.5 text-[10px] font-semibold opacity-80">
                  {target.octave}
                </sup>
              )}
            </span>

            {isTuned && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-primary bg-canvas text-primary"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Headstock Gitar 6 Senar"
      className="relative flex flex-[58] items-end justify-center overflow-hidden px-4 pb-1"
    >
      {/* Subtle studio radial vignette behind the headstock */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 62% at 50% 68%, rgba(74, 50, 34, 0.16) 0%, rgba(16, 20, 24, 0) 74%)',
        }}
      />

      {/* Square coordinate-locked stage so SVG posts & HTML peg buttons align cleanly */}
      <div
        className="relative mx-auto shrink-0"
        style={{
          width: 'min(100%, 54dvh, 390px)',
          aspectRatio: '1 / 1',
        }}
      >
        <svg
          viewBox="0 0 360 360"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* Acoustic Rosewood Gradients */}
            <linearGradient id="rosewood-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6E4A32" />
              <stop offset="48%" stopColor="#4A3222" />
              <stop offset="100%" stopColor="#2A1B12" />
            </linearGradient>

            <linearGradient id="rosewood-bevel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#855C40" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#2A1B12" stopOpacity="0.3" />
            </linearGradient>

            <linearGradient id="neck-shade" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2A1B12" />
              <stop offset="50%" stopColor="#4A3222" />
              <stop offset="100%" stopColor="#2A1B12" />
            </linearGradient>

            <linearGradient id="nut-ivory" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F1ECE1" />
              <stop offset="100%" stopColor="#CFC6B4" />
            </linearGradient>

            <radialGradient id="chrome-post" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F4F7FA" />
              <stop offset="55%" stopColor="#9BA7B4" />
              <stop offset="100%" stopColor="#4B5563" />
            </radialGradient>

            <clipPath id="headstock-clip">
              <path d="M 114 48 Q 148 34 180 42 Q 212 34 246 48 L 236 254 Q 234 274 224 294 L 224 360 L 136 360 L 136 294 Q 126 274 124 254 Z" />
            </clipPath>

            <filter id="headstock-ambient-shadow" x="-20%" y="-10%" width="140%" height="130%">
              <feDropShadow
                dx="0"
                dy="12"
                stdDeviation="14"
                floodColor="#000000"
                floodOpacity="0.45"
              />
            </filter>
          </defs>

          <g
            transform={
              settings.leftHandedMode ? 'translate(360, 0) scale(-1, 1)' : undefined
            }
          >
            {/* Indicator Connector Lines (Peg Circle -> Tuning Machine Key -> Post) */}
            {allGeometries.map((peg) => {
              const isLeft = peg.postX < 180;
              const pegEdgeX = isLeft ? 70 : 290;
              const { isActive, isTuned, isCurrentlyInTune, isApproaching } =
                getStringVisualState(peg.stringNumber);

              const lineStroke = isCurrentlyInTune || isTuned
                ? '#22C55E'
                : isActive
                  ? isApproaching
                    ? '#F59E0B'
                    : '#DC2626'
                  : '#2E3A47';

              const lineWidth = isActive || isTuned ? 2 : 1.5;

              return (
                <g key={`connector-${peg.stringNumber}`}>
                  <line
                    x1={pegEdgeX}
                    y1={peg.postY}
                    x2={peg.postX}
                    y2={peg.postY}
                    stroke={lineStroke}
                    strokeWidth={lineWidth}
                    strokeLinecap="round"
                  />
                  {/* Metallic Tuning Key Stem & Knob on headstock side */}
                  <rect
                    x={isLeft ? 108 : 240}
                    y={peg.postY - 4}
                    width={12}
                    height={8}
                    rx={2}
                    fill="#9BA7B4"
                  />
                  <rect
                    x={isLeft ? 100 : 250}
                    y={peg.postY - 9}
                    width={10}
                    height={18}
                    rx={4}
                    fill="#D0D7DE"
                    stroke="#2E3A47"
                    strokeWidth={1}
                  />
                </g>
              );
            })}

            {/* Acoustic Rosewood Headstock Silhouette */}
            <g filter="url(#headstock-ambient-shadow)">
              <path
                d="M 114 48 Q 148 34 180 42 Q 212 34 246 48 L 236 254 Q 234 274 224 294 L 224 360 L 136 360 L 136 294 Q 126 274 124 254 Z"
                fill="url(#rosewood-body)"
                stroke="url(#rosewood-bevel)"
                strokeWidth="1.5"
              />

              {/* Subtle Rosewood Grain & Fretboard Shadow */}
              <g clipPath="url(#headstock-clip)">
                <rect x="136" y="302" width="88" height="58" fill="url(#neck-shade)" />
                <path
                  d="M 134 45 C 138 125, 132 205, 144 358"
                  stroke="#2A1B12"
                  strokeWidth="1.2"
                  strokeOpacity="0.45"
                  fill="none"
                />
                <path
                  d="M 158 40 C 162 135, 155 215, 160 358"
                  stroke="#6E4A32"
                  strokeWidth="1.4"
                  strokeOpacity="0.32"
                  fill="none"
                />
                <path
                  d="M 182 44 C 178 140, 185 225, 180 358"
                  stroke="#2A1B12"
                  strokeWidth="1.2"
                  strokeOpacity="0.4"
                  fill="none"
                />
                <path
                  d="M 205 40 C 201 130, 208 215, 202 358"
                  stroke="#6E4A32"
                  strokeWidth="1.4"
                  strokeOpacity="0.28"
                  fill="none"
                />
                <path
                  d="M 226 46 C 222 135, 226 210, 218 358"
                  stroke="#2A1B12"
                  strokeWidth="1.2"
                  strokeOpacity="0.45"
                  fill="none"
                />
                {/* Subtle studio inlay bar at headstock crown */}
                <rect
                  x="166"
                  y="60"
                  width="28"
                  height="4"
                  rx="2"
                  fill="#D0D7DE"
                  fillOpacity="0.45"
                />
              </g>
            </g>

            {/* Guitar Nut */}
            <rect
              x="135"
              y="296"
              width="90"
              height="9"
              rx="2.5"
              fill="url(#nut-ivory)"
              stroke="#2A1B12"
              strokeWidth="1"
            />

            {/* 6 Wound Steel Strings (Nut -> Tuning Posts) */}
            {allGeometries.map((peg) => {
              const { isActive, isCurrentlyInTune, isApproaching } =
                getStringVisualState(peg.stringNumber);
              const vibrate =
                isStringVibrating && activeStringNumber === peg.stringNumber;

              const stringColor = isCurrentlyInTune
                ? '#4ADE80'
                : isActive
                  ? isApproaching
                    ? '#FBBF24'
                    : '#F87171'
                  : '#D0D7DE';

              const stringOpacity = isActive ? 1 : 0.82;

              return (
                <g
                  key={`string-${peg.stringNumber}`}
                  className={vibrate ? 'animate-string-vibrate' : undefined}
                >
                  {/* String from fretboard bottom across nut */}
                  <line
                    x1={peg.nutX}
                    y1={360}
                    x2={peg.nutX}
                    y2={300}
                    stroke={stringColor}
                    strokeOpacity={stringOpacity}
                    strokeWidth={peg.strokeWidth}
                    strokeLinecap="round"
                  />
                  {/* String from nut slot angled to its tuning post */}
                  <line
                    x1={peg.nutX}
                    y1={300}
                    x2={peg.postX}
                    y2={peg.postY}
                    stroke={stringColor}
                    strokeOpacity={stringOpacity}
                    strokeWidth={peg.strokeWidth}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* 6 Metallic Tuning Posts */}
            {allGeometries.map((peg) => {
              const { isActive, isTuned, isCurrentlyInTune, isApproaching } =
                getStringVisualState(peg.stringNumber);

              const ringColor = isCurrentlyInTune || isTuned
                ? '#22C55E'
                : isActive
                  ? isApproaching
                    ? '#F59E0B'
                    : '#DC2626'
                  : '#2E3A47';

              return (
                <g key={`post-${peg.stringNumber}`}>
                  {/* Outer bushing */}
                  <circle
                    cx={peg.postX}
                    cy={peg.postY}
                    r={10.5}
                    fill="#181E25"
                    stroke={ringColor}
                    strokeWidth={isActive || isTuned ? 2 : 1.5}
                  />
                  {/* Chrome capstan */}
                  <circle
                    cx={peg.postX}
                    cy={peg.postY}
                    r={7}
                    fill="url(#chrome-post)"
                  />
                  {/* Center post pin */}
                  <circle cx={peg.postX} cy={peg.postY} r={2.2} fill="#181E25" />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Interactive HTML Circular Peg Buttons Overlay */}
        <div className="absolute inset-0">
          {leftOrder.map((strNum, idx) =>
            renderPegButton(strNum, 'left', idx as 0 | 1 | 2),
          )}
          {rightOrder.map((strNum, idx) =>
            renderPegButton(strNum, 'right', idx as 0 | 1 | 2),
          )}
        </div>
      </div>
    </section>
  );
}
