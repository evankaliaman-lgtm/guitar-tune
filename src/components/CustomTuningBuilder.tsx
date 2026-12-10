import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, Volume2 } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../constants/presets';
import type {
  GuitarStringNumber,
  StringTarget,
  TunerSettings,
  TuningPreset,
} from '../types/tuner';
import { playReferenceTone } from '../utils/audioFeedback';
import {
  DEFAULT_A4_HZ,
  formatNoteWithOctave,
  getCalibratedTargetFrequency,
  MAX_GUITAR_MIDI,
  MIN_GUITAR_MIDI,
  shiftStringTargetSemitone,
} from '../utils/musicMath';
import { BottomSheet } from './BottomSheet';

export interface CustomTuningBuilderProps {
  isOpen: boolean;
  editingPreset: TuningPreset | null;
  baseStrings: StringTarget[];
  defaultName: string;
  settings: TunerSettings;
  onBack: () => void;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    strings: StringTarget[];
  }) => void;
}

export function CustomTuningBuilder({
  isOpen,
  editingPreset,
  baseStrings,
  defaultName,
  settings,
  onBack,
  onClose,
  onSave,
}: CustomTuningBuilderProps) {
  const [name, setName] = useState<string>(defaultName);
  const [strings, setStrings] = useState<StringTarget[]>(() =>
    (baseStrings.length === 6 ? baseStrings : BUILT_IN_PRESETS[0].strings).map(
      (s) => ({ ...s }),
    ),
  );
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNameError(null);
    if (editingPreset) {
      setName(editingPreset.name);
      setStrings(editingPreset.strings.map((s) => ({ ...s })));
    } else {
      setName(defaultName);
      const source =
        baseStrings.length === 6 ? baseStrings : BUILT_IN_PRESETS[0].strings;
      setStrings(source.map((s) => ({ ...s })));
    }
  }, [baseStrings, defaultName, editingPreset, isOpen]);

  const handleShiftString = (
    stringNumber: GuitarStringNumber,
    delta: number,
  ) => {
    const target = strings.find((item) => item.stringNumber === stringNumber);
    if (!target) return;

    const shifted = shiftStringTargetSemitone(target, delta, DEFAULT_A4_HZ);
    const previewFreq = getCalibratedTargetFrequency(
      shifted,
      settings.a4Reference,
    );

    setStrings((prev) =>
      prev.map((item) =>
        item.stringNumber === stringNumber ? shifted : item,
      ),
    );
    void playReferenceTone(previewFreq, 0.85);
  };

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Nama tuning tidak boleh kosong');
      return;
    }

    onSave({
      id: editingPreset?.id,
      name: trimmed,
      strings,
    });
  };

  const leftAction = (
    <button
      type="button"
      onClick={onBack}
      aria-label="Kembali ke daftar tuning"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary transition-colors duration-150 hover:text-text-primary active:scale-[0.96]"
    >
      <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );

  const footer = (
    <div className="flex w-full items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        className="h-12 shrink-0 rounded-full border border-border bg-surface-elevated px-5 text-body-md font-semibold text-text-secondary transition-colors duration-150 hover:text-text-primary active:scale-[0.98]"
      >
        Kembali
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        className="h-12 min-w-0 flex-1 rounded-full bg-primary px-5 text-body-md font-semibold text-on-primary transition-opacity duration-150 hover:opacity-95 active:scale-[0.98]"
      >
        Simpan &amp; Pakai
      </button>
    </div>
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      title={editingPreset ? 'Edit Custom Tuning' : 'Buat Custom Tuning'}
      onClose={onClose}
      leftAction={leftAction}
      footer={footer}
    >
      <div className="flex w-full flex-col gap-4">
        {/* Preset Name Field */}
        <div className="w-full">
          <label
            htmlFor="custom-tuning-name"
            className="mb-1.5 block text-[12px] font-semibold text-text-secondary"
          >
            Nama Tuning
          </label>
          <input
            id="custom-tuning-name"
            type="text"
            maxLength={32}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="Contoh: Open F# atau Drop B"
            className={`box-border h-11 w-full rounded-[12px] border bg-surface-elevated px-3.5 text-body-md text-text-primary placeholder:text-text-muted focus:outline-none ${
              nameError
                ? 'border-tertiary focus:border-tertiary'
                : 'border-border focus:border-primary'
            }`}
          />
          {nameError && (
            <p className="mt-1.5 text-[12px] font-medium text-out-of-tune-soft">
              {nameError}
            </p>
          )}
        </div>

        {/* 6 Strings (6 -> 1) Semitone Editor */}
        <div className="w-full">
          <div className="mb-2 flex w-full items-center justify-between gap-2 text-[12px] font-medium text-text-secondary">
            <span>Atur nada per senar (6 → 1)</span>
            <span className="text-mono-metric shrink-0 text-text-muted">B1 – G4</span>
          </div>

          <div className="flex w-full flex-col gap-2">
            {strings.map((target) => {
              const calibratedHz = getCalibratedTargetFrequency(
                target,
                settings.a4Reference,
              );
              const noteLabel = formatNoteWithOctave(
                target.note,
                target.octave,
                settings.noteNotation,
              );
              const atMin = target.midi <= MIN_GUITAR_MIDI;
              const atMax = target.midi >= MAX_GUITAR_MIDI;

              return (
                <div
                  key={target.stringNumber}
                  className="flex min-h-[56px] w-full items-center justify-between gap-2 rounded-[12px] border border-border bg-surface-elevated px-3 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-[13px] font-bold text-text-secondary">
                      {target.stringNumber}
                    </span>

                    <div className="min-w-0">
                      <div className="text-[16px] font-bold leading-tight text-text-primary">
                        {noteLabel}
                      </div>
                      <div className="text-mono-metric mt-0.5 text-[12px] text-text-secondary">
                        {calibratedHz.toFixed(2)} Hz
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void playReferenceTone(calibratedHz)}
                      aria-label={`Putar nada referensi senar ${target.stringNumber} (${noteLabel})`}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 hover:bg-surface hover:text-text-primary active:scale-[0.95]"
                    >
                      <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={atMin}
                      onClick={() => handleShiftString(target.stringNumber, -1)}
                      aria-label={`Turunkan senar ${target.stringNumber} satu semitone`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.95] disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={atMax}
                      onClick={() => handleShiftString(target.stringNumber, 1)}
                      aria-label={`Naikkan senar ${target.stringNumber} satu semitone`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.95] disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
