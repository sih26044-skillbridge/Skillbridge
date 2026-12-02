import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const PaginationControls = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.total_pages <= 1) {
    return pagination ? (
      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-1">
        Showing {pagination.total} {pagination.total === 1 ? 'record' : 'records'}
      </div>
    ) : null;
  }

  const { page, limit, total, total_pages: totalPages } = pagination;
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{startItem}&ndash;{endItem}</span> of{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span> records
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/85 disabled:opacity-40 disabled:pointer-events-none"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>

        <span className="px-3 py-1.5 rounded-xl bg-cyan-500/12 border border-cyan-400/45 text-xs font-semibold text-cyan-800 dark:text-cyan-200 tabular-nums">
          Page {page} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/85 disabled:opacity-40 disabled:pointer-events-none"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
