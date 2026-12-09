import { ChevronDown, Settings } from 'lucide-react';
import type { TuningPreset } from '../types/tuner';

export interface TopControlBarProps {
  activePreset: TuningPreset;
  isAutoMode: boolean;
  onOpenTuningSheet: () => void;
  onToggleAutoMode: () => void;
  onOpenSettings: () => void;
}

export function TopControlBar({
  activePreset,
  isAutoMode,
  onOpenTuningSheet,
  onToggleAutoMode,
  onOpenSettings,
}: TopControlBarProps) {
  const subtitle = activePreset.isChromatic ? 'Kromatik' : 'Akustik 6-Senar';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4">
      <div className="flex min-w-0 flex-col items-start">
        <button
          type="button"
          onClick={onOpenTuningSheet}
          aria-label={`Pilih tuning, saat ini ${activePreset.name}`}
          className="flex h-[44px] max-w-[216px] items-center gap-2 rounded-full border border-border bg-surface-elevated px-4 text-heading-sm text-text-primary transition-colors duration-150 hover:border-text-muted/60 active:scale-[0.98]"
        >
          <span className="truncate">{activePreset.name}</span>
          <ChevronDown
            className="h-[18px] w-[18px] shrink-0 text-text-secondary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
        <span className="mt-1 pl-2 text-[11px] font-medium leading-none text-text-secondary">
          {subtitle}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onToggleAutoMode}
          disabled={activePreset.isChromatic}
          aria-pressed={isAutoMode}
          aria-label={isAutoMode ? 'Mode Auto aktif' : 'Mode Manual aktif'}
          className={`flex h-8 items-center justify-center rounded-full px-3 text-[11px] font-bold tracking-[0.06em] uppercase transition-[background-color,color,border-color] duration-150 active:scale-[0.97] ${
            isAutoMode
              ? 'bg-primary text-on-primary'
              : 'border border-border bg-surface-elevated text-text-secondary hover:text-text-primary'
          } ${activePreset.isChromatic ? 'cursor-default opacity-90' : ''}`}
        >
          AUTO
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Buka pengaturan"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-elevated text-text-secondary transition-colors duration-150 hover:text-text-primary active:scale-[0.96]"
        >
          <Settings className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
