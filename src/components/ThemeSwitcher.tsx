import React, { useEffect, useRef, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { THEME_PRESETS, useTheme } from '../contexts/ThemeContext';

export function ThemeSwitcher({ showDensity = false }: { showDensity?: boolean }) {
  const { isDark, toggleMode, preset, setPresetId, compactMode, setCompactMode } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="flex items-center gap-1.5 relative">
      <button
        type="button"
        onClick={toggleMode}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className={`p-2 rounded-lg border transition-colors cursor-pointer ${
          isDark
            ? 'bg-[#0A1F3D] border-slate-700/80 text-[#21D4FD] hover:bg-[#102B52]'
            : 'bg-white border-slate-200 text-[#061426] hover:bg-slate-50'
        }`}
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Customize color theme"
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#0A1F3D] border-slate-700/80 text-[#F5F8FC] hover:bg-[#102B52]'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: preset.swatch }}
          />
          <Palette className="w-3.5 h-3.5 opacity-75" />
          <span className="hidden sm:inline">Theme</span>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className={`absolute right-0 top-full mt-2 w-56 rounded-xl shadow-xl p-3 z-50 space-y-3 border ${
                isDark
                  ? 'bg-[#0A1F3D] border-slate-700 text-[#F5F8FC]'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                Accent Palette
              </div>
              <div className="space-y-1">
                {THEME_PRESETS.map((item) => {
                  const active = item.id === preset.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPresetId(item.id);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                        active
                          ? isDark
                            ? 'bg-white/10 font-semibold text-white'
                            : 'bg-slate-100 font-semibold text-slate-900'
                          : isDark
                            ? 'text-slate-300 hover:bg-white/5'
                            : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{
                            background: `linear-gradient(135deg, ${item.primary}, ${item.secondary})`,
                          }}
                        />
                        <span>{item.label}</span>
                      </span>
                      {active && (
                        <span className="text-[10px] text-[#26C6A6] font-mono">Active</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {showDensity && (
                <div className="pt-2 border-t border-slate-500/20">
                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Compact Spacing</span>
                    <input
                      type="checkbox"
                      checked={compactMode}
                      onChange={(e) => setCompactMode(e.target.checked)}
                      className="rounded border-slate-400 text-[#0877C9]"
                    />
                  </label>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
