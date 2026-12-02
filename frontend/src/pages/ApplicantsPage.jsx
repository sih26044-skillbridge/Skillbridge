import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jobService } from '../services/job.service';
import { applicationService } from '../services/application.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import {
  Users,
  GraduationCap,
  Mail,
  FileText,
  ExternalLink,
  ArrowLeft,
  MapPin,
  Briefcase,
  User,
  Calendar,
  MessageSquare,
  Send,
  X,
  Search,
  ArrowUpDown,
  Download,
  Video,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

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

const STATUS_BADGE_STYLES = {
  Applied: 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60 dark:border-cyan-500/40',
  'Under Review': 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-300/70 dark:border-amber-500/40',
  Shortlisted: 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65 dark:border-blue-500/40',
  'Interview Scheduled': 'bg-sky-500/18 text-sky-900 dark:text-cyan-200 border-sky-400/70 dark:border-cyan-400/50',
  Selected: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-300/70 dark:border-emerald-500/40',
  Rejected: 'bg-rose-500/12 text-rose-800 dark:text-rose-200 border-rose-300/70 dark:border-rose-500/40',
  Withdrawn: 'bg-slate-500/12 text-slate-700 dark:text-slate-200 border-slate-300/70 dark:border-slate-500/40',
};

const SHORTCUT_MESSAGES = {
  Rejected: [
    {
      label: 'Missing required skills',
      text: 'Thank you for applying. While your background has strengths, we need deeper hands-on experience in the core required skills for this role.',
    },
    {
      label: 'Closer profile match',
      text: 'Thank you for your interest. We decided to proceed with candidates whose experience aligns more closely with this role right now.',
    },
    {
      label: 'Position filled',
      text: 'Thank you for applying. This position has been filled for the current cycle, and we encourage you to apply for upcoming openings.',
    },
  ],
  'Interview Scheduled': [
    {
      label: 'Invite & calendar details',
      text: 'We would like to invite you for an interview! Please check your email for time slots and meeting details.',
    },
    {
      label: 'Technical round next',
      text: 'Congratulations on advancing! Our hiring team will send your technical interview schedule shortly.',
    },
  ],
  Shortlisted: [
    {
      label: 'Shortlisted for next round',
      text: 'Your skills and projects stood out—you have been shortlisted for the next review round.',
    },
    {
      label: 'Reviewing interview slots',
      text: 'Great fit for the role! Our team is finalizing interview availability and will reach out soon.',
    },
  ],
  'Under Review': [
    {
      label: 'Actively reviewing',
      text: 'We have received your application and our hiring team is actively reviewing your profile and resume.',
    },
  ],
  Selected: [
    {
      label: 'Offer details coming',
      text: 'Congratulations! You have been selected for this role. Our team will reach out shortly with offer and onboarding details.',
    },
  ],
  Applied: [
    {
      label: 'Reopened for review',
      text: 'Your application has been placed back in Applied status for fresh review.',
    },
  ],
};

const FILTER_STATUSES = ['All', ...STATUS_OPTIONS, 'Withdrawn'];

