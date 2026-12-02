import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { jobService } from '../services/job.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { CompanyDetailsModal } from '../components/CompanyDetailsModal';
import { BookmarkButton } from '../components/BookmarkButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Search,
  MapPin,
  Briefcase,
  Building,
  ArrowRight,
  RotateCcw,
  Tag,
  Bookmark,
} from 'lucide-react';

export const JobListingPage = () => {
  const { isStudent } = useAuth();
  const { notify } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [skill, setSkill] = useState('');
  const [selectedCompanyJob, setSelectedCompanyJob] = useState(null);

  const fetchJobs = async (overrides = {}) => {
    try {
      setLoading(true);
      const qSearch = overrides.search !== undefined ? overrides.search : search;
      const qLoc = overrides.location !== undefined ? overrides.location : location;
      const qType = overrides.jobType !== undefined ? overrides.jobType : jobType;
      const qSkill = overrides.skill !== undefined ? overrides.skill : skill;

      const params = {};
      if (qSearch.trim()) params.search = qSearch.trim();
      if (qLoc.trim()) params.location = qLoc.trim();
      if (qType) params.job_type = qType;
      if (qSkill.trim()) params.skill = qSkill.trim();

      const data = await jobService.getJobs(params);
      setJobs(data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      notify('Failed to load job listings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [jobType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleResetFilters = () => {
    setSearch('');
    setLocation('');
    setJobType('');
    setSkill('');
    fetchJobs({ search: '', location: '', jobType: '', skill: '' });
  };

  const typeBadgeStyle = (type) => {
    if (type === 'Internship') return 'bg-cyan-500/14 text-cyan-900 dark:text-cyan-200 border-cyan-400/55';
    if (type === 'Full-time') return 'bg-blue-900/12 dark:bg-blue-500/18 text-blue-900 dark:text-sky-200 border-blue-400/50';
    if (type === 'Remote') return 'bg-sky-500/14 text-sky-900 dark:text-sky-200 border-sky-400/55';
    return 'bg-amber-500/14 text-amber-900 border-amber-400/55';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Open Roles &amp; Internships</h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse verified opportunities across engineering, data, and product teams.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isStudent && (
            <Link
              to="/student/saved-jobs"
              className="inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3 py-2 text-xs font-semibold text-cyan-800 transition-colors hover:bg-white/85 dark:text-cyan-200"
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved Jobs
            </Link>
          )}
          {!loading && (
            <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-200 px-3 py-1 rounded-full bg-cyan-500/12 border border-cyan-400/50 tabular-nums">
              {jobs.length} {jobs.length === 1 ? 'role' : 'roles'} found
            </span>
          )}
        </div>
      </div>

      <div className="p-4 rounded-2xl glass-panel">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Role or company..."
              className="w-full pl-9 pr-3 py-2 glass-input rounded-xl text-sm"
            />
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or remote..."
              className="w-full pl-9 pr-3 py-2 glass-input rounded-xl text-sm"
            />
          </div>

          <div className="relative">
            <Tag className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="Skill (e.g. Python)..."
              className="w-full pl-9 pr-3 py-2 glass-input rounded-xl text-sm"
            />
          </div>

          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="w-full px-3 py-2 glass-input rounded-xl text-sm"
          >
            <option value="">All types</option>
            <option value="Internship">Internship</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Remote">Remote</option>
            <option value="Contract">Contract</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 btn-gradient rounded-xl text-sm font-semibold"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filters"
              className="px-3 py-2 glass-subtle hover:bg-white/85 rounded-xl text-slate-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading open roles..." />
      ) : jobs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Briefcase className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No matching roles found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Adjust your search filters or reset them to view all open positions.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 rounded-xl glass-subtle hover:bg-white text-slate-800 text-xs font-semibold"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="p-5 rounded-2xl glass-card glass-card-interactive flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${typeBadgeStyle(job.job_type)}`}>
                    {job.job_type}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 tabular-nums">
                      {new Date(job.created_at).toLocaleDateString()}
                    </span>
                    <BookmarkButton jobId={job.id} />
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900 line-clamp-1">
                    <Link to={`/jobs/${job.id}`} className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                      {job.title}
                    </Link>
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCompanyJob(job)}
                      title="View company details"
                      className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-300 underline decoration-cyan-500/35 underline-offset-2 transition-colors cursor-pointer"
                    >
                      <Building className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      {job.company_name}
                    </button>
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      {job.location}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                {(job.required_skills || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.required_skills.slice(0, 4).map((skillName) => (
                      <SkillBadge key={skillName} name={skillName} variant="neutral" size="sm" />
                    ))}
                    {job.required_skills.length > 4 && (
                      <span className="text-[11px] text-slate-500 self-center px-1">
                        +{job.required_skills.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/75 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-800 bg-emerald-500/10 border border-emerald-400/45 px-2.5 py-0.5 rounded-full truncate">
                  {job.salary_range || 'Competitive'}
                </span>
                <Link
                  to={`/jobs/${job.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl btn-gradient shrink-0"
                >
                  View role <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <CompanyDetailsModal
        job={selectedCompanyJob}
        onClose={() => setSelectedCompanyJob(null)}
      />
    </div>
  );
};
