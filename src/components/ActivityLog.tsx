import React from 'react';
import { ScrollText, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface LogEntry {
  id: number;
  message: string;
  tone: 'neutral' | 'good' | 'bad' | 'gold' | 'info';
  playerColor?: string;
}

interface ActivityLogProps {
  entries: LogEntry[];
  embedded?: boolean;
}

const TONE_COLOR: Record<LogEntry['tone'], string> = {
  neutral: 'text-[#3b2109]',
  good: 'text-emerald-800',
  bad: 'text-rose-700',
  gold: 'text-amber-800',
  info: 'text-sky-800',
};

export function ActivityLog({ entries, embedded = false }: ActivityLogProps) {
  const { t } = useLanguage();

  const logItems = (
    <div className="thin-scroll flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-0">
      {entries.length === 0 ? (
        <p className="text-xs font-bold text-[#8a5d2e] leading-relaxed">{t.emptyLog}</p>
      ) : (
        entries.map((entry) => (
          <div
            key={entry.id}
            className="flex items-start gap-2 rounded-xl bg-white/85 border border-[#e0c690] px-2.5 py-2 text-xs font-bold leading-snug shadow-sm"
          >
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: entry.playerColor ?? '#d97706' }}
            />
            <span className={TONE_COLOR[entry.tone]}>{entry.message}</span>
          </div>
        ))
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className="flex flex-col gap-2.5 flex-1 min-h-0">
        {logItems}
        <div className="rounded-xl bg-[#fff8e6] border-2 border-[#dfc185] p-2.5 shrink-0 [@media(max-height:540px)]:hidden">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-[#43230a]">
            <Info className="h-3 w-3 text-sky-600" />
            <span>{t.quickRules}</span>
          </div>
          <ul className="space-y-1 text-[10.5px] font-bold text-[#6a3f15] leading-snug">
            <li>· {t.tipStart}</li>
            <li>· {t.tipMonopoly}</li>
            <li>· {t.tipInspect}</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full h-full min-h-0">
      <div className="arcade-panel flex flex-col rounded-2xl p-4 flex-1 min-h-[260px] max-h-[500px]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-[#e0c690] pb-2.5">
          <ScrollText className="h-4 w-4 text-amber-700" />
          <h2 className="text-sm font-black text-[#43230a]">{t.activityLog}</h2>
        </div>
        {logItems}
      </div>

      <div className="arcade-panel rounded-2xl p-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-[#43230a]">
          <Info className="h-3.5 w-3.5 text-sky-600" />
          <span>{t.quickRules}</span>
        </div>
        <ul className="space-y-1.5 text-[11px] font-bold text-[#6a3f15] leading-snug">
          <li>· {t.tipStart}</li>
          <li>· {t.tipMonopoly}</li>
          <li>· {t.tipInspect}</li>
        </ul>
      </div>
    </div>
  );
}
