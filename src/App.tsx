import { BUILT_IN_PRESETS } from './constants/presets';
import { DEFAULT_TUNER_SETTINGS } from './types/tuner';

export function App() {
  const defaultPreset = BUILT_IN_PRESETS[0];

  return (
    <main className="flex h-dvh w-full flex-col items-center justify-center bg-canvas px-4 text-text-primary">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-headstock">
        <span className="text-label-caps inline-block rounded-full bg-primary px-3 py-1.5 text-on-primary">
          Tahap 1 Ready
        </span>
        <h1 className="text-heading-md mt-4 text-text-primary">
          TuneBox — Offline Guitar Tuner
        </h1>
        <p className="text-body-md mt-2 text-text-secondary">
          Kerangka project, token desain, preset tuning ({BUILT_IN_PRESETS.length} preset),
          dan utilitas matematika nada telah siap.
        </p>
        <div className="mt-4 flex items-center justify-between rounded-md border border-border bg-surface-elevated px-4 py-3">
          <span className="text-body-md text-text-primary">{defaultPreset.name}</span>
          <span className="text-mono-metric text-text-secondary">
            A4 = {DEFAULT_TUNER_SETTINGS.referenceA4} Hz
          </span>
        </div>
      </div>
    </main>
  );
}

export default App;
