import { useCallback, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { ThemeContext } from './ThemeContext';
import type { ThemeContextValue } from './ThemeContext';
import {
  DEFAULT_THEME_SELECTION,
  getPalettesForStyle,
  getStyleDefinition,
  getThemeTokens,
  normalizeSelection,
  readStoredSelection,
  resolveMode,
  THEME_STORAGE_KEY,
} from './themes';
import type { ThemeSelection, ThemeTokens } from './themes';

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function applyRootTheme(tokens: ThemeTokens): void {
  const root = document.documentElement;
  const style = getStyleDefinition(tokens.style);

  root.dataset.style = tokens.style;
  root.dataset.palette = tokens.palette;
  root.dataset.mode = tokens.mode;
  root.style.colorScheme = tokens.mode;

  root.style.setProperty('--font-body', style.fontBody);
  root.style.setProperty('--font-display', style.fontDisplay);
  root.style.setProperty('--font-mono', style.fontMono);
  root.style.setProperty('--radius-base', style.radiusBase);
  root.style.setProperty('--surface-blur', style.surfaceBlur);
  root.style.setProperty('--panel-shadow', style.panelShadow);

  for (const group of ['ui', 'chart', 'engine'] as const) {
    for (const [name, value] of Object.entries(tokens[group])) {
      root.style.setProperty(`--${group}-${kebab(name)}`, value);
    }
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tokens.ui.bg);
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const subscribeToSystemMode = (listener: () => void) => {
  darkQuery.addEventListener('change', listener);
  return () => darkQuery.removeEventListener('change', listener);
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState(readStoredSelection);
  const systemPrefersDark = useSyncExternalStore(subscribeToSystemMode, () => darkQuery.matches);
  const resolvedMode = resolveMode(selection.mode, systemPrefersDark);

  const tokens = useMemo(
    () => getThemeTokens(selection.style, selection.palette, resolvedMode),
    [selection.style, selection.palette, resolvedMode],
  );

  useLayoutEffect(() => applyRootTheme(tokens), [tokens]);

  const update = useCallback(
    (change: Partial<ThemeSelection>) => {
      const next = normalizeSelection({ ...selection, ...change });
      setSelection(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Private mode or full storage: the choice lasts for this visit only.
      }
    },
    [selection],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      selection,
      resolvedMode,
      tokens,
      availablePalettes: getPalettesForStyle(selection.style),
      setStyle: (style) => update({ style }),
      setPalette: (palette) => update({ palette }),
      setMode: (mode) => update({ mode }),
      resetTheme: () => update(DEFAULT_THEME_SELECTION),
    }),
    [selection, resolvedMode, tokens, update],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
