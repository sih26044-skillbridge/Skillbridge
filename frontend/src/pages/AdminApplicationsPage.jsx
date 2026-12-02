import React, { useState, useEffect } from 'react';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import { ClipboardList, Search, MessageSquare } from 'lucide-react';

const STATUS_OPTIONS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
];

const STATUS_BADGE = {
  Applied: 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60',
  'Under Review': 'bg-amber-500/15 text-amber-900 border-amber-300/70',
  Shortlisted: 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65',
  'Interview Scheduled': 'bg-sky-500/18 text-sky-900 dark:text-cyan-200 border-sky-400/70',
  Selected: 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70',
  Rejected: 'bg-rose-500/12 text-rose-800 border-rose-300/70',
  Withdrawn: 'bg-slate-500/12 text-slate-700 border-slate-300/70',
};

export const AdminApplicationsPage = () => {
  const { notify } = useToast();
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    adminService
      .getApplications({
        status: statusFilter !== 'All' ? statusFilter : undefined,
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
        setApplications(items);
        setPagination(res.pagination || null);
      })
      .catch((err) => {
        console.error('Failed to load platform applications:', err);
        if (active) notify('Failed to load applications.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, searchQuery, sortBy, dateFrom, dateTo, page, notify]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">All Applications</h1>
          <p className="text-sm text-slate-600">
            Audit candidate applications, recruiter updates, and hiring stages across the platform.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums shrink-0">
          {pagination ? pagination.total : applications.length} applications
        </div>
      </div>

      {/* Search & Status Tabs */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search student, email, job title, or company..."
              className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
            >
              <option value="newest">Sort: Newest Applied</option>
              <option value="oldest">Sort: Oldest Applied</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Applied from date"
              className="px-2.5 py-1.5 glass-input rounded-xl text-xs"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Applied to date"
              className="px-2.5 py-1.5 glass-input rounded-xl text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${statusFilter === st
                ? 'btn-gradient border-transparent'
                : 'glass-subtle text-slate-700 hover:bg-white/85'
                }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : applications.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <ClipboardList className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No applications found</p>
        </div>
      ) : (
        <>
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-6 py-3.5">Role &amp; Company</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Applied</th>
                    <th className="px-6 py-3.5">Recruiter Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors align-top">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{app.student_name}</div>
                        <div className="text-xs text-slate-500">{app.student_email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{app.job_title}</div>
                        <div className="text-xs text-slate-500">{app.company_name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            STATUS_BADGE[app.status] || STATUS_BADGE.Applied
                          }`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 max-w-xs">
                        {app.status_note ? (
                          <span className="inline-flex items-start gap-1">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <span>{app.status_note}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">&mdash;</span>
                        )}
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
    </div>
  );
};
