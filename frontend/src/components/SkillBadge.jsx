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
    default: 'bg-sky-500/12 text-sky-800 dark:text-sky-200 border-sky-300/65 dark:border-sky-500/40 backdrop-blur-xs',
    matched: 'bg-emerald-500/14 text-emerald-900 dark:text-emerald-200 border-emerald-300/70 dark:border-emerald-500/40 font-medium backdrop-blur-xs',
    missing: 'bg-rose-500/12 text-rose-800 dark:text-rose-200 border-rose-300/70 dark:border-rose-500/40 font-medium backdrop-blur-xs',
    neutral: 'bg-indigo-500/10 text-indigo-800 dark:text-indigo-200 border-indigo-300/55 dark:border-indigo-500/40 backdrop-blur-xs',
    removable: 'bg-sky-500/12 text-sky-800 dark:text-sky-200 border-sky-300/65 dark:border-sky-500/40 pr-1.5 backdrop-blur-xs',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${sizeClasses[size] || sizeClasses.md} ${
        variantStyles[variant] || variantStyles.default
      } transition-colors`}
    >
      {variant === 'matched' && <Check className="w-3 h-3 text-emerald-600 shrink-0" />}
      {variant === 'missing' && <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />}
      <span>{name}</span>
      {variant === 'removable' && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 rounded-full p-0.5 hover:bg-sky-200/75 text-sky-700 hover:text-sky-950 focus:outline-none"
          title={`Remove ${name}`}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};
