import React, { useEffect, useState } from 'react';
import { MessageSquare, Star, Trash2, Search } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/ConfirmModal';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import { adminService } from '../services/admin.service';

export const AdminFeedbackPage = () => {
  const { notify } = useToast();
  const [feedback, setFeedback] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [ratingFilter, setRatingFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getFeedback({
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        rating: ratingFilter !== 'All' ? ratingFilter : undefined,
        sort: sortBy,
        search: searchQuery.trim() || undefined,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res) ? res : res.items || [];
        setFeedback(items);
        setPagination(res.pagination || null);
        setSelectedIds([]);
      })
      .catch((error) => {
        console.error('Failed to load feedback:', error);
        if (active) notify('Failed to load feedback.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, ratingFilter, sortBy, searchQuery, page, reloadTick, notify]);

  const requestDeleteSingle = (entry) => {
    setConfirmState({
      title: 'Delete Feedback?',
      message: `Remove "${entry.category}" feedback from ${entry.user?.username || 'user'} permanently?`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setDeletingId(entry._id);
          await adminService.deleteFeedback(entry._id);
          notify('Feedback deleted.', 'success');
          setConfirmState(null);
          setReloadTick((t) => t + 1);
        } catch (error) {
          notify(error.response?.data?.detail || 'Failed to delete feedback.', 'error');
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

  const requestBulkDelete = () => {
    if (!selectedIds.length) return;
    setConfirmState({
      title: 'Delete Selected Feedback?',
      message: `Permanently delete ${selectedIds.length} selected feedback submission(s)?`,
      confirmLabel: 'Delete Selected',
      variant: 'danger',
      onConfirm: async () => {
        setBulkBusy(true);
        try {
          const res = await adminService.bulkDeleteFeedback(selectedIds);
          notify(res.message, 'success');
          setConfirmState(null);
          setSelectedIds([]);
          setReloadTick((t) => t + 1);
        } catch (error) {
          notify(error.response?.data?.detail || 'Bulk delete failed.', 'error');
        } finally {
          setBulkBusy(false);
        }
      },
    });
  };

  const allSelected = feedback.length > 0 && feedback.every((f) => selectedIds.includes(f._id));
  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (loading && feedback.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
              Platform Administration
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Feedback</h1>
            <p className="text-sm text-slate-600 dark:text-sky-100/70">
              Filter, moderate, and bulk-clean submissions from students and recruiters.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-cyan-500/12 border border-cyan-400/40 px-3.5 py-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300 tabular-nums self-start sm:self-auto">
          {pagination ? pagination.total : feedback.length} total
        </span>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search message or username..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
        >
          <option value="All">Category: All</option>
          <option value="Suggestion">Suggestion</option>
          <option value="Bug Report">Bug Report</option>
          <option value="General Feedback">General Feedback</option>
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
        >
          <option value="All">Rating: All</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={String(r)}>
              {r} Stars
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
        >
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="highest_rating">Sort: Highest Rating</option>
          <option value="lowest_rating">Sort: Lowest Rating</option>
        </select>
      </div>

      {/* Bulk Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/12 border border-cyan-400/55 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-cyan-900 dark:text-cyan-200">
            {selectedIds.length} feedback item(s) selected
          </span>
          <button
            type="button"
            onClick={requestBulkDelete}
            className="px-3.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-900 dark:text-rose-200 border border-rose-400/50 text-xs font-semibold"
          >
            Delete Selected
          </button>
        </div>
      )}

      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {feedback.length > 0 && (
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => setSelectedIds(allSelected ? [] : feedback.map((f) => f._id))}
                aria-label="Select all feedback"
                className="rounded border-cyan-400"
              />
            )}
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Submissions</h2>
          </div>
        </div>

        {feedback.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No feedback matches your filters.</p>
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <article
                key={entry._id}
                className="rounded-xl border border-sky-200/70 dark:border-cyan-500/20 bg-white/45 dark:bg-[#07132f]/35 p-4 sm:p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(entry._id)}
                      onChange={() => toggleSelect(entry._id)}
                      aria-label={`Select feedback ${entry._id}`}
                      className="mt-1 rounded border-cyan-400"
                    />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-cyan-500/12 border border-cyan-400/40 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                          {entry.category}
                        </span>
                        <span className="flex items-center gap-1 text-amber-500" aria-label={`${entry.rating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((value) => (
                            <Star
                              key={value}
                              className={`w-3.5 h-3.5 ${
                                value <= entry.rating ? 'fill-current' : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-sky-50 whitespace-pre-wrap break-words">
                        {entry.message}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-sky-100/60">
                        {entry.user?.username || 'User'}
                        {entry.user?.role ? ` · ${entry.user.role}` : ''}
                        {entry.user?.email ? ` · ${entry.user.email}` : ''}
                        {' · '}
                        {new Date(entry.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => requestDeleteSingle(entry)}
                    disabled={deletingId === entry._id}
                    aria-label={`Delete feedback from ${entry.user?.username || 'user'}`}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300/70 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                    {deletingId === entry._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </section>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        busy={bulkBusy || Boolean(deletingId)}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
