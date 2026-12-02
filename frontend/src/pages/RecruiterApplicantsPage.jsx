import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { recruiterService } from '../services/recruiter.service';
import { applicationService } from '../services/application.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { useToast } from '../context/ToastContext';
import {
  Users,
  Search,
  Briefcase,
  Mail,
  GraduationCap,
  MapPin,
  FileText,
  ExternalLink,
  Calendar,
  Download,
  ArrowUpDown,
  MessageSquare,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

const STATUS_OPTIONS = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

const FILTER_STATUSES = ['All', ...STATUS_OPTIONS, 'Withdrawn'];

const STATUS_BADGE_STYLES = {
  Applied: 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60',
  'Under Review': 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-300/70',
  Shortlisted: 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65',
  'Interview Scheduled': 'bg-sky-500/18 text-sky-900 dark:text-cyan-200 border-sky-400/70',
  Selected: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-300/70',
  Rejected: 'bg-rose-500/12 text-rose-800 dark:text-rose-200 border-rose-300/70',
  Withdrawn: 'bg-slate-500/12 text-slate-700 dark:text-slate-200 border-slate-300/70',
};

export const RecruiterApplicantsPage = () => {
  const { notify } = useToast();
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [jobFilter, setJobFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('match_desc');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const data = await recruiterService.getAllApplicants();
        setJobs(data.jobs || []);
        setApplicants(data.applicants || []);
      } catch (err) {
        console.error(err);
        notify('Failed to load recruiter applicants.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [notify]);

  const handleQuickStatusChange = async (app, nextStatus) => {
    if (app.status === 'Withdrawn') return;
    setUpdatingId(app.id);
    try {
      const updated = await applicationService.updateStatus(app.id, nextStatus, app.status_note || '');
      setApplicants((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? {
                ...item,
                status: updated?.status || nextStatus,
                status_updated_at: updated?.status_updated_at || new Date().toISOString(),
              }
            : item
        )
      );
      notify(`Updated ${app.student_details?.full_name || 'candidate'} to "${nextStatus}".`, 'success');
    } catch {
      notify('Failed to update application status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = applicants
    .filter((app) => {
      if (jobFilter !== 'All' && app.job_id !== jobFilter) return false;
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const s = app.student_details || {};
      const skillsText = (s.skills || []).join(' ').toLowerCase();
      return (
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.college || '').toLowerCase().includes(q) ||
        (app.job_title || '').toLowerCase().includes(q) ||
        skillsText.includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'match_desc') return (b.match_score ?? -1) - (a.match_score ?? -1);
      if (sortBy === 'match_asc') return (a.match_score ?? 999) - (b.match_score ?? 999);
      if (sortBy === 'oldest') return new Date(a.applied_at) - new Date(b.applied_at);
      return new Date(b.applied_at) - new Date(a.applied_at);
    });

  const handleExportCsv = () => {
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Candidate', 'Email', 'College', 'Role', 'Status', 'Match Score (%)', 'Matched Skills', 'Applied Date'];
    const rows = filtered.map((a) => [
      a.student_details?.full_name || 'Anonymous',
      a.student_details?.email || '',
      a.student_details?.college || '',
      a.job_title || '',
      a.status || '',
      a.match_score ?? '',
      (a.matched_skills || []).join('; '),
      new Date(a.applied_at).toLocaleDateString(),
    ]);
    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SkillBridge_Applicants.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <LoadingSpinner text="Loading all candidate applications..." size="lg" />;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Cross-Role Pipeline
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">All Applicants</h1>
          <p className="text-sm text-slate-600">
            Review, search, and rank candidates across all your open and paused roles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3.5 py-2 rounded-full bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums">
            <Users className="w-4 h-4 text-cyan-700 dark:text-cyan-300" />
            {filtered.length} of {applicants.length} shown
          </span>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle hover:bg-white/85 text-xs font-semibold text-cyan-800 dark:text-cyan-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="glass-panel p-4 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate, college, skill, or role..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="w-full px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="All">All Roles ({jobs.length})</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} {!j.is_active ? '(Paused)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            {FILTER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 relative">
          <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full pl-8 pr-2.5 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="match_desc">Best Match</option>
            <option value="match_asc">Lowest Match</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Users className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No matching applicants</h3>
          <p className="text-xs text-slate-500">
            Adjust your search or filters, or post new roles to attract matched talent.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const student = app.student_details;
            const resume = student?.latest_resume;
            const resumeHref = resume?.file_url
              ? resume.file_url.startsWith('http')
                ? resume.file_url
                : `${BACKEND_ORIGIN}${resume.file_url}`
              : null;

            return (
              <div key={app.id} className="p-5 rounded-2xl glass-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900">
                        {student?.full_name || 'Anonymous Student'}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          STATUS_BADGE_STYLES[app.status] || STATUS_BADGE_STYLES.Applied
                        }`}
                      >
                        {app.status}
                      </span>
                      <Link
                        to={`/recruiter/jobs/${app.job_id}/applicants`}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-900/10 dark:bg-blue-500/18 text-blue-900 dark:text-sky-200 border border-blue-400/45 hover:underline"
                      >
                        <Briefcase className="w-3 h-3" /> {app.job_title}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        {student?.college || 'College not specified'}
                      </span>
                      {student?.email && (
                        <a
                          href={`mailto:${student.email}`}
                          className="flex items-center gap-1 text-cyan-700 dark:text-cyan-300 hover:underline font-medium"
                        >
                          <Mail className="w-3.5 h-3.5" /> {student.email}
                        </a>
                      )}
                      {student?.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          {student.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {app.match_score !== null && app.match_score !== undefined && (
                      <MatchScoreBadge score={app.match_score} />
                    )}
                    <select
                      value={app.status}
                      disabled={updatingId === app.id || app.status === 'Withdrawn'}
                      onChange={(e) => handleQuickStatusChange(app, e.target.value)}
                      className="px-3 py-1.5 glass-input rounded-xl text-xs font-semibold disabled:opacity-60"
                    >
                      {app.status === 'Withdrawn' && <option value="Withdrawn">Withdrawn</option>}
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(app.matched_skills?.length > 0 || app.missing_skills?.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 text-xs pt-1">
                    {(app.matched_skills || []).map((s) => (
                      <SkillBadge key={`m-${s}`} name={s} variant="matched" size="sm" />
                    ))}
                    {(app.missing_skills || []).map((s) => (
                      <SkillBadge key={`x-${s}`} name={s} variant="missing" size="sm" />
                    ))}
                  </div>
                )}

                {app.status_note && (
                  <p className="text-xs text-slate-600 flex items-start gap-1.5 p-2.5 rounded-xl glass-subtle">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{app.status_note}</span>
                  </p>
                )}

                <div className="pt-2.5 border-t border-white/70 dark:border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    Applied {new Date(app.applied_at).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-3">
                    {resumeHref && (
                      <a
                        href={resumeHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" /> Resume <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <Link
                      to={`/recruiter/jobs/${app.job_id}/applicants`}
                      className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                    >
                      Open role pipeline &amp; feedback &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

