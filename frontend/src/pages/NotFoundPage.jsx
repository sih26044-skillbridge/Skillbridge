import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const NotFoundPage = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="glass-panel border-t-2 border-t-cyan-400/80 rounded-2xl p-8 sm:p-10 max-w-md w-full text-center space-y-4">
        <span className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50 uppercase tracking-wider">
          Error 404
        </span>
        <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600">
          The page you requested does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-gradient text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
      </div>
    </div>
  );
};
