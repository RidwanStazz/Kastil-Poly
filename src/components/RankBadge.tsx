import React from 'react';
import { getTycoonTier } from '../utils/rankTier';
import { useLanguage } from '../context/LanguageContext';

interface RankBadgeProps {
  points: number;
  size?: 'xs' | 'sm' | 'md';
  showPoints?: boolean;
  className?: string;
}

export function RankBadge({
  points,
  size = 'sm',
  showPoints = false,
  className = '',
}: RankBadgeProps) {
  const { language } = useLanguage();
  const tier = getTycoonTier(points);
  const label = language === 'id' ? tier.nameId : tier.nameEn;

  const sizeClass =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[9.5px] gap-1'
      : size === 'md'
        ? 'px-3 py-1 text-xs gap-1.5'
        : 'px-2 py-0.5 text-[10.5px] gap-1';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-bold whitespace-nowrap ${tier.badgeBgClass} ${tier.badgeBorderClass} ${tier.badgeTextClass} ${sizeClass} ${className}`}
    >
      <span className="leading-none" aria-hidden="true">
        {tier.iconEmoji}
      </span>
      <span>{label}</span>
      {showPoints && (
        <span className="opacity-85 tabular-nums">· {points}</span>
      )}
    </span>
  );
}
