import { createContext } from 'react';
import type { ColorMode, PaletteId, ResolvedMode, ThemePaletteDefinition, ThemeSelection, ThemeTokens, VisualStyle } from './themes';

export interface ThemeContextValue {
  selection: ThemeSelection;
  resolvedMode: ResolvedMode;
  tokens: ThemeTokens;
  availablePalettes: ThemePaletteDefinition[];
  setStyle: (style: VisualStyle) => void;
  setPalette: (palette: PaletteId) => void;
  setMode: (mode: ColorMode) => void;
  resetTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
