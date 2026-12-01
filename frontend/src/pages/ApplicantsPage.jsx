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
  Applied: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Shortlisted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Interview Scheduled': 'bg-violet-50 text-violet-700 border-violet-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const ApplicantsPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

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

  useEffect(() => {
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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Job Listings
      </Link>

      {/* Opportunity Overview Header */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              Candidate Pipeline
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {job?.title || 'Role Applicants'}
            </h1>
            {jobMetaParts.length > 0 && (
              <p className="text-xs text-slate-500 mt-1">{jobMetaParts.join(' • ')}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-4 py-2 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4" /> {applicants.length} Total{' '}
              {applicants.length === 1 ? 'Applicant' : 'Applicants'}
            </span>
          </div>
        </div>

        {(job?.required_skills || []).length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Role Required Skills:
            </span>
            {job.required_skills.map((skill) => (
              <SkillBadge key={skill} name={skill} variant="neutral" size="sm" />
            ))}
          </div>
        )}
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-sm border ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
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

      {/* Status Filter Tabs */}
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Applicants List */}
      {applicants.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No applications received yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Candidates who apply for this role will appear here with their full profile, skills, and resume.
          </p>
        </div>
      ) : filteredApplicants.length === 0 ? (
        <div className="p-10 text-center rounded-3xl bg-white border border-slate-200 space-y-2">
          <p className="text-sm font-semibold text-slate-700">
            No candidates with status "{statusFilter}"
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="text-xs font-semibold text-indigo-600 hover:underline"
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
              <div
                key={app.id}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-5"
              >
                {/* Candidate Header & Controls */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-bold text-slate-900">
                        {student?.full_name || 'Anonymous Student'}
                      </h3>
                      {student?.username && (
                        <span className="text-xs font-medium text-slate-400">
                          @{student.username}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          STATUS_BADGE_STYLES[app.status] || STATUS_BADGE_STYLES.Applied
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>
                          {student?.college || 'College not specified'}
                          {student?.degree ? ` • ${student.degree}` : ''}
                          {student?.graduation_year ? ` (Class of ${student.graduation_year})` : ''}
                        </span>
                      </span>

                      {student?.email ? (
                        <a
                          href={`mailto:${student.email}`}
                          className="flex items-center gap-1.5 text-indigo-600 hover:underline"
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
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{student?.location || 'Location not specified'}</span>
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
                      className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Candidate Bio */}
                {student?.bio && (
                  <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <User className="w-3.5 h-3.5" /> Candidate Bio
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">{student.bio}</p>
                  </div>
                )}

                {/* Cover Letter */}
                {app.cover_letter && (
                  <div className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-1">
                    <p className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
                      Cover Letter / Note for {job?.title || 'this role'}
                    </p>
                    <p className="text-xs text-slate-700 italic leading-relaxed">
                      "{app.cover_letter}"
                    </p>
                  </div>
                )}

                {/* Role-Specific Skill Match Breakdown */}
                {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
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
                      <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                        Missing Role Skills ({missingSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {missingSkills.length === 0 ? (
                          <span className="text-xs text-emerald-600 font-medium">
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

                {/* Full Candidate Skills Portfolio */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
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

                {/* Footer with Applied Date & Resume Link */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Applied on {new Date(app.applied_at).toLocaleDateString()}
                  </span>

                  {resumeHref ? (
                    <a
                      href={resumeHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{resume.file_name || 'View Uploaded PDF Resume'}</span>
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
