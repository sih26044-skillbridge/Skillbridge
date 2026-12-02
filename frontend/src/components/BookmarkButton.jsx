import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useToast } from '../context/ToastContext';

export const BookmarkButton = ({ jobId, className = '' }) => {
  const { isAuthenticated, isStudent } = useAuth();
  const { isSaved, isPending, loading, toggleSavedJob } = useSavedJobs();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = isSaved(jobId);
  const pending = isPending(jobId);

  const handleClick = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      notify('Please sign in to save jobs.', 'info');
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!isStudent) {
      notify('Only students can save jobs.', 'error');
      return;
    }
    await toggleSavedJob(jobId);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading || pending}
      aria-label={saved ? 'Remove bookmark' : 'Save job'}
      aria-pressed={saved}
      title={saved ? 'Remove from saved jobs' : 'Save job'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/60 bg-white/80 text-cyan-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-cyan-50 hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-cyan-500/35 dark:bg-[#07132f]/80 dark:text-cyan-200 dark:hover:bg-cyan-950 ${className}`}
    >
      {pending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        <Bookmark className={`h-4 w-4 transition-transform ${saved ? 'fill-current scale-105' : ''}`} />
      )}
    </button>
  );
};
