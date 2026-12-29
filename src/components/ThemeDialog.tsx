import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { STYLE_DEFINITIONS } from '../theme/themes';
import type { ColorMode, PaletteId, VisualStyle } from '../theme/themes';
import { useTheme } from '../theme/useTheme';

const MODES: { id: ColorMode; label: string }[] = [
  { id: 'system', label: 'Match system' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export default function ThemeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { selection, availablePalettes, setStyle, setPalette, setMode, resetTheme } = useTheme();

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="theme-title"
      className="ui-dialog m-auto w-[min(26rem,calc(100vw-2rem))] p-0"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <h2 id="theme-title" className="text-lg font-bold">
            Theme
          </h2>
          <button type="button" className="ui-icon-btn" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <Field label="Style" hint={STYLE_DEFINITIONS.find((style) => style.id === selection.style)?.description}>
          <select className="ui-control w-full px-3 py-2" value={selection.style} onChange={(event) => setStyle(event.target.value as VisualStyle)}>
            {STYLE_DEFINITIONS.map((style) => (
              <option key={style.id} value={style.id}>
                {style.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Palette" hint={availablePalettes.find((palette) => palette.id === selection.palette)?.description}>
          <select className="ui-control w-full px-3 py-2" value={selection.palette} onChange={(event) => setPalette(event.target.value as PaletteId)}>
            {availablePalettes.map((palette) => (
              <option key={palette.id} value={palette.id}>
                {palette.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Color mode">
          <select className="ui-control w-full px-3 py-2" value={selection.mode} onChange={(event) => setMode(event.target.value as ColorMode)}>
            {MODES.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.label}
              </option>
            ))}
          </select>
        </Field>

        <button type="button" className="ui-control px-3 py-2 text-sm font-semibold" onClick={resetTheme}>
          Reset to default
        </button>
      </div>
    </dialog>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block ui-text-muted">{hint}</span>}
    </label>
  );
}
