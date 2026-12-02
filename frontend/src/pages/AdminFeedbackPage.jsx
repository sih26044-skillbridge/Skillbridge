import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Star, Trash2 } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { adminService } from '../services/admin.service';

export const AdminFeedbackPage = () => {
  const { notify } = useToast();
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const loadFeedback = useCallback(async () => {
    try {
      setFeedback(await adminService.getFeedback());
    } catch (error) {
      console.error('Failed to load feedback:', error);
      notify('Failed to load feedback.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this feedback? This action cannot be undone.')) return;
    try {
      setDeletingId(id);
      await adminService.deleteFeedback(id);
      setFeedback((current) => current.filter((entry) => entry._id !== id));
      notify('Feedback deleted.', 'success');
    } catch (error) {
      notify(error.response?.data?.detail || 'Failed to delete feedback.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">Platform Administration</span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Feedback</h1>
          <p className="text-sm text-slate-600 dark:text-sky-100/70">Review feedback submitted by students and recruiters.</p>
        </div>
      </div>

      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Submissions</h2>
          <span className="rounded-full bg-cyan-500/12 border border-cyan-400/40 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
            {feedback.length} total
          </span>
        </div>
        {feedback.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No feedback has been submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {feedback.map((entry) => (
              <article key={entry._id} className="rounded-xl border border-sky-200/70 dark:border-cyan-500/20 bg-white/45 dark:bg-[#07132f]/35 p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-500/12 border border-cyan-400/40 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300">{entry.category}</span>
                      <span className="flex items-center gap-1 text-amber-500" aria-label={`${entry.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star key={value} className={`w-3.5 h-3.5 ${value <= entry.rating ? 'fill-current' : 'text-slate-300 dark:text-slate-600'}`} />
                        ))}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-sky-50 whitespace-pre-wrap break-words">{entry.message}</p>
                    <p className="text-xs text-slate-500 dark:text-sky-100/60">
                      {entry.user?.username || 'User'}
                      {entry.user?.role ? ` · ${entry.user.role}` : ''}
                      {entry.user?.email ? ` · ${entry.user.email}` : ''}
                      {' · '}
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry._id)}
                    disabled={deletingId === entry._id}
                    aria-label={`Delete feedback from ${entry.user?.username || 'student'}`}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300/70 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                    {deletingId === entry._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
