import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ text = 'Loading...', size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-7 h-7',
    lg: 'w-10 h-10',
  };

  return (
    <div className="flex flex-col items-center justify-center p-10 text-slate-600 dark:text-sky-200">
      <div className="p-3.5 rounded-2xl glass-panel mb-3 shadow-[0_8px_24px_rgba(6,182,212,0.18)]">
        <Loader2 className={`${sizeClasses[size] || sizeClasses.md} animate-spin text-cyan-500`} />
      </div>
      {text && <p className="text-sm font-medium text-slate-600 dark:text-sky-200">{text}</p>}
    </div>
  );
};
