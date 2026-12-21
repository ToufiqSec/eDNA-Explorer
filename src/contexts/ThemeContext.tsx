import React, { createContext, useContext, useEffect, useState } from 'react';

export type ColorMode = 'dark' | 'light';
export type ThemePresetId = 'ocean' | 'emerald' | 'indigo' | 'cyan';

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  primary: string;
  secondary: string;
  soft: string;
  swatch: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'ocean',
    label: 'Ocean & Cyan',
    primary: '#0877C9',
    secondary: '#21D4FD',
    soft: '#E0F4FF',
    swatch: '#0877C9',
  },
  {
    id: 'emerald',
    label: 'Emerald & Teal',
    primary: '#115E3B',
    secondary: '#26C6A6',
    soft: '#ECFDF5',
    swatch: '#115E3B',
  },
  {
    id: 'indigo',
    label: 'Deep Indigo',
    primary: '#4338CA',
    secondary: '#26C6A6',
    soft: '#EEF2FF',
    swatch: '#4338CA',
  },
  {
    id: 'cyan',
    label: 'Bio Teal',
    primary: '#0F766E',
    secondary: '#21D4FD',
    soft: '#F0FDFA',
    swatch: '#0F766E',
  },
];

interface ThemeContextValue {
  mode: ColorMode;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
  isDark: boolean;
  preset: ThemePreset;
  setPresetId: (id: ThemePresetId) => void;
  compactMode: boolean;
  setCompactMode: (compact: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ColorMode>(() => {
    try {
      const saved = localStorage.getItem('edna_color_mode') as ColorMode | null;
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'dark'; // Default: Premium Midnight Navy dark theme
  });

  const [presetId, setPresetIdState] = useState<ThemePresetId>(() => {
    try {
      const saved = localStorage.getItem('edna_theme_preset') as ThemePresetId | null;
      if (saved && THEME_PRESETS.some((p) => p.id === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return 'ocean';
  });

  const [compactMode, setCompactModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('edna_compact_mode') === 'true';
    } catch {
      return false;
    }
  });

  const preset = THEME_PRESETS.find((p) => p.id === presetId) || THEME_PRESETS[0];

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    root.style.setProperty('--theme-primary', preset.primary);
    root.style.setProperty('--theme-secondary', preset.secondary);
    try {
      localStorage.setItem('edna_color_mode', mode);
      localStorage.setItem('edna_theme_preset', preset.id);
    } catch {
      // Ignore storage errors
    }
  }, [mode, preset]);

  const setMode = (next: ColorMode) => setModeState(next);
  const toggleMode = () => setModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setPresetId = (id: ThemePresetId) => setPresetIdState(id);
  const setCompactMode = (compact: boolean) => {
    setCompactModeState(compact);
    try {
      localStorage.setItem('edna_compact_mode', String(compact));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        setMode,
        toggleMode,
        isDark: mode === 'dark',
        preset,
        setPresetId,
        compactMode,
        setCompactMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
