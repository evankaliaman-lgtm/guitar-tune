import { Minus, Plus, RotateCcw, Sliders } from 'lucide-react';
import type { NoteNotation, TunerSettings } from '../types/tuner';
import { DEFAULT_A4_HZ, MAX_A4_HZ, MIN_A4_HZ } from '../utils/musicMath';
import { BottomSheet } from './BottomSheet';

export interface SettingsSheetProps {
  isOpen: boolean;
  settings: TunerSettings;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<TunerSettings>) => void;
  onResetA4: () => void;
}

interface SwitchRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SwitchRow({
  id,
  label,
  description,
  checked,
  onChange,
}: SwitchRowProps) {
  return (
    <div className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-elevated px-4 py-3">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <div className="text-body-md font-semibold text-text-primary">
          {label}
        </div>
        <div className="mt-0.5 text-[12px] leading-snug text-text-secondary">
          {description}
        </div>
      </label>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 ${
          checked
            ? 'border-primary bg-primary'
            : 'border-border bg-surface'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full transition-transform duration-150 ${
            checked
              ? 'translate-x-[22px] bg-on-primary'
              : 'translate-x-[3px] bg-text-secondary'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsSheet({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
  onResetA4,
}: SettingsSheetProps) {
  const isDefaultA4 = settings.a4Reference === DEFAULT_A4_HZ;
  const is432Hz = settings.a4Reference === 432;

  const setNotation = (noteNotation: NoteNotation) => {
    onUpdateSettings({ noteNotation });
  };

  return (
    <BottomSheet isOpen={isOpen} title="Pengaturan Tuner" onClose={onClose}>
      <div className="flex w-full flex-col gap-3 pb-1">
        {/* Toggle Switches */}
        <SwitchRow
          id="setting-chime"
          label='Suara "In-Tune" Chime'
          description="Bunyi ping lembut saat senar terkunci pas"
          checked={settings.inTuneChimeEnabled}
          onChange={(val) => onUpdateSettings({ inTuneChimeEnabled: val })}
        />

        <SwitchRow
          id="setting-haptics"
          label="Getaran Haptik"
          description="Getar singkat saat nada terkunci stabil"
          checked={settings.hapticEnabled}
          onChange={(val) => onUpdateSettings({ hapticEnabled: val })}
        />

        <SwitchRow
          id="setting-pro-accuracy"
          label="Pro Accuracy (±1 Cent & Hz)"
          description="Target presisi ±1 cent, desimal, dan oktaf di peg"
          checked={settings.proAccuracyMode}
          onChange={(val) => onUpdateSettings({ proAccuracyMode: val })}
        />

        <SwitchRow
          id="setting-left-handed"
          label="Mode Kidal (Left-Handed)"
          description="Membalik susunan senar dan headstock secara horizontal"
          checked={settings.leftHandedMode}
          onChange={(val) => onUpdateSettings({ leftHandedMode: val })}
        />

        {/* Segmented Control: Note Notation */}
        <div className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-elevated px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-body-md font-semibold text-text-primary">
              Notasi Nada
            </div>
            <div className="mt-0.5 text-[12px] text-text-secondary">
              Format huruf pada peg dan meter
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Notasi Nada"
            className="flex shrink-0 rounded-full border border-border bg-surface p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={settings.noteNotation === 'standard'}
              onClick={() => setNotation('standard')}
              className={`h-8 rounded-full px-3 text-[12px] font-semibold transition-colors duration-150 ${
                settings.noteNotation === 'standard'
                  ? 'bg-primary text-on-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              A B C
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={settings.noteNotation === 'solfege'}
              onClick={() => setNotation('solfege')}
              className={`h-8 rounded-full px-3 text-[12px] font-semibold transition-colors duration-150 ${
                settings.noteNotation === 'solfege'
                  ? 'bg-primary text-on-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Do Re Mi
            </button>
          </div>
        </div>

        {/* Pitch Calibration (A4) */}
        <div className="w-full rounded-[12px] border border-border bg-surface-elevated px-4 py-3.5">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-body-md font-semibold text-text-primary">
                Kalibrasi Pitch (A4)
              </div>
              <div className="mt-0.5 text-[12px] text-text-secondary">
                Rentang {MIN_A4_HZ} Hz – {MAX_A4_HZ} Hz
              </div>
            </div>

            <div className="text-mono-metric shrink-0 text-[20px] font-bold text-text-primary">
              {settings.a4Reference} Hz
            </div>
          </div>

          <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={settings.a4Reference <= MIN_A4_HZ}
                onClick={() =>
                  onUpdateSettings({ a4Reference: settings.a4Reference - 1 })
                }
                aria-label="Turunkan referensi A4 sebesar 1 Hz"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.95] disabled:opacity-35"
              >
                <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={settings.a4Reference >= MAX_A4_HZ}
                onClick={() =>
                  onUpdateSettings({ a4Reference: settings.a4Reference + 1 })
                }
                aria-label="Naikkan referensi A4 sebesar 1 Hz"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.95] disabled:opacity-35"
              >
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ a4Reference: 432 })}
                className={`text-mono-metric h-10 rounded-full px-3.5 text-[12px] transition-colors duration-150 ${
                  is432Hz
                    ? 'bg-primary text-on-primary'
                    : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                }`}
              >
                432 Hz
              </button>

              <button
                type="button"
                disabled={isDefaultA4}
                onClick={onResetA4}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-[12px] font-semibold text-text-secondary transition-colors duration-150 hover:text-text-primary disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Microphone Sensitivity / Noise Gate Slider */}
        <div className="w-full rounded-[12px] border border-border bg-surface-elevated px-4 py-3.5">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Sliders
                className="h-4 w-4 shrink-0 text-text-secondary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="truncate text-body-md font-semibold text-text-primary">
                Sensitivitas Mikrofon
              </span>
            </div>

            <span className="text-mono-metric shrink-0 rounded-md border border-border bg-surface px-2 py-1 text-[12px] text-text-secondary">
              RMS {settings.noiseGateThreshold.toFixed(3)}
            </span>
          </div>

          <div className="mt-3 w-full">
            <input
              type="range"
              min={0.003}
              max={0.045}
              step={0.001}
              value={settings.noiseGateThreshold}
              onChange={(e) =>
                onUpdateSettings({
                  noiseGateThreshold: Number(e.target.value),
                })
              }
              aria-label="Sensitivitas Mikrofon / Noise Gate"
              className="block h-2 w-full cursor-pointer appearance-none rounded-full bg-surface accent-primary"
            />
          </div>

          <div className="mt-2 flex w-full items-center justify-between gap-2 text-[11px] font-medium text-text-secondary">
            <span>Ruang Sepi</span>
            <span>Ruang Ramai</span>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
