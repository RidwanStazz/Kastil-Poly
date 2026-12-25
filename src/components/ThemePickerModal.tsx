import React from 'react';
import { Check, Palette, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BOARD_THEME_ORDER, BOARD_THEMES, useTheme } from '../context/ThemeContext';
import type { ThemeId } from '../data/boardThemes';

interface ThemePickerModalProps {
  onClose: () => void;
  onSelectTheme?: (id: ThemeId) => void;
}

export function ThemePickerModal({ onClose, onSelectTheme }: ThemePickerModalProps) {
  const { language, t } = useLanguage();
  const { themeId, setThemeId } = useTheme();

  const handleChoose = (id: ThemeId) => {
    setThemeId(id);
    onSelectTheme?.(id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.themeModalTitle}
    >
      <div
        className="glass-panel-strong flex flex-col w-full max-w-[520px] max-h-[88dvh] rounded-[28px] p-4 sm:p-5 border border-amber-300/35 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10 shrink-0">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-white tracking-tight">
              <Palette className="h-5 w-5 text-amber-300" />
              <span>{t.themeModalTitle}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">{t.themeModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Theme Cards */}
        <div className="thin-scroll flex-1 overflow-y-auto py-3.5 pr-0.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BOARD_THEME_ORDER.map((id) => {
            const def = BOARD_THEMES[id];
            const isActive = themeId === id;
            const name = language === 'id' ? def.nameId : def.nameEn;
            const desc = language === 'id' ? def.descId : def.descEn;

            return (
              <button
                key={id}
                type="button"
                data-testid={`theme-card-${id}`}
                onClick={() => handleChoose(id)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-[22px] border p-3.5 sm:p-4 text-left transition active:scale-[0.98] bg-gradient-to-br ${def.previewGradient} ${
                  isActive
                    ? 'border-amber-300 ring-2 ring-amber-300/60 shadow-[0_0_24px_rgba(251,191,36,0.28)]'
                    : 'border-white/15 hover:border-white/35'
                }`}
              >
                {/* Mini Felt Preview Backdrop */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{ background: def.feltBackground }}
                />

                <div className="relative z-10 flex items-start justify-between gap-2 w-full">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black/35 border border-white/20 text-xl shadow-md">
                      {def.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white tracking-tight truncate">
                        {name}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        {def.previewSwatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-2.5 w-2.5 rounded-full border border-white/75 shadow-sm"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[9.5px] font-black text-slate-950 shadow shrink-0">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      <span>{t.themeActiveTag}</span>
                    </span>
                  )}
                </div>

                <p className="relative z-10 mt-2.5 text-[11px] text-slate-200/90 leading-snug">
                  {desc}
                </p>

                <div className="relative z-10 mt-2.5 flex items-center justify-between text-[9.5px] font-mono font-bold tracking-widest uppercase text-white/70">
                  <span>{def.feltEmblemText}</span>
                  <span>
                    {language === 'id' ? def.buildingLabels[4].id : def.buildingLabels[4].en}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="gold-cta mt-2 w-full rounded-2xl py-2.5 text-sm font-extrabold shrink-0"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
