import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applicationService } from '../services/application.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { useToast } from '../context/ToastContext';
import { useSavedJobs } from '../context/SavedJobsContext';
import { Send, Building, MapPin, ExternalLink, Briefcase, MessageSquare, RotateCcw, X } from 'lucide-react';

const WITHDRAWAL_REASONS = [
  'I received another job offer.',
  'I am no longer interested in this position.',
  'The job role does not match my career goals.',
  'I accepted an offer from another company.',
  'I am not available for the interview.',
  'I applied by mistake.',
  'Personal reasons.',
  'Other (please specify).',
];
const OTHER_WITHDRAWAL_REASON = 'Other (please specify).';
const ACTIVE_APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
];

export const MyApplicationsPage = () => {
  const { notify } = useToast();
  const { refreshSavedJobs } = useSavedJobs();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawalModalApp, setWithdrawalModalApp] = useState(null);
  const [withdrawalReason, setWithdrawalReason] = useState('');
  const [withdrawalDetails, setWithdrawalDetails] = useState('');
  const [withdrawalError, setWithdrawalError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setLoading(true);
        const data = await applicationService.getMyApplications();
        setApplications(data);
      } catch (err) {
        console.error(err);
        notify('Failed to load your applications.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [notify]);

  const openWithdrawalModal = (app) => {
    setWithdrawalModalApp(app);
    setWithdrawalReason('');
    setWithdrawalDetails('');
    setWithdrawalError('');
  };

  const closeWithdrawalModal = () => {
    if (withdrawing) return;
    setWithdrawalModalApp(null);
    setWithdrawalReason('');
    setWithdrawalDetails('');
    setWithdrawalError('');
  };

  const handleConfirmWithdrawal = async (event) => {
    event.preventDefault();
    if (!withdrawalModalApp) return;

    if (!withdrawalReason) {
      setWithdrawalError('Please select a reason for withdrawal.');
      return;
    }
    if (withdrawalReason === OTHER_WITHDRAWAL_REASON && !withdrawalDetails.trim()) {
      setWithdrawalError('Please enter your reason for withdrawal.');
      return;
    }

    setWithdrawing(true);
    setWithdrawalError('');
    try {
      const updated = await applicationService.withdrawApplication(
        withdrawalModalApp.id,
        withdrawalReason,
        withdrawalDetails.trim()
      );
      setApplications((current) =>
        current.map((app) => (app.id === updated.id ? { ...app, ...updated } : app))
      );
      setWithdrawalModalApp(null);
      setWithdrawalReason('');
      setWithdrawalDetails('');
      notify('Your application has been successfully withdrawn.', 'success');
      refreshSavedJobs().catch((error) => console.error('Failed to refresh saved jobs:', error));
    } catch (err) {
      setWithdrawalError(
        err.response?.data?.detail || 'Failed to withdraw your application. Please try again.'
      );
    } finally {
      setWithdrawing(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      Applied: 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60 dark:border-cyan-500/40',
      'Under Review': 'bg-amber-500/15 text-amber-900 border-amber-300/70 dark:border-amber-500/40',
      Shortlisted: 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65 dark:border-blue-500/40 font-semibold',
      'Interview Scheduled': 'bg-sky-500/18 text-sky-900 dark:text-cyan-200 border-sky-400/70 dark:border-cyan-400/50 font-semibold',
      Selected: 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70 dark:border-emerald-500/40 font-semibold',
      Rejected: 'bg-rose-500/12 text-rose-800 border-rose-300/70 dark:border-rose-500/40',
      Withdrawn: 'bg-slate-500/12 text-slate-700 border-slate-300/70 dark:text-slate-200 dark:border-slate-500/40',
    };

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status] || 'bg-white/80 text-slate-700 border-white/90'
          }`}
      >
        {status}
      </span>
    );
  };

  if (loading) {
    return <LoadingSpinner text="Loading your applications..." size="lg" />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-600 mt-1">
            Track status progression and recruiter feedback for every role you have applied to.
          </p>
        </div>

        <Link
          to="/jobs"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
        >
          <Briefcase className="w-3.5 h-3.5" /> Browse roles
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Send className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No applications submitted yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Explore recommended roles tailored to your skills and submit your first application.
          </p>
          <Link
            to="/student/recommendations"
            className="inline-block px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
          >
            View matched roles
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {applications.map((app) => (
              <div key={app.id} className="p-4 rounded-2xl glass-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{app.job_details?.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {app.job_details?.company_name} &bull; {app.job_details?.location}
                    </p>
                  </div>
                  {getStatusBadge(app.status)}
                </div>

                {app.interview_details && (
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/50 text-xs text-slate-700 space-y-1">
                    <span className="font-semibold text-cyan-800 dark:text-cyan-300 block text-[11px] uppercase tracking-wider">
                      Interview Schedule
                    </span>
                    {app.interview_details.scheduled_at && (
                      <p className="font-medium">
                        {new Date(app.interview_details.scheduled_at).toLocaleString()}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                      {app.interview_details.mode && <span>Mode: {app.interview_details.mode}</span>}
                      {app.interview_details.location && <span>Location: {app.interview_details.location}</span>}
                    </div>
                    {app.interview_details.meeting_link && (
                      <a
                        href={app.interview_details.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300 font-semibold hover:underline"
                      >
                        Join meeting <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {app.status_note && (
                  <div className="p-2.5 rounded-xl glass-subtle text-xs text-slate-700 space-y-0.5">
                    <span className="font-semibold text-amber-800 inline-flex items-center gap-1 text-[11px]">
                      <MessageSquare className="w-3 h-3" /> Recruiter feedback:
                    </span>
                    <p className="leading-relaxed">{app.status_note}</p>
                  </div>
                )}

                {app.status === 'Withdrawn' && (
                  <div className="p-2.5 rounded-xl glass-subtle text-xs text-slate-700 space-y-1">
                    <p className="font-semibold">Withdrawn on {new Date(app.withdrawn_at).toLocaleString()}</p>
                    <p>
                      Reason: {app.withdrawal_reason === OTHER_WITHDRAWAL_REASON
                        ? `${app.withdrawal_reason} ${app.withdrawal_details || ''}`
                        : app.withdrawal_reason}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-white/70 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 tabular-nums">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </span>
                    {app.match_score !== null && app.match_score !== undefined && (
                      <MatchScoreBadge score={app.match_score} />
                    )}
                  </div>
                  <Link
                    to={`/jobs/${app.job_details?.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                {ACTIVE_APPLICATION_STATUSES.includes(app.status) && (
                  <button
                    type="button"
                    onClick={() => openWithdrawalModal(app)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-300/70 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Withdraw Application
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Company &amp; Location</th>
                    <th className="px-6 py-3.5">Applied On</th>
                    <th className="px-6 py-3.5">Skill Match</th>
                    <th className="px-6 py-3.5">Status &amp; Feedback</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors align-top">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{app.job_details?.title}</div>
                        <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 uppercase">
                          {app.job_details?.job_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Building className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          {app.job_details?.company_name}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          {app.job_details?.location}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {new Date(app.applied_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4">
                        {app.match_score !== null && app.match_score !== undefined ? (
                          <MatchScoreBadge score={app.match_score} />
                        ) : (
                          <span className="text-xs text-slate-400">&mdash;</span>
                        )}
                      </td>
                      <td className="px-6 py-4 max-w-xs space-y-1.5">
                        <div>{getStatusBadge(app.status)}</div>
                        {app.interview_details && (
                          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/45 text-[11px] text-slate-700 space-y-0.5">
                            {app.interview_details.scheduled_at && (
                              <div className="font-semibold text-cyan-800 dark:text-cyan-300">
                                {new Date(app.interview_details.scheduled_at).toLocaleString()}
                              </div>
                            )}
                            <div>
                              {[app.interview_details.mode, app.interview_details.location].filter(Boolean).join(' • ')}
                            </div>
                            {app.interview_details.meeting_link && (
                              <a
                                href={app.interview_details.meeting_link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300 font-semibold hover:underline"
                              >
                                Meeting link <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                        {app.status_note && (
                          <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{app.status_note}</span>
                          </p>
                        )}
                        {app.status === 'Withdrawn' && (
                          <div className="text-xs text-slate-600 space-y-1">
                            <p>Withdrawn: {new Date(app.withdrawn_at).toLocaleString()}</p>
                            <p>
                              Reason: {app.withdrawal_reason === OTHER_WITHDRAWAL_REASON
                                ? `${app.withdrawal_reason} ${app.withdrawal_details || ''}`
                                : app.withdrawal_reason}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-2">
                          <Link
                            to={`/jobs/${app.job_details?.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            View role <ExternalLink className="w-3 h-3" />
                          </Link>
                          {ACTIVE_APPLICATION_STATUSES.includes(app.status) && (
                            <button
                              type="button"
                              onClick={() => openWithdrawalModal(app)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300"
                            >
                              <RotateCcw className="w-3 h-3" /> Withdraw
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {withdrawalModalApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030817]/60 backdrop-blur-sm p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeWithdrawalModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="withdraw-application-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#07132f]/95 p-5 sm:p-6 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="withdraw-application-title" className="text-lg font-bold text-slate-900">
                  Withdraw Application
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Are you sure you want to withdraw your application?
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {withdrawalModalApp.job_details?.title} &bull; {withdrawalModalApp.job_details?.company_name}
                </p>
              </div>
              <button
                type="button"
                onClick={closeWithdrawalModal}
                disabled={withdrawing}
                aria-label="Close withdrawal confirmation"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmWithdrawal} className="space-y-4">
              <div>
                <label htmlFor="withdrawal-reason" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason for withdrawal <span className="text-rose-600">*</span>
                </label>
                <select
                  id="withdrawal-reason"
                  value={withdrawalReason}
                  onChange={(event) => {
                    setWithdrawalReason(event.target.value);
                    setWithdrawalError('');
                  }}
                  aria-invalid={Boolean(withdrawalError)}
                  aria-required="true"
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                >
                  <option value="">Select a reason</option>
                  {WITHDRAWAL_REASONS.map((reason) => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
              </div>

              {withdrawalReason === OTHER_WITHDRAWAL_REASON && (
                <div>
                  <label htmlFor="withdrawal-details" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Please specify your reason <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="withdrawal-details"
                    rows={3}
                    value={withdrawalDetails}
                    onChange={(event) => {
                      setWithdrawalDetails(event.target.value);
                      setWithdrawalError('');
                    }}
                    aria-required="true"
                    className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                  />
                </div>
              )}

              {withdrawalError && (
                <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  {withdrawalError}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeWithdrawalModal}
                  disabled={withdrawing}
                  className="px-4 py-2.5 rounded-xl glass-subtle text-slate-700 font-semibold text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawing}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm disabled:opacity-50"
                >
                  {withdrawing ? 'Withdrawing...' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
