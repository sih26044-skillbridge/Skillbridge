import React, { useState, useEffect } from 'react';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import { History, Search, Shield } from 'lucide-react';

const TARGET_TYPE_OPTIONS = [
  { id: 'all', label: 'All Entities' },
  { id: 'user', label: 'Users' },
  { id: 'recruiter', label: 'Recruiters' },
  { id: 'job', label: 'Jobs' },
  { id: 'skill', label: 'Skills' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'announcement', label: 'Announcements' },
  { id: 'settings', label: 'Settings' },
];

export const AdminAuditLogsPage = () => {
  const { notify } = useToast();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [targetType, setTargetType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    adminService
      .getAuditLogs({
        target_type: targetType !== 'all' ? targetType : undefined,
        search: searchQuery.trim() || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
        page,
        limit: 20,
      })
      .then((res) => {
        if (!active) return;
        setLogs(res.items || []);
        setPagination(res.pagination || null);
      })
      .catch((err) => {
        console.error('Failed to load audit logs:', err);
        if (active) notify('Failed to load audit logs.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetType, searchQuery, dateFrom, dateTo, page, notify]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
              Governance &amp; Compliance
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Audit Log</h1>
            <p className="text-sm text-slate-600 dark:text-sky-100/70">
              Chronological trail of user moderation, recruiter verifications, job closures, and settings changes.
            </p>
          </div>
        </div>

        <span className="px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums self-start sm:self-auto">
          {pagination ? pagination.total : logs.length} logged events
        </span>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search actor, action, target, details..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <select
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
        >
          {TARGET_TYPE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From date"
          className="px-3 py-2 glass-input rounded-xl text-xs"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="To date"
          className="px-3 py-2 glass-input rounded-xl text-xs"
        />
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : logs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <History className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No audit events recorded</p>
          <p className="text-xs text-slate-500">Moderation actions will appear here automatically.</p>
        </div>
      ) : (
        <>
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5">Admin</th>
                    <th className="px-6 py-3.5">Action</th>
                    <th className="px-6 py-3.5">Target</th>
                    <th className="px-6 py-3.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                      <td className="px-6 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                          {log.admin_username}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/12 text-cyan-800 dark:text-cyan-200 border border-cyan-400/50">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {log.target_label || '—'}
                        </span>
                        <span className="block text-[11px] text-slate-400 capitalize">{log.target_type}</span>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600 max-w-sm break-words">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};
