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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.themeModalTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[540px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b-2 border-[#e2c790] shrink-0">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-black text-[#43230a] tracking-tight leading-snug">
              <Palette className="h-5 w-5 text-amber-600 shrink-0" />
              <span>{t.themeModalTitle}</span>
            </h2>
            <p className="text-[11px] sm:text-xs font-bold text-[#7c4d19] mt-0.5 leading-snug">{t.themeModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain py-3.5 pb-4 px-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                  className={`group relative flex flex-col h-auto w-full rounded-[22px] border-[2.5px] border-b-[5px] px-4 pt-3.5 pb-4 text-left transition active:scale-[0.98] bg-gradient-to-br ${def.previewGradient} ${
                    isActive
                      ? 'border-[#b45309] border-b-[#92400e] ring-2 ring-yellow-300 shadow-[0_6px_14px_rgba(146,64,14,0.28)]'
                      : 'border-[#c8964c] border-b-[#9a6a2a] shadow-[0_4px_10px_rgba(124,72,16,0.22)] hover:brightness-105'
                  }`}
                >
                  {/* Clip only the decorative background layer, never the text content */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[19px]"
                  >
                    <div
                      className="absolute inset-0 opacity-45"
                      style={{ background: def.feltBackground }}
                    />
                  </div>

                  <div className="relative z-10 flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/95 border-2 border-amber-700/35 text-xl shadow-md">
                        {def.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-black text-white arcade-outline-text tracking-tight leading-snug break-words">
                          {name}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {def.previewSwatches.map((hex) => (
                            <span
                              key={hex}
                              className="h-2.5 w-2.5 rounded-full border-2 border-white shadow-sm shrink-0"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-yellow-300 border border-amber-800/50 px-2 py-0.5 text-[9.5px] font-black text-amber-950 shadow shrink-0 whitespace-nowrap">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        <span>{t.themeActiveTag}</span>
                      </span>
                    )}
                  </div>

                  <p className="relative z-10 mt-2.5 w-full text-[11.5px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] leading-snug break-words">
                    {desc}
                  </p>

                  <div className="relative z-10 mt-3 pt-2 border-t border-white/25 flex items-center justify-between gap-2 flex-wrap w-full text-[9.5px] font-mono font-black tracking-wider uppercase text-yellow-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)] leading-snug">
                    <span>{def.feltEmblemText}</span>
                    <span className="text-right">
                      {language === 'id' ? def.buildingLabels[4].id : def.buildingLabels[4].en}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="arcade-btn arcade-btn-gold mt-3 w-full rounded-2xl py-2.5 text-sm font-black shrink-0"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
