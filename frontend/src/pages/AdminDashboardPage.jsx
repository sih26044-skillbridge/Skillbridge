import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import {
  Users,
  ArrowRight,
  ToggleLeft,
  ToggleRight,
  MessageSquare,
  Download,
  Megaphone,
  Send,
  X,
  Briefcase,
  Tags,
  ClipboardList,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

const FUNNEL_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const AdminDashboardPage = () => {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingJobId, setTogglingJobId] = useState(null);
  const [downloadingReport, setDownloadingReport] = useState(false);

  // Announcement modal state
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    target_role: 'all',
    title: '',
    message: '',
    link_url: '',
  });
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        const dashData = await adminService.getDashboard();
        setData(dashData);
      } catch (err) {
        console.error('Failed to load admin telemetry:', err);
        notify('Failed to load admin dashboard data.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [notify]);

  const handleToggleJob = async (jobId) => {
    try {
      setTogglingJobId(jobId);
      const res = await adminService.toggleJobActive(jobId);
      notify(res.message, 'success');
      setData((prev) => {
        if (!prev) return prev;
        const updatedRecentJobs = (prev.recent_jobs || []).map((j) =>
          j.id === jobId ? { ...j, is_active: res.is_active } : j
        );
        const activeCountChange = res.is_active ? 1 : -1;
        return {
          ...prev,
          recent_jobs: updatedRecentJobs,
          statistics: {
            ...prev.statistics,
            active_jobs: (prev.statistics?.active_jobs || 0) + activeCountChange,
          },
        };
      });
    } catch {
      notify('Failed to update job status.', 'error');
    } finally {
      setTogglingJobId(null);
    }
  };

  const handleDownloadReport = async () => {
    setDownloadingReport(true);
    try {
      const blob = await adminService.downloadReport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'SkillBridge_Platform_Report.pdf';
      link.click();
      URL.revokeObjectURL(url);
      notify('Platform summary report downloaded.', 'success');
    } catch {
      notify('Failed to download platform report.', 'error');
    } finally {
      setDownloadingReport(false);
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.message.trim()) return;
    setSendingAnnouncement(true);
    try {
      const res = await adminService.sendAnnouncement(announcementForm);
      notify(res.message || 'Announcement dispatched.', 'success');
      setAnnouncementOpen(false);
      setAnnouncementForm({ target_role: 'all', title: '', message: '', link_url: '' });
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to send announcement.', 'error');
    } finally {
      setSendingAnnouncement(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const stats = data?.statistics || {};
  const statusBreakdown = data?.application_status_breakdown || [];
  const recentJobs = data?.recent_jobs || [];
  const recentApplications = data?.recent_applications || [];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Platform Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Control Center</h1>
          <p className="text-sm text-slate-600">
            Activity across students, recruiters, postings, and skill mapping.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setAnnouncementOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 text-xs sm:text-sm font-semibold transition-colors"
          >
            <Megaphone className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Announce
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={downloadingReport}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 text-xs sm:text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            {downloadingReport ? 'Preparing...' : 'PDF Report'}
          </button>
          <Link
            to="/admin/users"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient text-xs sm:text-sm font-semibold"
          >
            <Users className="w-4 h-4" />
            Manage Users
          </Link>
        </div>
      </div>

      {/* Color-Coded Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Link
          to="/admin/users"
          className="p-4 rounded-2xl glass-card glass-card-interactive group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Students</p>
            <ArrowRight className="w-3 h-3 text-cyan-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 mt-1 tabular-nums">
            {stats.total_students || 0}
          </p>
        </Link>

        <Link
          to="/admin/users"
          className="p-4 rounded-2xl glass-card glass-card-interactive group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Recruiters</p>
            <ArrowRight className="w-3 h-3 text-sky-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_recruiters || 0}
          </p>
        </Link>

        <Link
          to="/admin/jobs"
          className="p-4 rounded-2xl glass-card glass-card-interactive group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Jobs</p>
            <ArrowRight className="w-3 h-3 text-blue-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-blue-800 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_jobs || 0}
          </p>
        </Link>

        <Link
          to="/admin/applications"
          className="p-4 rounded-2xl glass-card glass-card-interactive group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Applications</p>
            <ArrowRight className="w-3 h-3 text-emerald-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {stats.total_applications || 0}
          </p>
        </Link>

        <div className="p-4 rounded-2xl glass-card">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Resumes</p>
          <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-300 mt-1 tabular-nums">
            {stats.total_resumes || 0}
          </p>
        </div>

        <Link
          to="/admin/skills"
          className="p-4 rounded-2xl glass-card glass-card-interactive group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Skill Catalog</p>
            <ArrowRight className="w-3 h-3 text-blue-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-blue-700 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_skills || 0}
          </p>
        </Link>
      </div>

      {/* Application Funnel */}
      <div className="p-5 sm:p-6 rounded-2xl glass-panel space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-base font-bold text-slate-900">Application Distribution</h2>
          <span className="text-xs text-slate-500">Full 7-Stage Recruitment Funnel</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {FUNNEL_STAGES.map((statusKey) => {
            const found = statusBreakdown.find((s) => s.status === statusKey);
            const count = found ? found.count : 0;
            const badgeColor =
              statusKey === 'Selected'
                ? 'bg-emerald-500/14 border-emerald-300/75 text-emerald-900'
                : statusKey === 'Interview Scheduled'
                ? 'bg-sky-500/16 border-sky-400/70 text-sky-900 dark:text-cyan-200'
                : statusKey === 'Shortlisted'
                ? 'bg-blue-500/15 border-blue-400/65 text-blue-900 dark:text-sky-200'
                : statusKey === 'Under Review'
                ? 'bg-amber-500/14 border-amber-300/75 text-amber-900'
                : statusKey === 'Rejected'
                ? 'bg-rose-500/12 border-rose-300/75 text-rose-900'
                : statusKey === 'Withdrawn'
                ? 'bg-slate-500/12 border-slate-300/70 text-slate-700 dark:text-slate-200'
                : 'bg-cyan-500/14 border-cyan-400/65 text-cyan-900 dark:text-cyan-200';

            return (
              <div key={statusKey} className={`p-3.5 rounded-xl border text-center ${badgeColor}`}>
                <p className="text-[10px] font-semibold uppercase tracking-wider truncate">{statusKey}</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">{count}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Jobs Moderation & Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Job Postings</h2>
              <p className="text-xs text-slate-500">Toggle active listing status</p>
            </div>
            <Link
              to="/admin/jobs"
              className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline flex items-center gap-1 shrink-0"
            >
              Moderate all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-white/60 dark:divide-cyan-500/15">
            {recentJobs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No jobs posted yet.</p>
            ) : (
              recentJobs.map((j) => (
                <div key={j.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{j.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {j.company_name} &bull; {j.location}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleJob(j.id)}
                    disabled={togglingJobId === j.id}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition-colors shrink-0 border ${j.is_active
                      ? 'bg-emerald-500/15 text-emerald-900 hover:bg-emerald-500/25 border-emerald-300/70'
                      : 'glass-subtle text-slate-600 hover:bg-white'
                      }`}
                  >
                    {j.is_active ? (
                      <>
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4 text-slate-400" />
                        <span>Inactive</span>
                      </>
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Applications</h2>
              <p className="text-xs text-slate-500">Latest student submissions</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-800 border border-emerald-300/60 text-xs font-semibold tabular-nums">
              {stats.total_applications || 0} total
            </span>
          </div>

          <div className="divide-y divide-white/60">
            {recentApplications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No applications received yet.</p>
            ) : (
              recentApplications.map((a) => (
                <div key={a.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {a.student_name || 'Candidate'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      applied for <span className="font-semibold text-slate-700">{a.job_title}</span> ({a.company_name})
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${a.status === 'Selected'
                      ? 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70'
                      : a.status === 'Shortlisted'
                        ? 'bg-blue-500/15 text-blue-800 dark:text-sky-200 border-blue-400/65'
                        : a.status === 'Under Review'
                        ? 'bg-amber-500/15 text-amber-900 border-amber-300/70'
                        : a.status === 'Rejected'
                        ? 'bg-rose-500/12 text-rose-800 border-rose-300/70'
                        : 'bg-cyan-500/14 text-cyan-800 dark:text-cyan-200 border-cyan-400/60'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Directory Link */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Platform Users Directory</h2>
            <p className="text-xs text-slate-500">
              Inspect student profiles, recruiter organizations, and account roles.
            </p>
          </div>
        </div>

        <Link
          to="/admin/users"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient text-xs font-semibold shrink-0 tabular-nums"
        >
          Open directory ({stats.total_users ?? (stats.total_students || 0) + (stats.total_recruiters || 0) + (stats.total_admins || 0)})
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Quick Admin Workspaces */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/admin/jobs" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Job Moderation</h3>
              <p className="text-xs text-slate-500">{stats.active_jobs || 0} active &bull; {stats.inactive_jobs || 0} inactive</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        </Link>

        <Link to="/admin/applications" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">All Applications</h3>
              <p className="text-xs text-slate-500">{stats.total_applications || 0} submitted across roles</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        </Link>

        <Link to="/admin/skills" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Skill Catalog</h3>
              <p className="text-xs text-slate-500">{stats.total_skills || 0} canonical skills</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        </Link>
      </div>

      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Manage Feedback</h2>
            <p className="text-xs text-slate-500">Review ratings and suggestions submitted by students and recruiters.</p>
          </div>
        </div>
        <Link
          to="/admin/feedback"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient text-xs font-semibold shrink-0"
        >
          <MessageSquare className="w-4 h-4" />
          Manage Feedback ({stats.total_feedback ?? 0})
        </Link>
      </div>

      {/* Broadcast Announcement Modal */}
      {announcementOpen && (
        <div className="fixed inset-0 z-50 bg-[#030817]/55 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/92 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Broadcast Platform Announcement</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Send an in-app notification to students, recruiters, or all active accounts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAnnouncementOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Audience
                </label>
                <select
                  value={announcementForm.target_role}
                  onChange={(e) =>
                    setAnnouncementForm((prev) => ({ ...prev, target_role: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm font-semibold"
                >
                  <option value="all">All Active Students &amp; Recruiters</option>
                  <option value="student">Students Only</option>
                  <option value="recruiter">Recruiters Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Title *</label>
                <input
                  type="text"
                  required
                  value={announcementForm.title}
                  onChange={(e) =>
                    setAnnouncementForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Campus Placement Drive Starts Friday"
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Message *</label>
                <textarea
                  rows={4}
                  required
                  value={announcementForm.message}
                  onChange={(e) =>
                    setAnnouncementForm((prev) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="Write your announcement message..."
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Optional Action Link (e.g. /jobs)
                </label>
                <input
                  type="text"
                  value={announcementForm.link_url}
                  onChange={(e) =>
                    setAnnouncementForm((prev) => ({ ...prev, link_url: e.target.value }))
                  }
                  placeholder="/jobs"
                  className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen(false)}
                  className="px-4 py-2 rounded-xl glass-subtle text-slate-700 font-semibold text-sm hover:bg-white/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingAnnouncement}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingAnnouncement ? 'Sending...' : 'Send announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
