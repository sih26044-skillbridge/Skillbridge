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
  ShieldCheck,
  Settings,
  History,
  TrendingUp,
  AlertTriangle,
  Building2,
  GraduationCap,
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

const RANGE_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: 'all', label: '6 Months' },
];

export const AdminDashboardPage = () => {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30d');
  const [togglingJobId, setTogglingJobId] = useState(null);
  const [downloadingReport, setDownloadingReport] = useState(false);

  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    target_role: 'all',
    title: '',
    message: '',
    link_url: '',
  });
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getDashboard(range)
      .then((dashData) => {
        if (active) setData(dashData);
      })
      .catch((err) => {
        console.error('Failed to load admin telemetry:', err);
        if (active) notify('Failed to load admin dashboard data.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, notify]);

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

  if (loading && !data) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const stats = data?.statistics || {};
  const rangeSummary = data?.range_summary || {};
  const conversion = data?.conversion_metrics || {};
  const trends = data?.trends || [];
  const topCompanies = data?.top_companies || [];
  const topColleges = data?.top_colleges || [];
  const statusBreakdown = data?.application_status_breakdown || [];
  const recentJobs = data?.recent_jobs || [];
  const recentApplications = data?.recent_applications || [];

  const maxTrendVal = Math.max(
    1,
    ...trends.flatMap((t) => [t.users || 0, t.jobs || 0, t.applications || 0])
  );

  const attentionItems = [
    rangeSummary.pending_verifications > 0 && {
      label: `${rangeSummary.pending_verifications} recruiter company verification${rangeSummary.pending_verifications > 1 ? 's' : ''} pending`,
      to: '/admin/users?verification=pending',
      tone: 'bg-amber-500/12 border-amber-300/70 text-amber-900 dark:text-amber-200',
    },
    rangeSummary.flagged_jobs > 0 && {
      label: `${rangeSummary.flagged_jobs} flagged job listing${rangeSummary.flagged_jobs > 1 ? 's' : ''} awaiting review`,
      to: '/admin/jobs?status=flagged',
      tone: 'bg-rose-500/12 border-rose-300/70 text-rose-900 dark:text-rose-200',
    },
    rangeSummary.expired_active_jobs > 0 && {
      label: `${rangeSummary.expired_active_jobs} expired listing${rangeSummary.expired_active_jobs > 1 ? 's' : ''} still active`,
      to: '/admin/jobs?status=expired',
      tone: 'bg-cyan-500/12 border-cyan-400/60 text-cyan-900 dark:text-cyan-200',
    },
  ].filter(Boolean);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Platform Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Control Center</h1>
          <p className="text-sm text-slate-600">
            Growth telemetry, recruiter verification queue, moderation, and conversion analytics.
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
            to="/admin/settings"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-slate-700 dark:text-sky-100 text-xs sm:text-sm font-semibold transition-colors"
          >
            <Settings className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Settings
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-gradient text-xs sm:text-sm font-semibold"
          >
            <Users className="w-4 h-4" />
            Manage Users
          </Link>
        </div>
      </div>

      {/* Actionable Moderation Queue Alerts */}
      {attentionItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {attentionItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 text-xs font-semibold hover:opacity-90 transition-opacity ${item.tone}`}
            >
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* Color-Coded Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Link to="/admin/users" className="p-4 rounded-2xl glass-card glass-card-interactive group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Students</p>
            <ArrowRight className="w-3 h-3 text-cyan-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 mt-1 tabular-nums">
            {stats.total_students || 0}
          </p>
        </Link>

        <Link to="/admin/users?role=recruiter" className="p-4 rounded-2xl glass-card glass-card-interactive group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Recruiters</p>
            <ArrowRight className="w-3 h-3 text-sky-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_recruiters || 0}
          </p>
        </Link>

        <Link to="/admin/jobs" className="p-4 rounded-2xl glass-card glass-card-interactive group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Jobs</p>
            <ArrowRight className="w-3 h-3 text-blue-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-blue-800 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_jobs || 0}
          </p>
        </Link>

        <Link to="/admin/applications" className="p-4 rounded-2xl glass-card glass-card-interactive group">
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

        <Link to="/admin/skills" className="p-4 rounded-2xl glass-card glass-card-interactive group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Skill Catalog</p>
            <ArrowRight className="w-3 h-3 text-blue-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-blue-700 dark:text-sky-300 mt-1 tabular-nums">
            {stats.total_skills || 0}
          </p>
        </Link>
      </div>

      {/* Time-Series Growth & Conversion Analytics */}
      <div className="p-5 sm:p-6 rounded-2xl glass-panel space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/50 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Growth &amp; Conversion Analytics</h2>
              <p className="text-xs text-slate-500">Activity trends and hiring pipeline conversion efficiency</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  range === opt.id
                    ? 'btn-gradient border-transparent'
                    : 'glass-subtle text-slate-700 hover:bg-white/85'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl glass-subtle">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Selection Rate</p>
            <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
              {conversion.selection_rate ?? 0}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {rangeSummary.new_selections || 0} selected in range
            </p>
          </div>
          <div className="p-3.5 rounded-xl glass-subtle">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Interview Rate</p>
            <p className="text-xl font-bold text-sky-700 dark:text-sky-300 mt-1 tabular-nums">
              {conversion.interview_rate ?? 0}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Reached interview stage</p>
          </div>
          <div className="p-3.5 rounded-xl glass-subtle">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Shortlist Rate</p>
            <p className="text-xl font-bold text-cyan-700 dark:text-cyan-300 mt-1 tabular-nums">
              {conversion.shortlist_rate ?? 0}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Shortlisted or further</p>
          </div>
          <div className="p-3.5 rounded-xl glass-subtle">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Apps / Job Avg</p>
            <p className="text-xl font-bold text-blue-700 dark:text-cyan-200 mt-1 tabular-nums">
              {conversion.avg_applications_per_job ?? 0}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              +{rangeSummary.new_users || 0} users &bull; +{rangeSummary.new_jobs || 0} jobs
            </p>
          </div>
        </div>

        {/* Trend Bar Visualization */}
        {trends.length > 0 && (
          <div className="p-4 rounded-xl bg-white/45 dark:bg-[#07132f]/55 border border-sky-200/65 dark:border-cyan-500/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Period Activity Breakdown
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500" /> Users ({rangeSummary.new_users || 0})
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Jobs ({rangeSummary.new_jobs || 0})
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Applications ({rangeSummary.new_applications || 0})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-7 gap-2 items-end h-32 pt-2">
              {trends.map((bucket) => {
                const uH = Math.max(4, Math.round(((bucket.users || 0) / maxTrendVal) * 100));
                const jH = Math.max(4, Math.round(((bucket.jobs || 0) / maxTrendVal) * 100));
                const aH = Math.max(4, Math.round(((bucket.applications || 0) / maxTrendVal) * 100));
                return (
                  <div key={bucket.label} className="flex flex-col items-center h-full justify-end gap-1.5">
                    <div className="flex items-end gap-1 h-24 w-full justify-center">
                      <div
                        title={`${bucket.users} new users`}
                        style={{ height: `${uH}%` }}
                        className="w-2 sm:w-2.5 rounded-t bg-cyan-500/85 transition-all"
                      />
                      <div
                        title={`${bucket.jobs} new jobs`}
                        style={{ height: `${jH}%` }}
                        className="w-2 sm:w-2.5 rounded-t bg-blue-600/85 transition-all"
                      />
                      <div
                        title={`${bucket.applications} applications`}
                        style={{ height: `${aH}%` }}
                        className="w-2 sm:w-2.5 rounded-t bg-emerald-500/85 transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(topCompanies.length > 0 || topColleges.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl glass-subtle space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Building2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Top Hiring Companies
              </div>
              {topCompanies.length === 0 ? (
                <p className="text-xs text-slate-400">No company application data yet.</p>
              ) : (
                <div className="space-y-2">
                  {topCompanies.map((c) => (
                    <div key={c.company_name} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                        {c.company_name}
                      </span>
                      <span className="text-slate-500 tabular-nums shrink-0">
                        {c.applications} apps &bull; {c.selections} selected
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl glass-subtle space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                <GraduationCap className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Top Colleges by Students
              </div>
              {topColleges.length === 0 ? (
                <p className="text-xs text-slate-400">No college profile data yet.</p>
              ) : (
                <div className="space-y-2">
                  {topColleges.map((c) => (
                    <div key={c.college} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                        {c.college}
                      </span>
                      <span className="text-cyan-700 dark:text-cyan-300 font-semibold tabular-nums shrink-0">
                        {c.students} students
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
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
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition-colors shrink-0 border ${
                      j.is_active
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
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${
                      a.status === 'Selected'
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

      {/* Quick Admin Workspaces */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/admin/users?verification=pending" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recruiter Verification</h3>
              <p className="text-xs text-slate-500">{rangeSummary.pending_verifications || 0} pending review</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        </Link>

        <Link to="/admin/jobs" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Job Moderation</h3>
              <p className="text-xs text-slate-500">{stats.active_jobs || 0} active &bull; {rangeSummary.flagged_jobs || 0} flagged</p>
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

        <Link to="/admin/audit-logs" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Audit Log</h3>
              <p className="text-xs text-slate-500">Review moderation activity trail</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        </Link>

        <Link to="/admin/feedback" className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3 hover:border-cyan-400/60 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Manage Feedback</h3>
              <p className="text-xs text-slate-500">{stats.total_feedback ?? 0} platform submissions</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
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
