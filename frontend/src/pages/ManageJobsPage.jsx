import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { jobService } from '../services/job.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import {
  Briefcase,
  Users,
  PlusCircle,
  Trash2,
  ExternalLink,
  Pencil,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const ManageJobsPage = () => {
  const { notify } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const data = await jobService.getRecruiterJobs();
      setJobs(data);
    } catch (err) {
      console.error(err);
      notify('Failed to load recruiter listings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleToggleActive = async (job) => {
    setTogglingId(job.id);
    try {
      const updated = await jobService.updateJob(job.id, { is_active: !job.is_active });
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, is_active: updated.is_active } : j))
      );
      notify(
        `"${job.title}" is now ${updated.is_active ? 'active' : 'paused'}.`,
        'success'
      );
    } catch {
      notify('Failed to update listing status.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (jobId, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) {
      return;
    }

    try {
      await jobService.deleteJob(jobId);
      notify(`Job "${title}" deleted.`, 'success');
      setJobs(jobs.filter((j) => j.id !== jobId));
    } catch {
      notify('Failed to delete job posting.', 'error');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading your listings..." size="lg" />;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Job Postings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Review candidate pools, inspect public listings, or remove postings.
          </p>
        </div>

        <Link
          to="/recruiter/post-job"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient font-semibold text-xs sm:text-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Post new role
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Briefcase className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No jobs posted yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Create an internship or full-time posting to begin receiving applications.
          </p>
          <Link
            to="/recruiter/post-job"
            className="inline-block px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
          >
            Post a role
          </Link>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {jobs.map((job) => (
              <div key={job.id} className="p-4 rounded-2xl glass-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          job.is_active
                            ? 'bg-emerald-500/15 text-emerald-800 border-emerald-300/70'
                            : 'bg-slate-500/12 text-slate-600 border-slate-300/70'
                        }`}
                      >
                        {job.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="text-cyan-700 dark:text-cyan-300 font-semibold">{job.job_type}</span> &bull; {job.location}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(job.created_at).toLocaleDateString()}
                  </span>
                </div>

                {(job.required_skills || []).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {job.required_skills.map((s) => (
                      <SkillBadge key={s} name={s} variant="neutral" size="sm" />
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-white/70 dark:border-cyan-500/20 gap-2">
                  <Link
                    to={`/recruiter/jobs/${job.id}/applicants`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60"
                  >
                    <Users className="w-3.5 h-3.5" />
                    {job.applications_count || 0} Candidates
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(job)}
                      disabled={togglingId === job.id}
                      title={job.is_active ? 'Pause Listing' : 'Activate Listing'}
                      className="p-2 text-slate-600 hover:text-cyan-700 hover:bg-cyan-500/12 rounded-xl disabled:opacity-50"
                    >
                      {job.is_active ? (
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ToggleLeft className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <Link
                      to={`/recruiter/jobs/${job.id}/edit`}
                      title="Edit Job"
                      className="p-2 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <Link
                      to={`/jobs/${job.id}`}
                      target="_blank"
                      title="View Public Listing"
                      className="p-2 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(job.id, job.title)}
                      title="Delete Job"
                      className="p-2 text-rose-600 hover:bg-rose-500/10 rounded-xl"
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
                <thead className="bg-white/55 border-b border-white/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Title &amp; Type</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Location</th>
                    <th className="px-6 py-3.5">Required Skills</th>
                    <th className="px-6 py-3.5">Applicants</th>
                    <th className="px-6 py-3.5">Posted</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-white/55 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{job.title}</div>
                        <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 uppercase">
                          {job.job_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(job)}
                          disabled={togglingId === job.id}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                            job.is_active
                              ? 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70 hover:bg-emerald-500/25'
                              : 'glass-subtle text-slate-600 hover:bg-white'
                          }`}
                        >
                          {job.is_active ? (
                            <>
                              <ToggleRight className="w-3.5 h-3.5 text-emerald-600" />
                              Active
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-3.5 h-3.5 text-slate-400" />
                              Paused
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">{job.location}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(job.required_skills || []).map((s) => (
                            <SkillBadge key={s} name={s} variant="neutral" size="sm" />
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          to={`/recruiter/jobs/${job.id}/applicants`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-500/25 border border-cyan-400/60 transition-colors tabular-nums"
                        >
                          <Users className="w-3.5 h-3.5" />
                          {job.applications_count || 0} Candidates
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(job.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right space-x-1 whitespace-nowrap">
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          title="Edit Job"
                          className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:text-cyan-800 rounded-xl hover:bg-cyan-500/12"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/jobs/${job.id}`}
                          target="_blank"
                          title="View Public Listing"
                          className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:text-cyan-800 rounded-xl hover:bg-cyan-500/12"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(job.id, job.title)}
                          title="Delete Job"
                          className="p-1.5 inline-block text-rose-500 hover:text-rose-700 rounded-xl hover:bg-rose-500/10"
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
