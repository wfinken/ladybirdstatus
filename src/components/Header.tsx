import { useState } from 'react';
import { Github, Moon, Palette, RefreshCcw, Sun } from 'lucide-react';
import { useTheme } from '../theme/useTheme';
import ThemeDialog from './ThemeDialog';

interface HeaderProps {
  loading: boolean;
  onRefresh: () => void;
}

export default function Header({ loading, onRefresh }: HeaderProps) {
  const [themeOpen, setThemeOpen] = useState(false);
  const { resolvedMode, setMode } = useTheme();
  const otherMode = resolvedMode === 'dark' ? 'light' : 'dark';

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-4 sm:px-6">
      <h1 className="mr-auto flex items-center gap-2.5 text-lg font-bold">
        <img src="./ladybird_favicon.png" alt="" className="h-7 w-7" />
        Ladybird Status
      </h1>
      <button type="button" className="ui-icon-btn" onClick={onRefresh} disabled={loading} aria-label="Refresh results" title="Refresh results">
        <RefreshCcw className={`h-4 w-4 ${loading ? 'motion-safe:animate-spin' : ''}`} />
      </button>
      <button
        type="button"
        className="ui-icon-btn"
        onClick={() => setMode(otherMode)}
        aria-label={`Switch to ${otherMode} mode`}
        title={`Switch to ${otherMode} mode`}
      >
        {resolvedMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
      <button type="button" className="ui-icon-btn" onClick={() => setThemeOpen(true)} aria-label="Change theme" title="Change theme">
        <Palette className="h-4 w-4" />
      </button>
      <a
        className="ui-icon-btn"
        href="https://github.com/wfinken/ladybirdstatus"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Source code on GitHub"
        title="Source code on GitHub"
      >
        <Github className="h-4 w-4" />
      </a>
      <ThemeDialog open={themeOpen} onClose={() => setThemeOpen(false)} />
    </header>
  );
}