export const ApplicantsPage = () => {
  const { notify } = useToast();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('match_desc');
  const [minMatch, setMinMatch] = useState('0');

  // Status + message + interview modal state
  const [statusModalApp, setStatusModalApp] = useState(null);
  const [pendingStatus, setPendingStatus] = useState('Applied');
  const [statusNote, setStatusNote] = useState('');
  const [interviewScheduledAt, setInterviewScheduledAt] = useState('');
  const [interviewMode, setInterviewMode] = useState('Online');
  const [interviewLink, setInterviewLink] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');

  useEffect(() => {
    const fetchApplicants = async () => {
      try {
        setLoading(true);
        const res = await jobService.getJobApplicants(id);
        setData(Array.isArray(res) ? { job: null, applicants: res } : res);
      } catch (err) {
        console.error(err);
        notify('Failed to load applicant list.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchApplicants();
  }, [id, notify]);

  const toDateTimeLocal = (isoVal) => {
    if (!isoVal) return '';
    const d = new Date(isoVal);
    if (Number.isNaN(d.getTime())) return '';
    const offsetMs = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
  };

  const openStatusModal = (app, targetStatus) => {
    setStatusModalApp(app);
    setPendingStatus(targetStatus || app.status);
    setStatusNote(app.status_note || '');
    setInterviewScheduledAt(toDateTimeLocal(app.interview_details?.scheduled_at));
    setInterviewMode(app.interview_details?.mode || 'Online');
    setInterviewLink(app.interview_details?.meeting_link || '');
    setInterviewLocation(app.interview_details?.location || '');
  };

  const closeStatusModal = () => {
    setStatusModalApp(null);
    setStatusNote('');
    setInterviewScheduledAt('');
    setInterviewMode('Online');
    setInterviewLink('');
    setInterviewLocation('');
  };

  const handleConfirmStatusUpdate = async (e) => {
    e.preventDefault();
    if (!statusModalApp) return;

    const appId = statusModalApp.id;
    const interviewPayload =
      pendingStatus === 'Interview Scheduled'
        ? {
            scheduled_at: interviewScheduledAt ? new Date(interviewScheduledAt).toISOString() : null,
            mode: interviewMode || 'Online',
            meeting_link: interviewLink.trim(),
            location: interviewLocation.trim(),
          }
        : null;

    setUpdatingId(appId);
    try {
      const updated = await applicationService.updateStatus(
        appId,
        pendingStatus,
        statusNote.trim(),
        interviewPayload
      );
      notify(
        `Updated ${statusModalApp.student_details?.full_name || 'candidate'} to "${pendingStatus}"${statusNote.trim() ? ' and sent your message.' : '.'
        }`,
        'success'
      );
      setData((prev) => ({
        ...prev,
        applicants: (prev?.applicants || []).map((a) =>
          a.id === appId
            ? {
                ...a,
                status: updated?.status || pendingStatus,
                status_note: updated?.status_note ?? statusNote.trim(),
                interview_details:
                  updated?.interview_details !== undefined
                    ? updated.interview_details
                    : a.interview_details,
                status_updated_at: updated?.status_updated_at || new Date().toISOString(),
              }
            : a
        ),
      }));
      closeStatusModal();
    } catch {
      notify('Failed to update application status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Fetching candidate profiles & skill scores..." size="lg" />;
  }

  const job = data?.job;
  const applicants = data?.applicants || [];
  const minMatchNum = Number(minMatch) || 0;

  const filteredApplicants = applicants
    .filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (minMatchNum > 0 && (a.match_score ?? 0) < minMatchNum) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const s = a.student_details || {};
      const skillsText = (s.skills || []).join(' ').toLowerCase();
      return (
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.username || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.college || '').toLowerCase().includes(q) ||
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
    const headers = [
      'Name',
      'Email',
      'College',
      'Degree',
      'Location',
      'Status',
      'Match Score (%)',
      'Matched Skills',
      'Missing Skills',
      'Applied At',
    ];
    const rows = filteredApplicants.map((a) => {
      const s = a.student_details || {};
      return [
        s.full_name || 'Anonymous',
        s.email || '',
        s.college || '',
        s.degree || '',
        s.location || '',
        a.status || '',
        a.match_score ?? '',
        (a.matched_skills || []).join('; '),
        (a.missing_skills || []).join('; '),
        new Date(a.applied_at).toLocaleDateString(),
      ];
    });
    const csv = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.map(escapeCsv).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(job?.title || 'Applicants').replace(/[^a-z0-9]+/gi, '_')}_Applicants.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const jobMetaParts = [
    job?.company_name,
    job?.location,
    job?.job_type,
    job?.experience_level,
    job?.salary_range,
  ].filter(Boolean);

  const shortcutsForModal = SHORTCUT_MESSAGES[pendingStatus] || [];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        to="/recruiter/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to listings
      </Link>

      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 bg-cyan-500/12 border border-cyan-400/50 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Candidate Pipeline
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              {job?.title || 'Role Applicants'}
            </h1>
            {jobMetaParts.length > 0 && (
              <p className="text-xs text-slate-500 mt-1">{jobMetaParts.join(' • ')}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3.5 py-2 rounded-full bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 tabular-nums">
              <Users className="w-4 h-4 text-cyan-700 dark:text-cyan-300" /> {applicants.length} Total{' '}
              {applicants.length === 1 ? 'Applicant' : 'Applicants'}
            </span>
          </div>
        </div>

        {(job?.required_skills || []).length > 0 && (
          <div className="pt-3 border-t border-white/70 dark:border-cyan-500/20 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Required Skills:
            </span>
            {job.required_skills.map((skill) => (
              <SkillBadge key={skill} name={skill} variant="neutral" size="sm" />
            ))}
          </div>
        )}
      </div>

      {applicants.length > 0 && (
        <div className="space-y-3">
          <div className="glass-panel p-3.5 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by candidate name, college, email, or skill..."
                className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={minMatch}
                onChange={(e) => setMinMatch(e.target.value)}
                aria-label="Minimum skill match filter"
                className="w-full px-3 py-2 glass-input rounded-xl text-xs font-semibold"
              >
                <option value="0">Any Match %</option>
                <option value="50">50%+ Match</option>
                <option value="75">75%+ Match</option>
              </select>
            </div>

            <div className="md:col-span-2 relative">
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort candidates"
                className="w-full pl-8 pr-2.5 py-2 glass-input rounded-xl text-xs font-semibold"
              >
                <option value="match_desc">Best Match</option>
                <option value="match_asc">Lowest Match</option>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredApplicants.length === 0}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl glass-subtle hover:bg-white/85 text-xs font-semibold text-cyan-800 dark:text-cyan-200 disabled:opacity-50 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_STATUSES.map((status) => {
              const count =
                status === 'All'
                  ? applicants.length
                  : applicants.filter((a) => a.status === status).length;
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all tabular-nums ${
                    active
                      ? 'btn-gradient border-transparent'
                      : 'glass-subtle text-slate-700 hover:bg-white/85'
                  }`}
                >
                  {status} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {applicants.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Users className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No applications received yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Candidates who apply for this role will appear here with their full profile, skills, and resume.
          </p>
        </div>
      ) : filteredApplicants.length === 0 ? (
        <div className="p-10 text-center rounded-2xl glass-panel space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            No candidates match the active filters
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('All');
              setSearchQuery('');
              setMinMatch('0');
            }}
            className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
          >
            Reset filters ({applicants.length} total applicants)
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredApplicants.map((app) => {
            const student = app.student_details;
            const resume = student?.latest_resume;
            const matchedSkills = app.matched_skills || [];
            const missingSkills = app.missing_skills || [];
            const allSkills = student?.skills || [];
            const resumeHref = resume?.file_url
              ? resume.file_url.startsWith('http')
                ? resume.file_url
                : `${BACKEND_ORIGIN}${resume.file_url}`
              : null;

            return (
              <div key={app.id} className="p-5 sm:p-6 rounded-2xl glass-card space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {student?.full_name || 'Anonymous Student'}
                      </h3>
                      {student?.username && (
                        <span className="text-xs font-medium text-slate-400">
                          @{student.username}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_BADGE_STYLES[app.status] || STATUS_BADGE_STYLES.Applied
                          }`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        <span>
                          {student?.college || 'College not specified'}
                          {student?.degree ? ` • ${student.degree}` : ''}
                          {student?.graduation_year ? ` (Class of ${student.graduation_year})` : ''}
                        </span>
                      </span>

                      {student?.email ? (
                        <a
                          href={`mailto:${student.email}`}
                          className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300 hover:underline font-medium"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span>{student.email}</span>
                        </a>
                      ) : (
                        <span className="flex items-center gap-1.5 text-slate-400">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span>Email not provided</span>
                        </span>
                      )}

                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>{student?.location || 'Location not specified'}</span>
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                        <span>
                          Preferred Role: {student?.preferred_role || 'Not specified'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {app.match_score !== null && app.match_score !== undefined && (
                      <MatchScoreBadge score={app.match_score} />
                    )}

                    {app.status === 'Withdrawn' ? (
                      <span className="text-xs font-medium text-slate-500">Application withdrawn</span>
                    ) : (
                      <>
                        <select
                          aria-label={`Application status for ${student?.full_name || 'candidate'}`}
                          value={app.status}
                          disabled={updatingId === app.id}
                          onChange={(e) => openStatusModal(app, e.target.value)}
                          className="px-3 py-1.5 glass-input rounded-xl text-xs font-semibold text-slate-800"
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => openStatusModal(app, app.status)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl glass-subtle hover:bg-white/85 text-xs font-semibold text-cyan-800 dark:text-cyan-200 transition-colors"
                          title="Update status & message candidate"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          Note
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {app.status === 'Withdrawn' && (
                  <div className="p-3.5 rounded-xl bg-slate-500/8 border border-slate-300/60 dark:border-slate-500/35 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                      Withdrawn {app.withdrawn_at ? `on ${new Date(app.withdrawn_at).toLocaleString()}` : ''}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Reason: {app.withdrawal_reason === 'Other (please specify).'
                        ? `${app.withdrawal_reason} ${app.withdrawal_details || ''}`
                        : app.withdrawal_reason}
                    </p>
                  </div>
                )}

                {app.interview_details && (
                  <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/50 space-y-1">
                    <p className="text-[11px] font-semibold text-cyan-900 dark:text-cyan-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      Scheduled Interview Details
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
                      {app.interview_details.scheduled_at && (
                        <span className="font-semibold">
                          {new Date(app.interview_details.scheduled_at).toLocaleString()}
                        </span>
                      )}
                      {app.interview_details.mode && <span>Mode: {app.interview_details.mode}</span>}
                      {app.interview_details.location && (
                        <span>Location: {app.interview_details.location}</span>
                      )}
                      {app.interview_details.meeting_link && (
                        <a
                          href={app.interview_details.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-700 dark:text-cyan-300 font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          Meeting link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {app.status_note && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/40 space-y-1">
                    <p className="text-[11px] font-semibold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                      Sent Status Note to Candidate
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">{app.status_note}</p>
                  </div>
                )}

                {student?.bio && (
                  <div className="p-3.5 glass-subtle rounded-xl space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Candidate Bio
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">{student.bio}</p>
                  </div>
                )}

                {app.cover_letter && (
                  <div className="p-3.5 bg-cyan-500/10 border border-cyan-400/45 rounded-xl space-y-1">
                    <p className="text-[11px] font-semibold text-cyan-900 dark:text-cyan-200 uppercase tracking-wider">
                      Cover Letter for {job?.title || 'this role'}
                    </p>
                    <p className="text-xs text-slate-700 italic leading-relaxed">
                      "{app.cover_letter}"
                    </p>
                  </div>
                )}

                {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl glass-subtle">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                        Matched Role Skills ({matchedSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {matchedSkills.length === 0 ? (
                          <span className="text-xs text-slate-400">No required skills matched</span>
                        ) : (
                          matchedSkills.map((s) => (
                            <SkillBadge key={s} name={s} variant="matched" size="sm" />
                          ))
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-rose-800 uppercase tracking-wider">
                        Missing Role Skills ({missingSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {missingSkills.length === 0 ? (
                          <span className="text-xs text-emerald-700 font-medium">
                            All required skills matched
                          </span>
                        ) : (
                          missingSkills.map((s) => (
                            <SkillBadge key={s} name={s} variant="missing" size="sm" />
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Full Candidate Skills Portfolio ({allSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {allSkills.length === 0 ? (
                      <span className="text-xs text-slate-400">No skills listed</span>
                    ) : (
                      allSkills.map((s) => (
                        <SkillBadge key={s} name={s} variant="default" size="sm" />
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Applied on {new Date(app.applied_at).toLocaleDateString()}
                  </span>

                  {resumeHref ? (
                    <a
                      href={resumeHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold px-3 py-1.5 rounded-xl bg-cyan-500/12 border border-cyan-400/55 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-500/20 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
                      <span>{resume.file_name || 'View uploaded PDF resume'}</span>
                      <ExternalLink className="w-3 h-3 opacity-75" />
                    </a>
                  ) : resume?.file_name ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Resume on file: {resume.file_name}</span>
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">No PDF resume attached</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Status Update & Candidate Feedback Modal */}
      {statusModalApp && (
        <div className="fixed inset-0 z-50 bg-[#030817]/55 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/92 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Update Status &amp; Notify Candidate
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {statusModalApp.student_details?.full_name || 'Candidate'} &bull;{' '}
                  <span className="text-cyan-700 dark:text-cyan-300 font-medium">{job?.title || 'Role'}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeStatusModal}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmStatusUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Application Stage
                </label>
                <select
                  value={pendingStatus}
                  onChange={(e) => setPendingStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm font-semibold"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {pendingStatus === 'Rejected' && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-300/60 dark:border-rose-500/40 text-xs text-rose-900">
                  Rejection feedback is sent directly to the student&apos;s notifications and
                  applications view so they understand what to improve.
                </div>
              )}

              {pendingStatus === 'Interview Scheduled' && (
                <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/50 space-y-3">
                  <p className="text-[11px] font-semibold text-cyan-900 dark:text-cyan-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    Interview Schedule Details (Optional)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={interviewScheduledAt}
                        onChange={(e) => setInterviewScheduledAt(e.target.value)}
                        className="w-full px-3 py-2 glass-input rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Interview Mode
                      </label>
                      <select
                        value={interviewMode}
                        onChange={(e) => setInterviewMode(e.target.value)}
                        className="w-full px-3 py-2 glass-input rounded-xl text-xs font-semibold"
                      >
                        <option value="Online">Online (Video Call)</option>
                        <option value="In-person">In-person</option>
                        <option value="Phone">Phone Call</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Meeting Link
                      </label>
                      <input
                        type="url"
                        value={interviewLink}
                        onChange={(e) => setInterviewLink(e.target.value)}
                        placeholder="https://meet.google.com/..."
                        className="w-full px-3 py-2 glass-input rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Venue / Office Address
                      </label>
                      <input
                        type="text"
                        value={interviewLocation}
                        onChange={(e) => setInterviewLocation(e.target.value)}
                        placeholder="Optional if Online"
                        className="w-full px-3 py-2 glass-input rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* One-Click Shortcut Messages */}
              {shortcutsForModal.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Quick Shortcut Messages (Click to Fill)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {shortcutsForModal.map((shortcut) => {
                      const isSelected = statusNote.trim() === shortcut.text;
                      return (
                        <button
                          key={shortcut.label}
                          type="button"
                          onClick={() => setStatusNote(shortcut.text)}
                          title={shortcut.text}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${isSelected
                            ? 'bg-cyan-600 text-white border-cyan-500 shadow-xs'
                            : 'bg-cyan-500/12 border-cyan-400/55 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-500/22'
                            }`}
                        >
                          + {shortcut.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {pendingStatus === 'Rejected'
                      ? 'Rejection reason / feedback to student'
                      : 'Message / details to student (optional)'}
                  </label>
                  {statusNote && (
                    <button
                      type="button"
                      onClick={() => setStatusNote('')}
                      className="text-[11px] text-slate-500 hover:text-rose-600 font-medium"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder={
                    pendingStatus === 'Rejected'
                      ? 'Share a brief reason, missing skill notes, or next steps...'
                      : 'Add interview instructions, feedback, or a quick update for the student...'
                  }
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeStatusModal}
                  className="px-4 py-2 rounded-xl glass-subtle text-slate-700 font-semibold text-sm hover:bg-white/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingId === statusModalApp.id}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {updatingId === statusModalApp.id ? 'Sending...' : 'Update & notify student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
