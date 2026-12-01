import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ text = 'Loading...', size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-7 h-7',
    lg: 'w-10 h-10',
  };

  return (
    <div className="flex flex-col items-center justify-center p-10 text-slate-600">
      <div className="p-3.5 rounded-2xl glass-panel mb-3 shadow-[0_8px_24px_rgba(37,99,235,0.12)]">
        <Loader2 className={`${sizeClasses[size] || sizeClasses.md} animate-spin text-blue-600`} />
      </div>
      {text && <p className="text-sm font-medium text-slate-600">{text}</p>}
    </div>
  );
};
