import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import {
  Briefcase,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
  ExternalLink,
  MapPin,
  Building,
  Users,
  Flag,
  Clock,
  ShieldAlert,
  BadgeCheck,
} from 'lucide-react';

export const AdminJobsPage = () => {
  const { notify } = useToast();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';

  const [jobs, setJobs] = useState([]);
  const [summary, setSummary] = useState({
    active_count: 0,
    inactive_count: 0,
    expired_count: 0,
    flagged_count: 0,
  });
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [busyJobId, setBusyJobId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getAllJobs({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
        sort: sortBy,
        from: dateFrom || undefined,
        to: dateTo || undefined,
        page,
        limit: 15,
      })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res) ? res : res.items || [];
        setJobs(items);
        setPagination(res.pagination || null);
        if (res.summary) setSummary(res.summary);
        setSelectedIds([]);
      })
      .catch((err) => {
        console.error('Failed to load jobs:', err);
        if (active) notify('Failed to load job postings.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, searchQuery, sortBy, dateFrom, dateTo, page, reloadTick, notify]);

  const handleToggleActive = async (job) => {
    setBusyJobId(job.id);
    try {
      const res = await adminService.toggleJobActive(job.id);
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, is_active: res.is_active } : j))
      );
      setReloadTick((t) => t + 1);
      notify(res.message, 'success');
    } catch {
      notify('Failed to toggle job status.', 'error');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleDismissFlags = async (job) => {
    setBusyJobId(job.id);
    try {
      const res = await adminService.dismissJobFlags(job.id);
      notify(res.message, 'success');
      setReloadTick((t) => t + 1);
    } catch {
      notify('Failed to clear flags.', 'error');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleCloseExpired = () => {
    setConfirmState({
      title: 'Close All Expired Active Jobs?',
      message: `Deactivate ${summary.expired_count} active job listing(s) whose application deadline has passed?`,
      confirmLabel: 'Close Expired Jobs',
      variant: 'primary',
      onConfirm: async () => {
        setBulkBusy(true);
        try {
          const res = await adminService.closeExpiredJobs();
          notify(res.message, 'success');
          setConfirmState(null);
          setReloadTick((t) => t + 1);
        } catch {
          notify('Failed to close expired jobs.', 'error');
        } finally {
          setBulkBusy(false);
        }
      },
    });
  };

  const requestDeleteJob = (job) => {
    setConfirmState({
      title: `Delete "${job.title}"?`,
      message: `Remove "${job.title}" (${job.company_name}) permanently? All associated student applications will also be removed.`,
      confirmLabel: 'Delete Job',
      variant: 'danger',
      onConfirm: async () => {
        setBusyJobId(job.id);
        try {
          const res = await adminService.deleteJob(job.id);
          notify(res.message || 'Job posting deleted.', 'success');
          setConfirmState(null);
          setReloadTick((t) => t + 1);
        } catch {
          notify('Failed to delete job posting.', 'error');
        } finally {
          setBusyJobId(null);
        }
      },
    });
  };

  const allSelected = jobs.length > 0 && jobs.every((j) => selectedIds.includes(j.id));
  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : jobs.map((j) => j.id));
  };

  const requestBulkJobAction = (action) => {
    if (!selectedIds.length) return;
    const labels = {
      activate: { title: 'Activate Selected Jobs?', btn: 'Activate', variant: 'primary' },
      deactivate: { title: 'Pause Selected Jobs?', btn: 'Deactivate', variant: 'primary' },
      dismiss_flags: { title: 'Dismiss Flags on Selected Jobs?', btn: 'Dismiss Flags', variant: 'primary' },
      delete: { title: 'Delete Selected Jobs?', btn: 'Delete All', variant: 'danger' },
    }[action];

    setConfirmState({
      title: labels.title,
      message: `Apply "${action.replace('_', ' ')}" to ${selectedIds.length} selected listing(s)?`,
      confirmLabel: labels.btn,
      variant: labels.variant,
      onConfirm: async () => {
        setBulkBusy(true);
        try {
          const res = await adminService.bulkJobAction(selectedIds, action);
          notify(res.message, 'success');
          setConfirmState(null);
          setSelectedIds([]);
          setReloadTick((t) => t + 1);
        } catch {
          notify('Bulk job operation failed.', 'error');
        } finally {
          setBulkBusy(false);
        }
      },
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Job Moderation</h1>
          <p className="text-sm text-slate-600">
            Inspect active, expired, and flagged job postings, close past-deadline roles, or moderate in bulk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {summary.expired_count > 0 && (
            <button
              type="button"
              onClick={handleCloseExpired}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-400/55 text-xs font-semibold hover:bg-amber-500/25 transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              Close {summary.expired_count} Expired
            </button>
          )}
          <div className="px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums">
            {summary.active_count} active &bull; {summary.flagged_count} flagged
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search role, company, location, or skill..."
              className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Listings' },
              { id: 'active', label: `Active (${summary.active_count})` },
              { id: 'inactive', label: `Inactive (${summary.inactive_count})` },
              { id: 'expired', label: `Expired (${summary.expired_count})` },
              { id: 'flagged', label: `Flagged (${summary.flagged_count})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  statusFilter === tab.id
                    ? 'btn-gradient border-transparent'
                    : 'glass-subtle text-slate-700 hover:bg-white/85'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 glass-input rounded-lg text-xs font-semibold"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="most_applications">Sort: Most Applications</option>
            <option value="most_flagged">Sort: Most Flagged</option>
          </select>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">From:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 glass-input rounded-lg text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">To:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 glass-input rounded-lg text-xs"
            />
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/12 border border-cyan-400/55 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums">
            {selectedIds.length} listing(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestBulkJobAction('activate')}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-400/50 text-xs font-semibold"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={() => requestBulkJobAction('deactivate')}
              className="px-3 py-1.5 rounded-xl glass-subtle text-slate-700 text-xs font-semibold"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={() => requestBulkJobAction('dismiss_flags')}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-400/50 text-xs font-semibold"
            >
              Dismiss Flags
            </button>
            <button
              type="button"
              onClick={() => requestBulkJobAction('delete')}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-900 dark:text-rose-200 border border-rose-400/50 text-xs font-semibold"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <Briefcase className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No job postings found</p>
          <p className="text-xs text-slate-500">Adjust your search or status filter.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {jobs.map((job) => (
              <div key={job.id} className="p-4 rounded-2xl glass-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(job.id)}
                      onChange={() => toggleSelect(job.id)}
                      className="mt-1 rounded border-cyan-400"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {job.company_name} &bull; {job.location}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        job.is_active
                          ? 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70'
                          : 'bg-slate-500/12 text-slate-600 border-slate-300/70'
                      }`}
                    >
                      {job.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {job.is_flagged && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-800 border border-rose-300/70">
                        Flagged ({job.flag_count})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/70 dark:border-cyan-500/20">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {job.applications_count || 0} applications
                  </span>
                  <div className="flex items-center gap-1">
                    {job.is_flagged && (
                      <button
                        type="button"
                        onClick={() => handleDismissFlags(job)}
                        disabled={busyJobId === job.id}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-800 bg-amber-500/12"
                      >
                        Clear Flags
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleActive(job)}
                      disabled={busyJobId === job.id}
                      className="p-2 rounded-xl glass-subtle text-cyan-700 dark:text-cyan-300"
                    >
                      {job.is_active ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteJob(job)}
                      disabled={busyJobId === job.id}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all jobs"
                        className="rounded border-cyan-400"
                      />
                    </th>
                    <th className="px-4 py-3.5">Role &amp; Organization</th>
                    <th className="px-4 py-3.5">Skills</th>
                    <th className="px-4 py-3.5">Applicants</th>
                    <th className="px-4 py-3.5">Moderation</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(job.id)}
                          onChange={() => toggleSelect(job.id)}
                          aria-label={`Select ${job.title}`}
                          className="rounded border-cyan-400"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{job.title}</span>
                          {job.recruiter_verification_status === 'verified' && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" title="Verified Company" />
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Building className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                            {job.company_name}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            {job.location}
                          </span>
                        </div>
                        {job.is_flagged && job.reports?.length > 0 && (
                          <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-1">
                            Report: {job.reports[job.reports.length - 1].reason}
                            {job.reports[job.reports.length - 1].details
                              ? ` — ${job.reports[job.reports.length - 1].details}`
                              : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(job.required_skills || []).slice(0, 3).map((s) => (
                            <SkillBadge key={s} name={s} variant="neutral" size="sm" />
                          ))}
                          {(job.required_skills || []).length > 3 && (
                            <span className="text-[11px] text-slate-400 self-center px-1">
                              +{job.required_skills.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-cyan-800 dark:text-cyan-200 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> {job.applications_count || 0}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(job)}
                            disabled={busyJobId === job.id}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 border transition-colors ${
                              job.is_active
                                ? 'bg-emerald-500/15 text-emerald-900 hover:bg-emerald-500/25 border-emerald-300/70'
                                : 'glass-subtle text-slate-600 hover:bg-white'
                            }`}
                          >
                            {job.is_active ? (
                              <>
                                <ToggleRight className="w-4 h-4 text-emerald-600" /> Active
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="w-4 h-4 text-slate-400" /> Inactive
                              </>
                            )}
                          </button>

                          {job.is_expired && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-800 border border-amber-300/70">
                              Expired
                            </span>
                          )}
                          {job.is_flagged && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-800 border border-rose-300/70">
                              <Flag className="w-3 h-3" /> {job.flag_count}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right space-x-1 whitespace-nowrap">
                        {job.is_flagged && (
                          <button
                            type="button"
                            onClick={() => handleDismissFlags(job)}
                            disabled={busyJobId === job.id}
                            title="Dismiss Reports"
                            className="p-1.5 inline-block text-amber-600 hover:bg-amber-500/12 rounded-xl"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        )}
                        {job.is_active && (
                          <Link
                            to={`/jobs/${job.id}`}
                            target="_blank"
                            title="View Public Listing"
                            className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => requestDeleteJob(job)}
                          disabled={busyJobId === job.id}
                          title="Delete Listing"
                          className="p-1.5 inline-block text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 rounded-xl disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        busy={bulkBusy || Boolean(busyJobId)}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
