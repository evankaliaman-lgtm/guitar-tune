import { useEffect, useMemo, useState } from 'react';
import { Check, Music, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../constants/presets';
import type { TunerSettings, TuningCategory, TuningPreset } from '../types/tuner';
import { formatNoteName } from '../utils/musicMath';
import { BottomSheet } from './BottomSheet';

type FilterChipValue = 'all' | Exclude<TuningCategory, 'chromatic'>;

const FILTER_CHIPS: ReadonlyArray<{ value: FilterChipValue; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'standard', label: 'Standard' },
  { value: 'drop', label: 'Drop' },
  { value: 'down-tune', label: 'Down-Tune' },
  { value: 'open', label: 'Open' },
  { value: 'custom', label: 'Custom' },
];

export interface TuningPresetSheetProps {
  isOpen: boolean;
  activePresetId: string;
  customTunings: TuningPreset[];
  settings: TunerSettings;
  onClose: () => void;
  onSelectPreset: (presetId: string) => void;
  onOpenCreateCustom: () => void;
  onOpenEditCustom: (preset: TuningPreset) => void;
  onDeleteCustom: (presetId: string) => void;
}

export function TuningPresetSheet({
  isOpen,
  activePresetId,
  customTunings,
  settings,
  onClose,
  onSelectPreset,
  onOpenCreateCustom,
  onOpenEditCustom,
  onDeleteCustom,
}: TuningPresetSheetProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterChipValue>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteId(null);
      setSearchQuery('');
    }
  }, [isOpen]);

  const chromaticPreset = useMemo(
    () => BUILT_IN_PRESETS.find((p) => p.isChromatic) ?? null,
    [],
  );

  const sixStringPresets = useMemo(
    () => [
      ...BUILT_IN_PRESETS.filter((p) => !p.isChromatic),
      ...customTunings,
    ],
    [customTunings],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const showChromaticShortcut = useMemo(() => {
    if (!chromaticPreset) return false;
    if (activeFilter !== 'all') return false;
    if (!normalizedQuery) return true;
    return (
      chromaticPreset.name.toLowerCase().includes(normalizedQuery) ||
      'kromatik'.includes(normalizedQuery)
    );
  }, [activeFilter, chromaticPreset, normalizedQuery]);

  const filteredPresets = useMemo(() => {
    return sixStringPresets.filter((preset) => {
      if (activeFilter !== 'all' && preset.category !== activeFilter) {
        return false;
      }
      if (!normalizedQuery) return true;

      const noteLine = preset.strings
        .map((s) => formatNoteName(s.note, settings.noteNotation))
        .join(' ')
        .toLowerCase();

      return (
        preset.name.toLowerCase().includes(normalizedQuery) ||
        noteLine.includes(normalizedQuery)
      );
    });
  }, [activeFilter, normalizedQuery, settings.noteNotation, sixStringPresets]);

  const handleSelect = (presetId: string) => {
    onSelectPreset(presetId);
    onClose();
  };

  const headerExtra = (
    <div className="flex w-full flex-col gap-3">
      {/* Compact Search Bar */}
      <div className="relative flex w-full items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-4 w-4 text-text-muted"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari tuning"
          aria-label="Cari preset tuning"
          className="box-border h-10 w-full rounded-[12px] border border-border bg-surface-elevated pr-10 pl-10 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
        />
        {searchQuery.length > 0 && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian"
            className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors duration-150 hover:text-text-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Horizontal Filter Chips */}
      <div
        role="tablist"
        aria-label="Filter kategori tuning"
        className="flex w-full min-w-0 gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {FILTER_CHIPS.map((chip) => {
          const isActive = activeFilter === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveFilter(chip.value);
                setConfirmDeleteId(null);
              }}
              className={`h-8 shrink-0 rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-primary text-on-primary'
                  : 'border border-border bg-surface-elevated text-text-secondary hover:text-text-primary'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const footer = (
    <button
      type="button"
      onClick={onOpenCreateCustom}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-body-md font-semibold text-on-primary transition-opacity duration-150 hover:opacity-95 active:scale-[0.98]"
    >
      <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
      <span>Buat Custom Tuning</span>
    </button>
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      title="Pilih Tuning"
      onClose={onClose}
      headerExtra={headerExtra}
      footer={footer}
    >
      <div className="flex w-full flex-col gap-2">
        {/* Top Shortcut Card: Chromatic Mode */}
        {showChromaticShortcut && chromaticPreset && (
          <button
            type="button"
            onClick={() => handleSelect(chromaticPreset.id)}
            className={`flex w-full items-center justify-between gap-3 rounded-[12px] px-4 py-[14px] text-left transition-colors duration-150 active:scale-[0.99] ${
              activePresetId === chromaticPreset.id
                ? 'bg-primary text-on-primary'
                : 'border border-border bg-surface-elevated text-text-primary hover:border-text-muted/60'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  activePresetId === chromaticPreset.id
                    ? 'bg-on-primary/12 text-on-primary'
                    : 'border border-border bg-surface text-text-secondary'
                }`}
              >
                <Music className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-body-md font-semibold leading-tight">
                  {chromaticPreset.name}
                </div>
                <div
                  className={`mt-1 truncate text-[12px] leading-none ${
                    activePresetId === chromaticPreset.id
                      ? 'text-on-primary/80'
                      : 'text-text-secondary'
                  }`}
                >
                  Semua 12 nada kromatik (C1 – B5)
                </div>
              </div>
            </div>

            {activePresetId === chromaticPreset.id && (
              <Check
                className="h-5 w-5 shrink-0 text-on-primary"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            )}
          </button>
        )}

        {/* 6-String Preset Rows */}
        {filteredPresets.map((preset) => {
          const isSelected = preset.id === activePresetId;
          const isConfirmingDelete = confirmDeleteId === preset.id;
          const noteSequence = preset.strings
            .map((s) => formatNoteName(s.note, settings.noteNotation))
            .join(' · ');

          return (
            <div
              key={preset.id}
              className={`flex w-full items-center justify-between gap-2 rounded-[12px] px-4 py-[14px] transition-colors duration-150 ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'border border-border bg-surface-elevated text-text-primary'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelect(preset.id)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <div className="truncate text-body-md font-semibold leading-tight">
                    {preset.name}
                  </div>
                  <div
                    className={`mt-1 truncate text-[12px] leading-tight font-medium ${
                      isSelected ? 'text-on-primary/85' : 'text-text-secondary'
                    }`}
                  >
                    {noteSequence}
                  </div>
                </div>

                {isSelected && !preset.isCustom && (
                  <Check
                    className="h-5 w-5 shrink-0 text-on-primary"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                )}
              </button>

              {/* Custom Preset Actions (Edit / Safe Inline Delete) */}
              {preset.isCustom && (
                <div className="flex shrink-0 items-center gap-1">
                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={`h-9 rounded-full px-3 text-[12px] font-semibold transition-colors duration-150 ${
                          isSelected
                            ? 'bg-on-primary/15 text-on-primary'
                            : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCustom(preset.id);
                          setConfirmDeleteId(null);
                        }}
                        className="h-9 rounded-full bg-tertiary px-3 text-[12px] font-semibold text-on-tertiary transition-opacity duration-150 hover:opacity-95"
                      >
                        Hapus
                      </button>
                    </div>
                  ) : (
                    <>
                      {isSelected && (
                        <Check
                          className="mr-1 h-5 w-5 shrink-0 text-on-primary"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenEditCustom(preset)}
                        aria-label={`Edit ${preset.name}`}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                          isSelected
                            ? 'text-on-primary hover:bg-on-primary/12'
                            : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                        }`}
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(preset.id)}
                        aria-label={`Hapus ${preset.name}`}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                          isSelected
                            ? 'text-on-primary hover:bg-on-primary/12'
                            : 'text-text-secondary hover:bg-surface hover:text-out-of-tune-soft'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filteredPresets.length === 0 && !showChromaticShortcut && (
          <div className="w-full rounded-[12px] border border-border bg-surface-elevated px-4 py-8 text-center">
            <p className="text-body-md text-text-secondary">
              {activeFilter === 'custom' && !normalizedQuery
                ? 'Belum ada custom tuning tersimpan'
                : 'Tidak ada tuning yang cocok'}
            </p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
