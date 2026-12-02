import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownWideNarrow,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  FileText,
  Lightbulb,
  Search,
  Target,
  Users,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { careerInsightsService } from '../services/careerInsights.service';

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
  { value: 'all', label: 'All Time' },
];

const STATUS_COLORS = {
  Applied: '#0891b2',
  'Under Review': '#d97706',
  Shortlisted: '#4f46e5',
  'Interview Scheduled': '#0284c7',
  Selected: '#059669',
  Rejected: '#e11d48',
  Withdrawn: '#64748b',
};

const STATUS_CLASSES = {
  Applied: 'bg-cyan-500/12 text-cyan-800 dark:text-cyan-200',
  'Under Review': 'bg-amber-500/15 text-amber-900 dark:text-amber-200',
  Shortlisted: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200',
  'Interview Scheduled': 'bg-sky-500/15 text-sky-900 dark:text-sky-200',
  Selected: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200',
  Rejected: 'bg-rose-500/12 text-rose-800 dark:text-rose-200',
  Withdrawn: 'bg-slate-500/12 text-slate-700 dark:text-slate-200',
};

const KPI_CARDS = [
  {
    key: 'total_applications',
    label: 'Total Applications',
    icon: FileText,
    tone: 'border-cyan-300/70 bg-cyan-500/10 text-cyan-700 dark:border-cyan-500/30 dark:text-cyan-300',
  },
  {
    key: 'active_applications',
    label: 'Active Applications',
    icon: Activity,
    tone: 'border-blue-300/70 bg-blue-500/10 text-blue-800 dark:border-blue-500/30 dark:text-blue-300',
  },
  {
    key: 'shortlisted_applications',
    label: 'Shortlisted',
    icon: Target,
    tone: 'border-indigo-300/70 bg-indigo-500/10 text-indigo-800 dark:border-indigo-500/30 dark:text-indigo-300',
  },
  {
    key: 'interview_scheduled_applications',
    label: 'Interview Scheduled',
    icon: Users,
    tone: 'border-sky-300/70 bg-sky-500/10 text-sky-800 dark:border-sky-500/30 dark:text-sky-300',
  },
  {
    key: 'selected_applications',
    label: 'Selected',
    icon: CheckCircle2,
    tone: 'border-emerald-300/70 bg-emerald-500/10 text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300',
  },
  {
    key: 'rejected_applications',
    label: 'Rejected',
    icon: BriefcaseBusiness,
    tone: 'border-rose-300/70 bg-rose-500/10 text-rose-800 dark:border-rose-500/30 dark:text-rose-300',
  },
  {
    key: 'withdrawn_applications',
    label: 'Withdrawn',
    icon: ArrowDownWideNarrow,
    tone: 'border-slate-300/70 bg-slate-500/10 text-slate-700 dark:border-slate-500/30 dark:text-slate-200',
  },
];

const TREND_SERIES = [
  { key: 'applications', label: 'Applications submitted', color: '#0891b2' },
  { key: 'shortlisted', label: 'Shortlisted', color: '#4f46e5' },
  { key: 'interviews', label: 'Interviews', color: '#0284c7' },
  { key: 'selected', label: 'Selected', color: '#059669' },
];

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn',
];

function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, options);
}

