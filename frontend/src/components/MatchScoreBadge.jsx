import React from 'react';

export const MatchScoreBadge = ({ score, showBar = false }) => {
  const numScore = typeof score === 'number' ? score : parseFloat(score) || 0;

  const getColorClasses = (val) => {
    if (val >= 75) {
      return {
        badge: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-300/70 dark:border-emerald-500/40',
        bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
      };
    }
    if (val >= 50) {
      return {
        badge: 'bg-sky-500/15 text-sky-900 dark:text-sky-200 border-sky-300/70 dark:border-sky-500/40',
        bar: 'bg-gradient-to-r from-sky-500 to-indigo-500',
      };
    }
    if (val >= 25) {
      return {
        badge: 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-300/70 dark:border-amber-500/40',
        bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
      };
    }
    return {
      badge: 'bg-white/75 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-white/80 dark:border-slate-700',
      bar: 'bg-slate-400',
    };
  };

  const colors = getColorClasses(numScore);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums border backdrop-blur-sm ${colors.badge}`}
        >
          {numScore.toFixed(0)}% match
        </span>
      </div>

      {showBar && (
        <div className="w-full bg-white/70 rounded-full h-2 overflow-hidden border border-white/80">
          <div
            className={`h-full rounded-full transition-all duration-500 ${colors.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, numScore))}%` }}
          />
        </div>
      )}
    </div>
  );
};
