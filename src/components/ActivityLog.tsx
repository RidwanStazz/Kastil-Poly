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
  neutral: 'text-slate-200',
  good: 'text-emerald-200',
  bad: 'text-rose-200',
  gold: 'text-amber-200',
  info: 'text-sky-200',
};

export function ActivityLog({ entries, embedded = false }: ActivityLogProps) {
  const { t } = useLanguage();

  const logItems = (
    <div className="thin-scroll flex-1 overflow-y-auto pr-1 space-y-2 min-h-0">
      {entries.length === 0 ? (
        <p className="text-xs text-slate-400 leading-relaxed">{t.emptyLog}</p>
      ) : (
        entries.map((entry) => (
          <div
            key={entry.id}
            className="flex items-start gap-2 rounded-xl bg-white/[0.04] px-2.5 py-2 text-xs leading-snug"
          >
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: entry.playerColor ?? 'rgba(255,255,255,0.35)' }}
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
        <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 shrink-0">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
            <Info className="h-3 w-3 text-sky-300" />
            <span>{t.quickRules}</span>
          </div>
          <ul className="space-y-1 text-[10.5px] text-slate-300 leading-snug">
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
      {/* Log Card */}
      <div className="glass-panel flex flex-col rounded-2xl p-4 flex-1 min-h-[260px] max-h-[500px]">
        <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-2.5">
          <ScrollText className="h-4 w-4 text-amber-300" />
          <h2 className="text-sm font-bold text-white">{t.activityLog}</h2>
        </div>
        {logItems}
      </div>

      {/* Compact Quick Tips */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-200">
          <Info className="h-3.5 w-3.5 text-sky-300" />
          <span>{t.quickRules}</span>
        </div>
        <ul className="space-y-1.5 text-[11px] text-slate-300 leading-snug">
          <li>· {t.tipStart}</li>
          <li>· {t.tipMonopoly}</li>
          <li>· {t.tipInspect}</li>
        </ul>
      </div>
    </div>
  );
}
