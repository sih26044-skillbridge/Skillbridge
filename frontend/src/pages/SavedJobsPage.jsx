import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Building,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { SkillBadge } from '../components/SkillBadge';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useToast } from '../context/ToastContext';
import { getAssetUrl } from '../services/api';

const statCards = [
  { key: 'total_saved', label: 'Total Saved Jobs', icon: Bookmark, color: 'text-cyan-700 dark:text-cyan-300' },
  { key: 'active', label: 'Active Jobs', icon: Briefcase, color: 'text-blue-700 dark:text-sky-300' },
  { key: 'already_applied', label: 'Already Applied', icon: CheckCircle2, color: 'text-emerald-700 dark:text-emerald-300' },
  { key: 'expiring_soon', label: 'Expiring Soon', icon: Clock3, color: 'text-amber-700 dark:text-amber-300' },
];

const isExpiringSoon = (job) => {
  if (!job?.application_deadline || job.is_active === false) return false;
  const deadline = new Date(job.application_deadline);
  const now = new Date();
  return deadline > now && deadline <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
};

export const SavedJobsPage = () => {
  const { savedJobs, stats, loading, loadError, toggleSavedJob, refreshSavedJobs } = useSavedJobs();
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [jobType, setJobType] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [sort, setSort] = useState('recent');
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    refreshSavedJobs().catch((error) => {
      console.error('Failed to refresh saved jobs:', error);
      notify('Failed to refresh saved jobs.', 'error');
    });
  }, [notify, refreshSavedJobs]);

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = savedJobs.filter((savedJob) => {
      const job = savedJob.job;
      if (query && ![job?.title, job?.company_name, job?.location]
        .some((value) => String(value || '').toLowerCase().includes(query))) return false;
      if (status === 'active' && savedJob.availability !== 'active') return false;
      if (status === 'applied' && !savedJob.has_applied) return false;
      if (status === 'expiring' && !isExpiringSoon(job)) return false;
      if (jobType && job?.job_type !== jobType) return false;
      if (experienceLevel && job?.experience_level !== experienceLevel) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      if (sort === 'oldest') return new Date(a.saved_at) - new Date(b.saved_at);
      if (sort === 'deadline') {
        const aDeadline = a.job?.application_deadline ? new Date(a.job.application_deadline).getTime() : Infinity;
        const bDeadline = b.job?.application_deadline ? new Date(b.job.application_deadline).getTime() : Infinity;
        return aDeadline - bDeadline;
      }
      if (sort === 'match') {
        const aScore = a.match_score ?? -1;
        const bScore = b.match_score ?? -1;
        return bScore - aScore;
      }
      return new Date(b.saved_at) - new Date(a.saved_at);
    });
  }, [experienceLevel, jobType, savedJobs, search, sort, status]);

  const handleRemove = async (savedJob) => {
    const title = savedJob.job?.title || 'this saved job';
    if (!window.confirm(`Remove "${title}" from your saved jobs?`)) return;
    await toggleSavedJob(savedJob.job_id);
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await refreshSavedJobs();
    } catch (error) {
      console.error('Failed to refresh saved jobs:', error);
      notify('Failed to refresh saved jobs.', 'error');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading your saved jobs..." size="lg" />;
  if (loadError) {
    return (
      <div className="rounded-2xl glass-panel px-5 py-12 text-center">
        <h1 className="text-xl font-bold text-slate-900">Unable to load saved jobs</h1>
        <p className="mt-2 text-sm text-slate-600">{loadError}</p>
        <button type="button" onClick={handleRetry} disabled={retrying} className="mt-4 rounded-xl btn-gradient px-4 py-2 text-sm font-semibold disabled:opacity-60">
          {retrying ? 'Retrying...' : 'Try again'}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl glass-panel border-l-4 border-l-cyan-500 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
            <Bookmark className="h-3.5 w-3.5" /> Your shortlist
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Saved Jobs</h1>
          <p className="mt-1 text-sm text-slate-600">Keep interesting opportunities handy and apply when you are ready.</p>
        </div>
        <Link to="/jobs" className="inline-flex items-center justify-center gap-2 rounded-xl btn-gradient px-4 py-2.5 text-sm font-semibold">
          <Search className="h-4 w-4" /> Explore Jobs
        </Link>
      </header>

      <section aria-label="Saved jobs statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="flex items-center gap-3 rounded-2xl glass-card p-4 sm:p-5">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900">{stats[key] || 0}</p>
            </div>
          </div>
        ))}
      </section>

      {savedJobs.length > 0 && (
        <section aria-label="Search and filter saved jobs" className="grid grid-cols-1 gap-3 rounded-2xl glass-panel p-4 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative sm:col-span-2 xl:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-600" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Title, company, location"
              className="w-full rounded-xl glass-input py-2 pl-9 pr-3 text-sm"
              aria-label="Search saved jobs"
            />
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl glass-input px-3 py-2 text-sm" aria-label="Filter by status">
            <option value="all">All Saved Jobs</option>
            <option value="active">Active Jobs</option>
            <option value="applied">Already Applied</option>
            <option value="expiring">Expiring Soon</option>
          </select>
          <select value={jobType} onChange={(event) => setJobType(event.target.value)} className="rounded-xl glass-input px-3 py-2 text-sm" aria-label="Filter by job type">
            <option value="">All Job Types</option>
            {['Full-time', 'Part-time', 'Internship', 'Remote', 'Contract'].map((type) => <option key={type}>{type}</option>)}
          </select>
          <select value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value)} className="rounded-xl glass-input px-3 py-2 text-sm" aria-label="Filter by experience level">
            <option value="">All Experience Levels</option>
            {['Intern', 'Entry-level', 'Mid-level', 'Senior-level'].map((level) => <option key={level}>{level}</option>)}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-xl glass-input px-3 py-2 text-sm" aria-label="Sort saved jobs">
            <option value="recent">Recently Saved</option>
            <option value="oldest">Oldest Saved</option>
            <option value="deadline">Application Deadline</option>
            <option value="match">Highest Match Percentage</option>
          </select>
        </section>
      )}

      {savedJobs.length === 0 ? (
        <div className="space-y-4 rounded-2xl glass-panel px-5 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
            <Bookmark className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">No Saved Jobs Yet!</h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
            Explore opportunities and bookmark the jobs that interest you. You can apply whenever you&apos;re ready.
          </p>
          <Link to="/jobs" className="inline-flex items-center gap-2 rounded-xl btn-gradient px-4 py-2.5 text-sm font-semibold">
            <Search className="h-4 w-4" /> Explore Jobs
          </Link>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl glass-panel px-5 py-12 text-center">
          <h2 className="font-semibold text-slate-900">No saved jobs match these filters</h2>
          <p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredJobs.map((savedJob) => {
            const job = savedJob.job;
            const isAvailable = savedJob.availability === 'active';
            const deadline = job?.application_deadline ? new Date(job.application_deadline) : null;
            return (
              <article key={savedJob.id} className="flex flex-col justify-between gap-4 rounded-2xl glass-card glass-card-interactive p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-300/50 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                        {job?.company_logo_url ? (
                          <img src={getAssetUrl(job.company_logo_url)} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Building className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold text-slate-900">{job?.title || 'Job no longer available'}</h2>
                        <p className="truncate text-sm font-medium text-slate-600">{job?.company_name || 'This listing has been deleted'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    {job?.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-sky-600" />{job.location}</span>}
                    {job?.job_type && <span className="rounded-full border border-cyan-300/60 bg-cyan-500/10 px-2 py-0.5 font-medium text-cyan-900 dark:text-cyan-200">{job.job_type}</span>}
                    {job?.experience_level && <span className="rounded-full border border-blue-300/60 bg-blue-500/10 px-2 py-0.5 font-medium text-blue-900 dark:text-sky-200">{job.experience_level}</span>}
                    {job?.salary_range && <span className="font-semibold text-emerald-800 dark:text-emerald-300">{job.salary_range}</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {savedJob.has_applied && (
                      <span className="rounded-full border border-emerald-300/70 bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Already Applied{savedJob.application_status ? ` · ${savedJob.application_status}` : ''}
                      </span>
                    )}
                    {savedJob.availability === 'expired' && <span className="rounded-full border border-rose-300/70 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:text-rose-300">Expired</span>}
                    {savedJob.availability === 'inactive' && <span className="rounded-full border border-amber-300/70 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-300">Inactive</span>}
                    {savedJob.availability === 'deleted' && <span className="rounded-full border border-slate-300/70 bg-slate-500/10 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">Deleted</span>}
                    {savedJob.match_score != null && <MatchScoreBadge score={savedJob.match_score} showBar={false} />}
                  </div>

                  {!isAvailable && (
                    <p className="rounded-xl border border-amber-300/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                      {savedJob.availability === 'deleted'
                        ? 'This job listing has been deleted and is no longer available.'
                        : savedJob.availability === 'expired'
                          ? 'The application deadline has passed. You can keep or remove this bookmark.'
                          : 'The recruiter has closed this job. You can keep or remove this bookmark.'}
                    </p>
                  )}

                  {(job?.required_skills || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {job.required_skills.map((skill) => <SkillBadge key={skill} name={skill} variant="neutral" size="sm" />)}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Bookmark className="h-3.5 w-3.5" />Saved {savedJob.saved_at ? new Date(savedJob.saved_at).toLocaleDateString() : ''}</span>
                    {deadline && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Deadline {deadline.toLocaleDateString()}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-white/60 pt-3">
                  <button
                    type="button"
                    onClick={() => handleRemove(savedJob)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300/60 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove Bookmark
                  </button>
                  {job ? (
                    <Link to={`/jobs/${job.id}`} className="rounded-xl glass-subtle px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white/80">
                      View Details
                    </Link>
                  ) : (
                    <button type="button" disabled className="cursor-not-allowed rounded-xl glass-subtle px-3.5 py-2 text-xs font-semibold text-slate-500 opacity-60">View Details</button>
                  )}
                  {savedJob.has_applied ? (
                    <Link to="/student/applications" className="rounded-xl border border-emerald-300/60 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      View application status
                    </Link>
                  ) : isAvailable && job ? (
                    <Link to={`/jobs/${job.id}`} className="rounded-xl btn-gradient px-3.5 py-2 text-xs font-semibold">Apply Now</Link>
                  ) : (
                    <button type="button" disabled className="cursor-not-allowed rounded-xl btn-gradient px-3.5 py-2 text-xs font-semibold opacity-50">Apply Now</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
