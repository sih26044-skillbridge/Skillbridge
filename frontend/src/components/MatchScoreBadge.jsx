import React from 'react';

export const MatchScoreBadge = ({ score, showBar = false }) => {
  const numScore = typeof score === 'number' ? score : parseFloat(score) || 0;

  const getColorClasses = (val) => {
    if (val >= 75) {
      return {
        badge: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-400/60 dark:border-emerald-400/40',
        bar: 'bg-gradient-to-r from-emerald-500 to-cyan-400',
      };
    }
    if (val >= 50) {
      return {
        badge: 'bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border-cyan-400/60 dark:border-cyan-400/40',
        bar: 'bg-gradient-to-r from-blue-600 to-cyan-400',
      };
    }
    if (val >= 25) {
      return {
        badge: 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-400/60 dark:border-amber-400/40',
        bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
      };
    }
    return {
      badge: 'bg-blue-900/10 dark:bg-blue-500/15 text-blue-950 dark:text-sky-200 border-blue-300/60 dark:border-sky-500/30',
      bar: 'bg-sky-400',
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
        <div className="w-full bg-sky-100/80 dark:bg-slate-800/80 rounded-full h-2 overflow-hidden border border-sky-200/80 dark:border-cyan-500/20">
          <div
            className={`h-full rounded-full transition-all duration-500 ${colors.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, numScore))}%` }}
          />
        </div>
      )}
    </div>
  );
};
