import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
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
} from 'lucide-react';

export const AdminJobsPage = () => {
  const { notify } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyJobId, setBusyJobId] = useState(null);

  const loadJobs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminService.getAllJobs(
        statusFilter !== 'all' ? { status: statusFilter } : {}
      );
      setJobs(data || []);
    } catch (err) {
      console.error('Failed to load jobs:', err);
      notify('Failed to load job postings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, notify]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleToggleActive = async (job) => {
    setBusyJobId(job.id);
    try {
      const res = await adminService.toggleJobActive(job.id);
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, is_active: res.is_active } : j))
      );
      notify(res.message, 'success');
    } catch {
      notify('Failed to toggle job status.', 'error');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleDelete = async (job) => {
    if (!window.confirm(`Delete job "${job.title}" (${job.company_name})? All its applications will also be removed.`)) {
      return;
    }
    setBusyJobId(job.id);
    try {
      const res = await adminService.deleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      notify(res.message || 'Job posting deleted.', 'success');
    } catch {
      notify('Failed to delete job posting.', 'error');
    } finally {
      setBusyJobId(null);
    }
  };

  const filteredJobs = jobs.filter((j) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (j.title || '').toLowerCase().includes(q) ||
      (j.company_name || '').toLowerCase().includes(q) ||
      (j.location || '').toLowerCase().includes(q) ||
      (j.required_skills || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  const activeCount = jobs.filter((j) => j.is_active).length;
  const inactiveCount = jobs.length - activeCount;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Job Moderation</h1>
          <p className="text-sm text-slate-600">
            Inspect active and inactive postings across all organizations, activate/pause, or remove listings.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums shrink-0">
          {jobs.length} listings ({activeCount} active &bull; {inactiveCount} inactive)
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search role, company, location, or skill..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Listings' },
            { id: 'active', label: 'Active Only' },
            { id: 'inactive', label: 'Inactive Only' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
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

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <Briefcase className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No job postings found</p>
          <p className="text-xs text-slate-500">Adjust your search or status filter.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filteredJobs.map((job) => (
              <div key={job.id} className="p-4 rounded-2xl glass-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {job.company_name} &bull; {job.location}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      job.is_active
                        ? 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70'
                        : 'bg-slate-500/12 text-slate-600 border-slate-300/70'
                    }`}
                  >
                    {job.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/70 dark:border-cyan-500/20">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {job.applications_count || 0} applications
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(job)}
                      disabled={busyJobId === job.id}
                      className="p-2 rounded-xl glass-subtle text-cyan-700 dark:text-cyan-300"
                      title={job.is_active ? 'Deactivate' : 'Activate'}
                    >
                      {job.is_active ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                    </button>
                    {job.is_active && (
                      <Link
                        to={`/jobs/${job.id}`}
                        target="_blank"
                        className="p-2 rounded-xl text-cyan-700 dark:text-cyan-300"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(job)}
                      disabled={busyJobId === job.id}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                      title="Delete Listing"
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
                    <th className="px-6 py-3.5">Role &amp; Organization</th>
                    <th className="px-6 py-3.5">Skills</th>
                    <th className="px-6 py-3.5">Applicants</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{job.title}</div>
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
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(job.required_skills || []).slice(0, 4).map((s) => (
                            <SkillBadge key={s} name={s} variant="neutral" size="sm" />
                          ))}
                          {(job.required_skills || []).length > 4 && (
                            <span className="text-[11px] text-slate-400 self-center px-1">
                              +{job.required_skills.length - 4}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-cyan-800 dark:text-cyan-200 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> {job.applications_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4">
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
                      </td>
                      <td className="px-6 py-4 text-right space-x-1 whitespace-nowrap">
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
                          onClick={() => handleDelete(job)}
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
        </>
      )}
    </div>
  );
};

