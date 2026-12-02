import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applicationService } from '../services/application.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { useToast } from '../context/ToastContext';
import { Send, Building, MapPin, ExternalLink, Briefcase, MessageSquare } from 'lucide-react';

export const MyApplicationsPage = () => {
  const { notify } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const getStatusBadge = (status) => {
    const styles = {
      Applied: 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60 dark:border-cyan-500/40',
      'Under Review': 'bg-amber-500/15 text-amber-900 border-amber-300/70 dark:border-amber-500/40',
      Shortlisted: 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65 dark:border-blue-500/40 font-semibold',
      'Interview Scheduled': 'bg-sky-500/18 text-sky-900 dark:text-cyan-200 border-sky-400/70 dark:border-cyan-400/50 font-semibold',
      Selected: 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70 dark:border-emerald-500/40 font-semibold',
      Rejected: 'bg-rose-500/12 text-rose-800 border-rose-300/70 dark:border-rose-500/40',
    };

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
          styles[status] || 'bg-white/80 text-slate-700 border-white/90'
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

                {app.status_note && (
                  <div className="p-2.5 rounded-xl glass-subtle text-xs text-slate-700 space-y-0.5">
                    <span className="font-semibold text-amber-800 inline-flex items-center gap-1 text-[11px]">
                      <MessageSquare className="w-3 h-3" /> Recruiter feedback:
                    </span>
                    <p className="leading-relaxed">{app.status_note}</p>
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
                        {app.status_note && (
                          <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{app.status_note}</span>
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <Link
                          to={`/jobs/${app.job_details?.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                        >
                          View role <ExternalLink className="w-3 h-3" />
                        </Link>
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
