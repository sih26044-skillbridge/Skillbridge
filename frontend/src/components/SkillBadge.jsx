import React from 'react';
import { X, Check, AlertCircle } from 'lucide-react';

export const SkillBadge = ({
  name,
  variant = 'default', // 'default' | 'matched' | 'missing' | 'neutral' | 'removable'
  onRemove,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5',
    md: 'text-xs font-medium px-3 py-1',
  };

  const variantStyles = {
    default: 'bg-cyan-500/12 text-cyan-900 dark:text-cyan-200 border-cyan-400/55 dark:border-cyan-400/40 backdrop-blur-xs',
    matched: 'bg-emerald-500/14 text-emerald-900 dark:text-emerald-200 border-emerald-400/60 dark:border-emerald-400/40 font-medium backdrop-blur-xs',
    missing: 'bg-rose-500/12 text-rose-800 dark:text-rose-200 border-rose-400/60 dark:border-rose-400/40 font-medium backdrop-blur-xs',
    neutral: 'bg-blue-900/10 dark:bg-blue-500/16 text-blue-950 dark:text-sky-200 border-blue-400/45 dark:border-sky-400/35 backdrop-blur-xs',
    removable: 'bg-cyan-500/12 text-cyan-900 dark:text-cyan-200 border-cyan-400/55 dark:border-cyan-400/40 pr-1.5 backdrop-blur-xs',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${sizeClasses[size] || sizeClasses.md} ${
        variantStyles[variant] || variantStyles.default
      } transition-colors`}
    >
      {variant === 'matched' && <Check className="w-3 h-3 text-emerald-500 shrink-0" />}
      {variant === 'missing' && <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />}
      <span>{name}</span>
      {variant === 'removable' && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 rounded-full p-0.5 hover:bg-cyan-200/70 dark:hover:bg-cyan-500/30 text-cyan-700 dark:text-cyan-300 focus:outline-none"
          title={`Remove ${name}`}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};
