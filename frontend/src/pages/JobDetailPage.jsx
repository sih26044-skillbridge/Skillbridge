import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jobService } from '../services/job.service';
import { applicationService } from '../services/application.service';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { CompanyDetailsModal } from '../components/CompanyDetailsModal';
import { BookmarkButton } from '../components/BookmarkButton';
import { useSavedJobs } from '../context/SavedJobsContext';
import { useToast } from '../context/ToastContext';
import {
  Building,
  MapPin,
  Send,
  ExternalLink,
  ArrowLeft,
  Check,
  Banknote,
  X,
  Download,
  Flag,
} from 'lucide-react';

export const JobDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated, isStudent } = useAuth();
  const { notify } = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading info');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const { refreshSavedJobs } = useSavedJobs();

  const fetchJob = async () => {
    try {
      setLoading(true);
      const data = await jobService.getJob(id);
      const deadline = data.application_deadline ? new Date(data.application_deadline) : null;
      setJob({
        ...data,
        can_apply: data.is_active !== false && (!deadline || deadline.getTime() > Date.now()),
      });
    } catch (err) {
      console.error(err);
      notify('Failed to load job details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [id]);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const pdfBlob = await jobService.downloadJobPdf(id);
      const downloadUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      const safeTitle = (job.title || 'job-profile')
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();

      link.href = downloadUrl;
      link.download = `${safeTitle || 'job-profile'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error(err);
      notify('Failed to download the job profile.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      await applicationService.applyJob(job.id, coverLetter);
      notify('Application submitted. Track status updates in My Applications.', 'success');
      setShowApplyModal(false);
      await fetchJob();
      refreshSavedJobs().catch((error) => console.error('Failed to refresh saved jobs:', error));
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to submit application.';
      notify(msg, 'error');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading role details..." size="lg" />;
  }

  if (!job) {
    return (
      <div className="text-center py-12 space-y-3">
        <h2 className="text-xl font-bold text-slate-900">Role not found</h2>
        <Link to="/jobs" className="text-sm font-semibold text-blue-700 hover:underline">
          Back to open roles
        </Link>
      </div>
    );
  }

  const matchAnalysis = job.match_analysis;
  const hasApplied = job.has_applied;
  const applicationStatus = job.application_status;
  const applicationNote = job.application_note;
  const canApply = job.can_apply;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to open roles
        </Link>
        <div className="flex items-center gap-2">
          <BookmarkButton jobId={job.id} />
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient text-sm font-semibold disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {downloadingPdf ? 'Preparing PDF...' : 'Download job profile'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 glass-panel p-6 sm:p-8 rounded-2xl space-y-6 border-t-2 border-t-cyan-400/80">
          <div className="space-y-3 pb-6 border-b border-white/75">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/14 text-cyan-900 dark:text-cyan-200 border border-cyan-400/55">
                {job.job_type}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/10 dark:bg-blue-500/16 text-blue-900 dark:text-sky-200 border border-blue-400/45">
                {job.experience_level}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{job.title}</h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <button
                type="button"
                onClick={() => setShowCompanyModal(true)}
                title="View company details"
                className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-300 underline decoration-cyan-500/40 underline-offset-4 transition-colors cursor-pointer"
              >
                <Building className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                {job.company_name}
              </button>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                {job.location}
              </span>
              {job.salary_range && (
                <span className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  {job.salary_range}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">About the role</h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {job.description}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/75">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Required Technical Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {(job.required_skills || []).map((skillName) => (
                <SkillBadge key={skillName} name={skillName} variant="default" size="md" />
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
            {hasApplied ? (
              <div className="space-y-2.5">
                <span className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-900 border border-emerald-300/75 dark:border-emerald-500/40 text-sm font-semibold">
                  <Check className="w-4 h-4 text-emerald-600" /> Application submitted
                </span>
                <p className="text-xs text-center text-slate-500">
                  Status: <span className="font-semibold text-blue-700">{applicationStatus}</span>
                </p>
                <Link
                  to="/student/applications"
                  className="block text-center text-xs font-semibold text-cyan-800 hover:underline dark:text-cyan-300"
                >
                  View application status
                </Link>
                {applicationNote && (
                  <div className="p-3 rounded-xl glass-subtle text-xs text-slate-700 space-y-1">
                    <p className="font-semibold text-amber-800 text-[11px] uppercase tracking-wider">
                      Recruiter Feedback
                    </p>
                    <p className="leading-relaxed">{applicationNote}</p>
                  </div>
                )}
              </div>
            ) : !canApply ? (
              <p className="rounded-xl border border-amber-300/60 bg-amber-500/10 px-3 py-2.5 text-center text-xs font-medium text-amber-900 dark:text-amber-200">
                {job.is_active === false
                  ? 'This job is no longer accepting applications.'
                  : 'The application deadline has passed.'}
              </p>
            ) : isStudent ? (
              <button
                type="button"
                onClick={() => setShowApplyModal(true)}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-gradient font-semibold text-sm"
              >
                <Send className="w-4 h-4" /> Apply for this role
              </button>
            ) : !isAuthenticated ? (
              <Link
                to="/login"
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-gradient font-semibold text-sm"
              >
                Sign in to apply
              </Link>
            ) : (
              <p className="text-xs text-slate-500 text-center">
                Applications can be submitted from a student account.
              </p>
            )}

            {job.external_url && canApply && (
              <a
                href={job.external_url}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-700 hover:text-blue-700 glass-subtle rounded-xl hover:bg-white/85 transition-colors"
              >
                External application link <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors"
              >
                <Flag className="w-3.5 h-3.5" /> Report listing
              </button>
            )}
          </div>

          {matchAnalysis && (
            <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Your skill fit</h3>
                <MatchScoreBadge score={matchAnalysis.match_score} showBar={false} />
              </div>

              <div className="w-full bg-white/75 rounded-full h-2.5 overflow-hidden border border-white/85">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${matchAnalysis.match_score >= 75
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : matchAnalysis.match_score >= 50
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-500'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500'
                    }`}
                  style={{ width: `${matchAnalysis.match_score}%` }}
                />
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                    Matched ({matchAnalysis.matched_skills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchAnalysis.matched_skills.length === 0 ? (
                      <span className="text-xs text-slate-500">None matched yet</span>
                    ) : (
                      matchAnalysis.matched_skills.map((s) => (
                        <SkillBadge key={s} name={s} variant="matched" size="sm" />
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-rose-800 uppercase tracking-wider">
                    Missing ({matchAnalysis.missing_skills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchAnalysis.missing_skills.length === 0 ? (
                      <span className="text-xs text-emerald-700 font-medium">
                        All required skills matched
                      </span>
                    ) : (
                      matchAnalysis.missing_skills.map((s) => (
                        <SkillBadge key={s} name={s} variant="missing" size="sm" />
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/92 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Apply to {job.company_name}
                </h3>
                <p className="text-xs text-blue-700 font-medium mt-0.5">{job.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Cover note to recruiter (optional)
                </label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Share why your projects and skills are a good fit..."
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              <div className="p-3 bg-sky-500/10 border border-sky-300/60 rounded-xl text-xs text-sky-900">
                Your profile, verified skills, and latest uploaded PDF resume will be shared with the recruiter.
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 rounded-xl glass-subtle text-slate-700 font-semibold text-sm hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="px-5 py-2 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
                >
                  {applying ? 'Submitting...' : 'Submit application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompanyModal && (
        <CompanyDetailsModal
          job={job}
          onClose={() => setShowCompanyModal(false)}
        />
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-[#030817]/60 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Report Job Listing</h3>
                <p className="text-xs text-slate-500 mt-0.5">{job.title} &bull; {job.company_name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReporting(true);
                try {
                  const res = await jobService.reportJob(job.id, {
                    reason: reportReason,
                    details: reportDetails,
                  });
                  notify(res.message, 'success');
                  setShowReportModal(false);
                  setReportDetails('');
                } catch (err) {
                  notify(err.response?.data?.detail || 'Failed to report listing.', 'error');
                } finally {
                  setReporting(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-sm font-medium"
                >
                  <option value="Misleading info">Misleading information</option>
                  <option value="Expired / Closed">Expired or already closed</option>
                  <option value="Spam / Scam">Spam or suspicious posting</option>
                  <option value="Inappropriate content">Inappropriate content</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Details (optional)
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide additional context for platform moderators..."
                  className="w-full px-3 py-2 glass-input rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