function StatCard({ card, value }) {
  const Icon = card.icon;
  return (
    <div className={`rounded-2xl border p-4 sm:p-5 glass-card transition-transform hover:-translate-y-0.5 ${card.tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold opacity-80">{card.label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums">{value ?? 0}</p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 dark:bg-slate-900/35">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

function Panel({ title, description, children, className = '' }) {
  return (
    <section className={`rounded-2xl glass-panel p-4 sm:p-6 ${className}`}>
      <div className="mb-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        {description && <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function EmptyChart({ children = 'There is not enough data to display this chart yet.' }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-5 py-8 text-center dark:border-slate-700">
      <BarChart3 className="mb-2 h-7 w-7 text-slate-400" />
      <p className="text-xs text-slate-500 dark:text-slate-400">{children}</p>
    </div>
  );
}

function StatusDistribution({ distribution, total }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const hasData = total > 0;

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 120 120" role="img" aria-label="Application status distribution">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="16"
            className="text-slate-200 dark:text-slate-700"
          />
          {hasData && distribution.map((item) => {
            const amount = (item.count / total) * circumference;
            const segment = (
              <circle
                key={item.status}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={STATUS_COLORS[item.status] || '#94a3b8'}
                strokeWidth="16"
                strokeDasharray={`${amount} ${circumference - amount}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 60 60)"
                className="transition-[stroke-dasharray,stroke-dashoffset] duration-500"
              >
                <title>{`${item.status}: ${item.count} (${item.percentage}%)`}</title>
              </circle>
            );
            offset += amount;
            return segment;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900 dark:text-white">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Applications</span>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {distribution.map((item) => (
          <div key={item.status} className="flex items-center justify-between gap-3 rounded-xl bg-white/55 px-3 py-2 dark:bg-slate-900/30">
            <span className="flex min-w-0 items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.status] }} />
              <span className="truncate">{item.status}</span>
            </span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
              {item.count} <span className="font-normal text-slate-500">({item.percentage}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityChart({ trends }) {
  const points = trends?.points || [];
  const hasActivity = points.some((point) =>
    TREND_SERIES.some((series) => (point[series.key] || 0) > 0)
  );
  if (!hasActivity) return <EmptyChart>No applications were recorded in this period.</EmptyChart>;

  const width = 720;
  const height = 270;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 44;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maximum = Math.max(1, ...points.flatMap((point) => TREND_SERIES.map((series) => point[series.key] || 0)));
  const x = (index) => left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const y = (value) => top + plotHeight - ((value || 0) / maximum) * plotHeight;
  const labelIndexes = [...new Set([0, Math.floor((points.length - 1) / 3), Math.floor(((points.length - 1) * 2) / 3), points.length - 1])];

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        {TREND_SERIES.map((series) => (
          <span key={series.key} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: series.color }} />
            {series.label}
          </span>
        ))}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[540px] w-full" role="img" aria-label="Application activity trend">
          {[0, 1, 2, 3].map((step) => {
            const value = Math.round((maximum * step) / 3);
            const gridY = y(value);
            return (
              <g key={step}>
                <line x1={left} x2={width - right} y1={gridY} y2={gridY} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 5" />
                <text x={left - 8} y={gridY + 4} textAnchor="end" fontSize="10" fill="currentColor" className="text-slate-500">{value}</text>
              </g>
            );
          })}
          {TREND_SERIES.map((series) => {
            const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(point[series.key])}`).join(' ');
            return (
              <g key={series.key}>
                <path d={path} fill="none" stroke={series.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {points.map((point, index) => (
                  <circle key={`${series.key}-${point.date}`} cx={x(index)} cy={y(point[series.key])} r="3.5" fill={series.color}>
                    <title>{`${point.label} — ${series.label}: ${point[series.key] || 0}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
          {labelIndexes.map((index) => (
            <text key={points[index].date} x={x(index)} y={height - 12} textAnchor="middle" fontSize="10" fill="currentColor" className="text-slate-500">
              {points[index].label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

function JobRoleChart({ roles }) {
  if (!roles.length) return <EmptyChart>No job applications are available for role analysis.</EmptyChart>;
  const topRoles = roles.slice(0, 8);
  const maximum = Math.max(1, ...topRoles.map((role) => role.total_applications));
  const metrics = [
    { key: 'total_applications', label: 'Applications', color: 'bg-cyan-600' },
    { key: 'shortlisted_applications', label: 'Shortlisted', color: 'bg-indigo-600' },
    { key: 'selected_applications', label: 'Selected', color: 'bg-emerald-600' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {metrics.map((metric) => (
          <span key={metric.key} className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className={`h-2 w-2 rounded-full ${metric.color}`} /> {metric.label}
          </span>
        ))}
      </div>
      {topRoles.map((role) => (
        <div key={role.role} className="space-y-1.5">
          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200" title={role.role}>{role.role}</p>
          {metrics.map((metric) => {
            const count = role[metric.key] || 0;
            const width = count ? Math.max(3, (count / maximum) * 100) : 0;
            return (
              <div key={metric.key} className="grid grid-cols-[76px_1fr_24px] items-center gap-2">
                <span className="text-[10px] text-slate-500">{metric.label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/70" title={`${metric.label}: ${count}`}>
                  <div className={`h-full rounded-full transition-all ${metric.color}`} style={{ width: `${width}%` }} />
                </div>
                <span className="text-right text-[10px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">{count}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export const CareerInsightsPage = () => {
  const { notify } = useToast();
  const [range, setRange] = useState('30d');
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [overviewRetry, setOverviewRetry] = useState(0);
  const [history, setHistory] = useState({ applications: [], pagination: { page: 1, limit: 10, total: 0, total_pages: 0 } });
  const [historyPage, setHistoryPage] = useState(1);
  const [historyStatus, setHistoryStatus] = useState('All');
  const [historySort, setHistorySort] = useState('desc');
  const [historySearch, setHistorySearch] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [historyRetry, setHistoryRetry] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    careerInsightsService.getOverview(range)
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((error) => {
        if (!active) return;
        const message = error.response?.data?.detail || 'Could not load career insights.';
        setOverviewError(message);
        notify(message, 'error');
      })
      .finally(() => {
        if (active) setOverviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range, overviewRetry, notify]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      careerInsightsService.getApplicationHistory({
        page: historyPage,
        limit: 10,
        status: historyStatus,
        sort: historySort,
        search: historySearch,
      })
        .then((data) => {
          if (active) setHistory(data);
        })
        .catch((error) => {
          if (!active) return;
          const message = error.response?.data?.detail || 'Could not load application history.';
          setHistoryError(message);
          notify(message, 'error');
        })
        .finally(() => {
          if (active) setHistoryLoading(false);
        });
    }, historySearch ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [historyPage, historyStatus, historySort, historySearch, historyRetry, notify]);

  const handleDownloadReport = async () => {
    setDownloading(true);
    try {
      const report = await careerInsightsService.downloadReport();
      const url = URL.createObjectURL(report);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'skillbridge-career-insights.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Career Insights report downloaded.', 'success');
    } catch (error) {
      notify(error.response?.data?.detail || 'Could not download the career insights report.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const prepareHistoryRefresh = () => {
    setHistoryLoading(true);
    setHistoryError('');
  };

  if (!overview && overviewLoading) {
    return <LoadingSpinner text="Analyzing your applications and skill matches..." size="lg" />;
  }

  if (overviewError && !overview) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl glass-panel p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Career Insights</h1>
        <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">{overviewError}</p>
        <button
          type="button"
          onClick={() => {
            setOverviewLoading(true);
            setOverviewError('');
            setOverviewRetry((retry) => retry + 1);
          }}
          className="mt-4 rounded-xl btn-gradient px-4 py-2 text-sm font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  const statistics = overview?.statistics || {};
  const rates = overview?.success_rates || {};
  const pageCount = history.pagination?.total_pages || 0;
  const hasApplications = statistics.total_applications > 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl glass-panel border-l-4 border-l-cyan-500 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
            Student Career Analytics
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Career Insights</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Review your application pipeline, role trends, and skill gaps using your SkillBridge records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadReport}
          disabled={downloading || overviewLoading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl btn-gradient px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Preparing Report...' : 'Download Report'}
        </button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {overview?.student_name ? `Insights for ${overview.student_name}` : 'Your personal application analytics'}
        </p>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Activity range
          <select
            value={range}
            onChange={(event) => {
              setOverviewLoading(true);
              setOverviewError('');
              setRange(event.target.value);
            }}
            className="rounded-xl glass-input px-3 py-2 text-xs"
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>

      {overviewLoading && (
        <div className="rounded-xl border border-cyan-300/50 bg-cyan-500/5 px-4 py-2 text-xs text-cyan-800 dark:text-cyan-200">
          Updating analytics for the selected period...
        </div>
      )}

      {!hasApplications && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-cyan-300/70 bg-cyan-500/5 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Your career analytics will grow with your applications</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              There are no application records yet. Browse roles to start building your personal insights.
            </p>
          </div>
          <Link to="/jobs" className="shrink-0 rounded-xl btn-gradient px-4 py-2 text-xs font-semibold">
            Explore Jobs
          </Link>
        </div>
      )}

      <section aria-label="Application statistics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CARDS.map((card) => (
          <StatCard key={card.key} card={card} value={statistics[card.key]} />
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Application Status Distribution"
          description="Current status for each application in your history. Each application is counted once."
        >
          {overview?.distribution && (
            <StatusDistribution
              distribution={overview.distribution}
              total={statistics.total_applications || 0}
            />
          )}
        </Panel>

        <Panel
          title="Application Activity"
          description="Applications use their actual submission date. Status lines use the latest recorded status update."
        >
          <ActivityChart trends={overview?.trends} />
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
            {overview?.status_history_note}
          </p>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel
          title="Application Success Rates"
          description="Current status counts divided by all applications submitted, including rejected and withdrawn records."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Shortlisting Rate', value: rates.shortlisting_rate, color: 'text-indigo-700 dark:text-indigo-300', description: 'Shortlisted / total applications' },
              { label: 'Interview Rate', value: rates.interview_rate, color: 'text-sky-700 dark:text-sky-300', description: 'Interview scheduled / total applications' },
              { label: 'Selection Rate', value: rates.selection_rate, color: 'text-emerald-700 dark:text-emerald-300', description: 'Selected / total applications' },
            ].map((metric) => (
              <div key={metric.label} className="rounded-xl glass-subtle p-4">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{metric.label}</p>
                <p className={`mt-2 text-3xl font-bold tabular-nums ${metric.color}`}>{metric.value || 0}%</p>
                <p className="mt-1 text-[10px] text-slate-500">{metric.description}</p>
              </div>
            ))}
          </div>
          {(statistics.total_applications || 0) === 0 && (
            <p className="mt-3 text-xs text-slate-500">Rates are 0% until there is at least one application.</p>
          )}
        </Panel>

        <Panel
          title="Applications by Job Role"
          description="Actual job titles from your application history, with current shortlist and selection counts."
        >
          <JobRoleChart roles={overview?.job_roles || []} />
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel
          title="Skill Gap Analysis"
          description="Skills come from your profile and MatchResult data for active matched jobs. A skill is counted once per job."
        >
          <div>
            <div className="mb-4">
              <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Skills in your profile</h3>
              {overview?.skills?.available?.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {overview.skills.available.map((skill) => (
                    <span key={skill} className="rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-200">
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No skills are listed in your profile yet.</p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Top missing skills</h3>
                <Link to="/student/profile" className="text-[11px] font-semibold text-cyan-700 hover:underline dark:text-cyan-300">
                  Update Skills
                </Link>
              </div>
              {overview?.skills?.missing?.length ? (
                <div className="space-y-2">
                  {overview.skills.missing.map((skill) => (
                    <div key={skill.name} className="flex items-center justify-between gap-3 rounded-xl bg-rose-500/5 px-3 py-2">
                      <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                        <span className="truncate">{skill.name}</span>
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums text-slate-500">
                        {skill.jobs_requiring} matched {skill.jobs_requiring === 1 ? 'job' : 'jobs'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-500/5 p-3 text-xs leading-relaxed text-slate-500">
                  {overview?.skills?.matched_jobs_count
                    ? 'No missing skills were found in your available job matches.'
                    : 'No active job matches are available yet. Visit Matched Roles to refresh your recommendations.'}
                </div>
              )}
            </div>
          </div>
        </Panel>

        <Panel
          title="Personalized Career Suggestions"
          description="Suggestions are generated only when application, profile, or job-match records support them."
        >
          {overview?.career_suggestions?.length ? (
            <div className="space-y-3">
              {overview.career_suggestions.map((suggestion) => (
                <div key={suggestion.title} className="rounded-xl border border-sky-200/70 bg-sky-500/5 p-3.5 dark:border-cyan-500/20">
                  <div className="flex items-start gap-2.5">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{suggestion.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{suggestion.description}</p>
                      <Link to={suggestion.action_url} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 hover:underline dark:text-cyan-300">
                        {suggestion.action_label} <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs leading-relaxed text-slate-500 dark:border-slate-700">
              There is not enough application or job-match data to suggest a next step yet. Keep your profile and skills current as you explore opportunities.
            </div>
          )}
        </Panel>
      </section>

      <Panel
        title="Application History"
        description="Search, filter, and review your applications. Match percentages use saved MatchResult records."
      >
        <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(180px,1fr)_auto_auto]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={historySearch}
              onChange={(event) => {
                prepareHistoryRefresh();
                setHistorySearch(event.target.value);
                setHistoryPage(1);
              }}
              maxLength={120}
              placeholder="Search role or company"
              aria-label="Search application history by role or company"
              className="w-full rounded-xl glass-input py-2 pl-9 pr-3 text-xs"
            />
          </label>
          <select
            value={historyStatus}
            onChange={(event) => {
              prepareHistoryRefresh();
              setHistoryStatus(event.target.value);
              setHistoryPage(1);
            }}
            aria-label="Filter application history by status"
            className="rounded-xl glass-input px-3 py-2 text-xs"
          >
            <option value="All">All statuses</option>
            {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select
            value={historySort}
            onChange={(event) => {
              prepareHistoryRefresh();
              setHistorySort(event.target.value);
              setHistoryPage(1);
            }}
            aria-label="Sort applications by date"
            className="rounded-xl glass-input px-3 py-2 text-xs"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>

        {historyError && (
          <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
            <span>{historyError}</span>
            <button
              type="button"
              onClick={() => {
                prepareHistoryRefresh();
                setHistoryRetry((retry) => retry + 1);
              }}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-sky-200/70 text-[10px] uppercase tracking-wider text-slate-500 dark:border-cyan-500/20">
              <tr>
                <th className="px-3 py-3">Job Title</th>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3">Applied</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Last Status Update</th>
                <th className="px-3 py-3 text-right">Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-700/60">
              {history.applications.map((application) => (
                <tr key={application.id} className="transition-colors hover:bg-white/50 dark:hover:bg-slate-800/35">
                  <td className="px-3 py-3 font-semibold">
                    <Link to={`/jobs/${application.job_id}`} className="text-cyan-800 hover:underline dark:text-cyan-300">
                      {application.job_title}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{application.company_name}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-500">{formatDate(application.application_date)}</td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${STATUS_CLASSES[application.status] || 'bg-slate-100 text-slate-700'}`}>
                      {application.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                    {formatDate(application.last_status_update, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {application.match_percentage === null ? '—' : `${application.match_percentage}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {historyLoading && (
          <div className="py-4 text-center text-xs text-slate-500">Loading application history...</div>
        )}
        {!historyLoading && history.applications.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {statistics.total_applications === 0 ? 'No applications submitted yet' : 'No applications match these filters'}
            </p>
            {statistics.total_applications === 0 && (
              <Link to="/student/recommendations" className="mt-2 inline-flex text-xs font-semibold text-cyan-800 hover:underline dark:text-cyan-300">
                Explore matched roles
              </Link>
            )}
          </div>
        )}

        {pageCount > 1 && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-700/60">
            <p className="text-[11px] text-slate-500">
              Page {history.pagination.page} of {pageCount} &middot; {history.pagination.total} applications
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={historyLoading || historyPage <= 1}
                onClick={() => {
                  prepareHistoryRefresh();
                  setHistoryPage((page) => Math.max(1, page - 1));
                }}
                className="rounded-lg glass-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={historyLoading || historyPage >= pageCount}
                onClick={() => {
                  prepareHistoryRefresh();
                  setHistoryPage((page) => Math.min(pageCount, page + 1));
                }}
                className="rounded-lg glass-subtle px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
};
