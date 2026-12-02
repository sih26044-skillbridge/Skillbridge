import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { jobService } from '../services/job.service';
import { recruiterService } from '../services/recruiter.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { useToast } from '../context/ToastContext';
import { Briefcase, Users, PlusCircle, ArrowRight, TrendingUp, Building, Award } from 'lucide-react';

export const RecruiterDashboard = () => {
  const { user } = useAuth();
  const { notify } = useToast();
  const [jobs, setJobs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecruiterData = async () => {
      try {
        setLoading(true);
        const [jobsData, analyticsData] = await Promise.all([
          jobService.getRecruiterJobs(),
          recruiterService.getAnalytics().catch(() => null),
        ]);
        setJobs(jobsData);
        setAnalytics(analyticsData);
      } catch (err) {
        console.error('Error fetching recruiter jobs:', err);
        notify('Failed to load recruiter jobs.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchRecruiterData();
  }, [notify]);

  if (loading) {
    return <LoadingSpinner text="Loading recruiter workspace..." size="lg" />;
  }

  const activeJobs = jobs.filter((j) => j.is_active);
  const totalApplicants = analytics?.summary?.total_applications ?? jobs.reduce((acc, j) => acc + (j.applications_count || 0), 0);
  const shortlistedCount = analytics?.summary?.shortlisted_or_further ?? 0;
  const avgMatchScore = analytics?.summary?.average_match_score;
  const statusBreakdown = analytics?.status_breakdown || [];
  const companyName = user?.recruiter_profile?.company_name || 'Your Company';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Recruiter Workspace
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">{companyName}</h1>
          <p className="text-sm text-slate-600">
            Publish opportunities, review verified skill profiles, and manage applicants.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/recruiter/profile"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 font-semibold text-xs sm:text-sm transition-colors"
          >
            <Building className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Company Profile
          </Link>
          <Link
            to="/recruiter/applicants"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 font-semibold text-xs sm:text-sm transition-colors"
          >
            <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            All Applicants
          </Link>
          <Link
            to="/recruiter/post-job"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient font-semibold text-xs sm:text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Post new role
          </Link>
        </div>
      </div>

      {/* Color-Coded Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Active / Total Roles</p>
            <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 mt-0.5 tabular-nums">
              {activeJobs.length} <span className="text-sm font-semibold text-slate-400">/ {jobs.length}</span>
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-900/12 dark:bg-blue-500/18 border border-blue-400/50 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Applicants</p>
            <p className="text-2xl font-bold text-blue-800 dark:text-sky-300 mt-0.5 tabular-nums">{totalApplicants}</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-300/60 text-emerald-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Shortlisted / Hired</p>
            <p className="text-2xl font-bold text-emerald-700 mt-0.5 tabular-nums">{shortlistedCount}</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/55 text-sky-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Avg. Match Score</p>
            <p className="text-2xl font-bold text-sky-700 dark:text-cyan-300 mt-0.5 tabular-nums">
              {avgMatchScore !== null && avgMatchScore !== undefined ? `${avgMatchScore}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Hiring Pipeline Breakdown */}
      {statusBreakdown.length > 0 && (
        <div className="p-5 rounded-2xl glass-panel space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-bold text-slate-900">Hiring Pipeline Breakdown</h2>
            <Link
              to="/recruiter/applicants"
              className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
            >
              Inspect all candidates <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {statusBreakdown.map((item) => (
              <div
                key={item.status}
                className="p-3 rounded-xl glass-subtle text-center space-y-0.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                  {item.status}
                </p>
                <p className="text-lg font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Opportunities</h2>
            <p className="text-xs text-slate-500">
              Select a role to inspect full candidate profiles and resumes
            </p>
          </div>

          <Link
            to="/recruiter/jobs"
            className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
          >
            Manage all listings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Briefcase className="w-9 h-9 text-cyan-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">No roles posted yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Create your first internship or job posting to start receiving matched applicants.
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
              {jobs.slice(0, 5).map((job) => (
                <div key={job.id} className="p-4 rounded-xl glass-subtle space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                      <p className="text-xs text-slate-500">
                        {job.job_type} &bull; {job.location}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 tabular-nums">
                      {job.applications_count || 0}
                    </span>
                  </div>
                  <Link
                    to={`/recruiter/jobs/${job.id}/applicants`}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl btn-gradient"
                  >
                    <Users className="w-3.5 h-3.5" /> View candidates
                  </Link>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 border-y border-white/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Role Title</th>
                    <th className="px-4 py-3">Type &amp; Location</th>
                    <th className="px-4 py-3">Required Skills</th>
                    <th className="px-4 py-3">Applicants</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60">
                  {jobs.slice(0, 5).map((job) => (
                    <tr key={job.id} className="hover:bg-white/55 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{job.title}</div>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          Posted {new Date(job.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <div className="font-medium text-cyan-800 dark:text-cyan-300">{job.job_type}</div>
                        <div className="text-slate-500">{job.location}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(job.required_skills || []).slice(0, 3).map((sk) => (
                            <SkillBadge key={sk} name={sk} variant="neutral" size="sm" />
                          ))}
                          {(job.required_skills || []).length > 3 && (
                            <span className="text-[11px] text-slate-400 self-center px-1">
                              +{(job.required_skills || []).length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 tabular-nums">
                          {job.applications_count || 0} applicants
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/recruiter/jobs/${job.id}/applicants`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl btn-gradient"
                        >
                          <Users className="w-3.5 h-3.5" /> View candidates
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
