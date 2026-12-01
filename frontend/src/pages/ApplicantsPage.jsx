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
  CheckCircle,
  AlertCircle,
  MapPin,
  Briefcase,
  User,
  Calendar,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

const STATUS_OPTIONS = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'];

const STATUS_BADGE_STYLES = {
  Applied: 'bg-sky-500/12 text-sky-800 border-sky-300/65',
  'Under Review': 'bg-amber-500/15 text-amber-900 border-amber-300/70',
  Shortlisted: 'bg-indigo-500/15 text-indigo-800 border-indigo-300/70',
  'Interview Scheduled': 'bg-violet-500/15 text-violet-900 border-violet-300/70',
  Selected: 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70',
  Rejected: 'bg-rose-500/12 text-rose-800 border-rose-300/70',
};

export const ApplicantsPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    const fetchApplicants = async () => {
      try {
        setLoading(true);
        const res = await jobService.getJobApplicants(id);
        setData(Array.isArray(res) ? { job: null, applicants: res } : res);
      } catch (err) {
        console.error(err);
        setNotification({ type: 'error', message: 'Failed to load applicant list.' });
      } finally {
        setLoading(false);
      }
    };

    fetchApplicants();
  }, [id]);

  const handleStatusChange = async (appId, newStatus) => {
    setUpdatingId(appId);
    setNotification(null);

    try {
      await applicationService.updateStatus(appId, newStatus);
      setNotification({
        type: 'success',
        message: `Candidate status updated to "${newStatus}".`,
      });
      setData((prev) => ({
        ...prev,
        applicants: (prev?.applicants || []).map((a) =>
          a.id === appId ? { ...a, status: newStatus } : a
        ),
      }));
    } catch {
      setNotification({ type: 'error', message: 'Failed to update application status.' });
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Fetching candidate profiles & skill scores..." size="lg" />;
  }

  const job = data?.job;
  const applicants = data?.applicants || [];
  const filteredApplicants =
    statusFilter === 'All'
      ? applicants
      : applicants.filter((a) => a.status === statusFilter);

  const jobMetaParts = [
    job?.company_name,
    job?.location,
    job?.job_type,
    job?.experience_level,
    job?.salary_range,
  ].filter(Boolean);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        to="/recruiter/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to listings
      </Link>

      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-teal-600 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-semibold text-teal-800 bg-teal-500/12 border border-teal-300/60 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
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
            <span className="px-3.5 py-2 rounded-full bg-teal-500/15 text-teal-900 border border-teal-300/70 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 tabular-nums">
              <Users className="w-4 h-4 text-teal-700" /> {applicants.length} Total{' '}
              {applicants.length === 1 ? 'Applicant' : 'Applicants'}
            </span>
          </div>
        </div>

        {(job?.required_skills || []).length > 0 && (
          <div className="pt-3 border-t border-white/70 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Required Skills:
            </span>
            {job.required_skills.map((skill) => (
              <SkillBadge key={skill} name={skill} variant="neutral" size="sm" />
            ))}
          </div>
        )}
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl backdrop-blur-md flex items-center gap-3 text-sm border ${notification.type === 'success'
            ? 'bg-emerald-500/12 text-emerald-900 border-emerald-300/70'
            : 'bg-rose-500/12 text-rose-900 border-rose-300/70'
            }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {applicants.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...STATUS_OPTIONS].map((status) => {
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all tabular-nums ${active
                  ? 'btn-gradient border-transparent'
                  : 'glass-subtle text-slate-700 hover:bg-white/85'
                  }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>
      )}

      {applicants.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Users className="w-10 h-10 text-teal-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No applications received yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Candidates who apply for this role will appear here with their full profile, skills, and resume.
          </p>
        </div>
      ) : filteredApplicants.length === 0 ? (
        <div className="p-10 text-center rounded-2xl glass-panel space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            No candidates with status "{statusFilter}"
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Show all {applicants.length} applicants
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
                        <GraduationCap className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>
                          {student?.college || 'College not specified'}
                          {student?.degree ? ` • ${student.degree}` : ''}
                          {student?.graduation_year ? ` (Class of ${student.graduation_year})` : ''}
                        </span>
                      </span>

                      {student?.email ? (
                        <a
                          href={`mailto:${student.email}`}
                          className="flex items-center gap-1.5 text-blue-700 hover:underline font-medium"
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
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>{student?.location || 'Location not specified'}</span>
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>
                          Preferred Role: {student?.preferred_role || 'Not specified'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {app.match_score !== null && app.match_score !== undefined && (
                      <MatchScoreBadge score={app.match_score} />
                    )}

                    <select
                      aria-label={`Application status for ${student?.full_name || 'candidate'}`}
                      value={app.status}
                      disabled={updatingId === app.id}
                      onChange={(e) => handleStatusChange(app.id, e.target.value)}
                      className="px-3 py-1.5 glass-input rounded-xl text-xs font-semibold text-slate-800"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {student?.bio && (
                  <div className="p-3.5 glass-subtle rounded-xl space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-sky-600" /> Candidate Bio
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">{student.bio}</p>
                  </div>
                )}

                {app.cover_letter && (
                  <div className="p-3.5 bg-sky-500/8 border border-sky-300/55 rounded-xl space-y-1">
                    <p className="text-[11px] font-semibold text-sky-900 uppercase tracking-wider">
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
                      className="inline-flex items-center gap-1.5 font-semibold px-3 py-1.5 rounded-xl bg-sky-500/12 border border-sky-300/60 text-sky-900 hover:bg-sky-500/20 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-700" />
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
    </div>
  );
};
