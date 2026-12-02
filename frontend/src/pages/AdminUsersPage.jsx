import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../services/admin.service';
import { getAssetUrl } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/ConfirmModal';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Search,
  GraduationCap,
  Building,
  Shield,
  CheckCircle,
  Ban,
  Trash2,
  Eye,
  X,
  Calendar,
  Mail,
  BadgeCheck,
  Clock,
  XCircle,
} from 'lucide-react';

const VERIFICATION_BADGE = {
  verified: {
    label: 'Verified',
    className: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-400/50',
    Icon: BadgeCheck,
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-400/50',
    Icon: XCircle,
  },
  pending: {
    label: 'Pending Review',
    className: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-400/50',
    Icon: Clock,
  },
};

export const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('role') || '';
  const initialVerification = searchParams.get('verification') || 'all';

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total_students: 0,
    total_recruiters: 0,
    total_admins: 0,
    pending_verifications: 0,
  });
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [roleFilter, setRoleFilter] = useState(initialRole || (initialVerification !== 'all' ? 'recruiter' : ''));
  const [statusFilter, setStatusFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState(initialVerification);
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [busyUserId, setBusyUserId] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [verifyNote, setVerifyNote] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getUsers({
        role: roleFilter || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        verification: verificationFilter !== 'all' ? verificationFilter : undefined,
        search: searchQuery.trim() || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
        sort: sortBy,
        page,
        limit: 15,
      })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res) ? res : res.items || [];
        setUsers(items);
        setPagination(res.pagination || null);
        if (res.summary) setSummary(res.summary);
        setSelectedIds([]);
      })
      .catch((err) => {
        console.error('Failed to load users:', err);
        if (active) notify('Failed to load platform users.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [roleFilter, statusFilter, verificationFilter, searchQuery, dateFrom, dateTo, sortBy, page, reloadTick, notify]);

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const handleToggleUserActive = async (targetUser) => {
    setBusyUserId(targetUser.id);
    try {
      const res = await adminService.toggleUserActive(targetUser.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: res.is_active } : u))
      );
      if (selectedUser?.id === targetUser.id) {
        setSelectedUser((prev) => ({ ...prev, is_active: res.is_active }));
      }
      notify(res.message, 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update user status.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    if (newRole === targetUser.role) return;
    setBusyUserId(targetUser.id);
    try {
      const res = await adminService.updateUserRole(targetUser.id, newRole);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id ? { ...u, role: res.role, is_staff: res.is_staff } : u
        )
      );
      if (selectedUser?.id === targetUser.id) {
        setSelectedUser((prev) => ({ ...prev, role: res.role, is_staff: res.is_staff }));
      }
      notify(res.message, 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update user role.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleVerifyRecruiter = async (targetUser, nextStatus) => {
    const profileId = targetUser.recruiter_profile?.id || targetUser.id;
    setBusyUserId(targetUser.id);
    try {
      const res = await adminService.verifyRecruiter(profileId, {
        status: nextStatus,
        note: verifyNote,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id && u.recruiter_profile
            ? {
                ...u,
                recruiter_profile: {
                  ...u.recruiter_profile,
                  verification_status: res.verification_status,
                  verification_note: res.verification_note,
                  verified_at: res.verified_at,
                },
              }
            : u
        )
      );
      if (selectedUser?.id === targetUser.id && selectedUser.recruiter_profile) {
        setSelectedUser((prev) => ({
          ...prev,
          recruiter_profile: {
            ...prev.recruiter_profile,
            verification_status: res.verification_status,
            verification_note: res.verification_note,
            verified_at: res.verified_at,
          },
        }));
      }
      setVerifyNote('');
      setReloadTick((t) => t + 1);
      notify(res.message, 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update recruiter verification.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const requestDeleteUser = (targetUser) => {
    setConfirmState({
      title: `Delete "${targetUser.username}"?`,
      message: `This permanently deletes ${targetUser.email} along with all profiles, applications, and job postings.`,
      confirmLabel: 'Delete Account',
      variant: 'danger',
      onConfirm: async () => {
        setBusyUserId(targetUser.id);
        try {
          const res = await adminService.deleteUser(targetUser.id);
          if (selectedUser?.id === targetUser.id) setSelectedUser(null);
          notify(res.message, 'success');
          setConfirmState(null);
          setReloadTick((t) => t + 1);
        } catch (err) {
          notify(err.response?.data?.detail || 'Failed to delete user.', 'error');
        } finally {
          setBusyUserId(null);
        }
      },
    });
  };

  const selectableIds = users.filter((u) => u.id !== currentUser?.id).map((u) => u.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : selectableIds);
  };

  const requestBulkAction = (action) => {
    if (!selectedIds.length) return;
    const labels = {
      activate: { title: 'Activate Selected Accounts?', btn: 'Activate', variant: 'primary' },
      suspend: { title: 'Suspend Selected Accounts?', btn: 'Suspend', variant: 'danger' },
      delete: { title: 'Delete Selected Accounts?', btn: 'Delete All', variant: 'danger' },
    }[action];

    setConfirmState({
      title: labels.title,
      message: `Apply "${action}" to ${selectedIds.length} selected user account(s)?`,
      confirmLabel: labels.btn,
      variant: labels.variant,
      onConfirm: async () => {
        setBulkBusy(true);
        try {
          const res = await adminService.bulkUserAction(selectedIds, action);
          notify(res.message, 'success');
          setConfirmState(null);
          setSelectedIds([]);
          setReloadTick((t) => t + 1);
        } catch (err) {
          notify(err.response?.data?.detail || 'Bulk operation failed.', 'error');
        } finally {
          setBulkBusy(false);
        }
      },
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Users &amp; Recruiter Verification</h1>
          <p className="text-sm text-slate-600">
            Verify company profiles, filter accounts, and manage platform access in bulk.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start sm:self-auto shrink-0">
          {summary.pending_verifications > 0 && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter('recruiter');
                setVerificationFilter('pending');
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-full bg-amber-500/15 border border-amber-400/60 text-xs font-semibold text-amber-900 dark:text-amber-200 tabular-nums"
            >
              {summary.pending_verifications} pending verification
            </button>
          )}
          <div className="px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums">
            {summary.total_students + summary.total_recruiters + summary.total_admins} total accounts
          </div>
        </div>
      </div>

      {/* Role KPI Filters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setRoleFilter('');
            setVerificationFilter('all');
            setPage(1);
          }}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === '' ? 'ring-2 ring-cyan-400/70 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Users</p>
            <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {summary.total_students + summary.total_recruiters + summary.total_admins}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setRoleFilter('student');
            setVerificationFilter('all');
            setPage(1);
          }}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'student' ? 'ring-2 ring-cyan-400/70 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Students</p>
            <GraduationCap className="w-4 h-4 text-sky-600 dark:text-cyan-300" />
          </div>
          <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 mt-1.5 tabular-nums">
            {summary.total_students}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setRoleFilter('recruiter');
            setPage(1);
          }}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'recruiter' ? 'ring-2 ring-cyan-400/70 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recruiters</p>
            <Building className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1.5 tabular-nums">
            {summary.total_recruiters}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setRoleFilter('admin');
            setVerificationFilter('all');
            setPage(1);
          }}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'admin' ? 'ring-2 ring-cyan-400/70 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Admins</p>
            <Shield className="w-4 h-4 text-blue-700 dark:text-cyan-300" />
          </div>
          <p className="text-2xl font-bold text-blue-800 dark:text-cyan-200 mt-1.5 tabular-nums">
            {summary.total_admins}
          </p>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleFilterChange(setSearchQuery, e.target.value)}
              placeholder="Search username, email, college, company..."
              className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange(setStatusFilter, e.target.value)}
            className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="all">Status: All</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => {
              const val = e.target.value;
              setVerificationFilter(val);
              if (val !== 'all') setRoleFilter('recruiter');
              setPage(1);
            }}
            className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="all">Company Verification: All</option>
            <option value="pending">Pending Verification</option>
            <option value="verified">Verified Companies</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => handleFilterChange(setSortBy, e.target.value)}
            className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="newest">Sort: Newest Joined</option>
            <option value="oldest">Sort: Oldest Joined</option>
            <option value="username">Sort: Username A–Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Joined from:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => handleFilterChange(setDateFrom, e.target.value)}
              className="px-2.5 py-1.5 glass-input rounded-lg text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">to:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => handleFilterChange(setDateTo, e.target.value)}
              className="px-2.5 py-1.5 glass-input rounded-lg text-xs"
            />
          </div>
          {(dateFrom || dateTo || searchQuery || statusFilter !== 'all' || verificationFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setVerificationFilter('all');
                setDateFrom('');
                setDateTo('');
                setSortBy('newest');
                setPage(1);
              }}
              className="text-cyan-700 dark:text-cyan-300 font-semibold hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/12 border border-cyan-400/55 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums">
            {selectedIds.length} account(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestBulkAction('activate')}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-400/50 text-xs font-semibold"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={() => requestBulkAction('suspend')}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-400/50 text-xs font-semibold"
            >
              Suspend
            </button>
            <button
              type="button"
              onClick={() => requestBulkAction('delete')}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-900 dark:text-rose-200 border border-rose-400/50 text-xs font-semibold"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Users List */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : users.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-900">No users match your filters</p>
          <p className="text-xs text-slate-500">Adjust your search query, role, or verification filter.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {users.map((u) => {
              const vStatus = u.recruiter_profile?.verification_status || 'pending';
              const vMeta = VERIFICATION_BADGE[vStatus] || VERIFICATION_BADGE.pending;
              return (
                <div key={u.id} className="p-4 rounded-2xl glass-card space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {u.id !== currentUser?.id && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelect(u.id)}
                          className="mt-1 rounded border-cyan-400"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{u.username}</p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize bg-cyan-500/14 text-cyan-900 dark:text-cyan-200 border-cyan-400/55">
                      {u.role}
                    </span>
                  </div>

                  {u.role === 'recruiter' && u.recruiter_profile && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 truncate">{u.recruiter_profile.company_name}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${vMeta.className}`}>
                        <vMeta.Icon className="w-3 h-3" /> {vMeta.label}
                      </span>
                    </div>
                  )}

                  <div className="text-xs text-slate-600 pt-2 border-t border-white/70 dark:border-cyan-500/20 flex items-center justify-between gap-2">
                    <span className="truncate">
                      {u.is_active === false ? 'Suspended' : 'Active'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(u);
                          setVerifyNote(u.recruiter_profile?.verification_note || '');
                        }}
                        className="p-1.5 rounded-lg text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12"
                        title="Inspect & Verify"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {u.id !== currentUser?.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u)}
                            disabled={busyUserId === u.id}
                            className={`p-1.5 rounded-lg ${
                              u.is_active === false ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {u.is_active === false ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteUser(u)}
                            disabled={busyUserId === u.id}
                            className="p-1.5 rounded-lg text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all users"
                        className="rounded border-cyan-400"
                      />
                    </th>
                    <th className="px-4 py-3.5">User</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Profile &amp; Verification</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const isUserActive = u.is_active !== false;
                    const initials = (u.username || 'U').slice(0, 2).toUpperCase();
                    const vStatus = u.recruiter_profile?.verification_status || 'pending';
                    const vMeta = VERIFICATION_BADGE[vStatus] || VERIFICATION_BADGE.pending;

                    const joinedDate = u.date_joined
                      ? new Date(u.date_joined).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—';

                    return (
                      <tr key={u.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                        <td className="px-4 py-4">
                          {!isSelf && (
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(u.id)}
                              onChange={() => toggleSelect(u.id)}
                              aria-label={`Select ${u.username}`}
                              className="rounded border-cyan-400"
                            />
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0b2250] to-cyan-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 leading-tight">{u.username}</p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Mail className="w-3 h-3 text-slate-400" />
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {isSelf ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize bg-blue-900/15 text-blue-900 dark:text-cyan-200 border-blue-400/60">
                              <Shield className="w-3 h-3 mr-1" /> {u.role} (You)
                            </span>
                          ) : (
                            <select
                              aria-label={`Role for ${u.username}`}
                              value={u.role}
                              disabled={busyUserId === u.id}
                              onChange={(e) => handleRoleChange(u, e.target.value)}
                              className="px-2.5 py-1 glass-input rounded-lg text-xs font-semibold capitalize"
                            >
                              <option value="student">student</option>
                              <option value="recruiter">recruiter</option>
                              <option value="admin">admin</option>
                            </select>
                          )}
                        </td>

                        <td className="px-4 py-4 text-xs">
                          {u.student_profile ? (
                            <div>
                              <p className="font-semibold text-slate-900">{u.student_profile.full_name}</p>
                              <p className="text-slate-500">
                                {u.student_profile.college || 'Academic details not specified'}
                              </p>
                            </div>
                          ) : u.recruiter_profile ? (
                            <div className="space-y-1">
                              <p className="font-semibold text-slate-900">{u.recruiter_profile.company_name}</p>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${vMeta.className}`}>
                                  <vMeta.Icon className="w-3 h-3" /> {vMeta.label}
                                </span>
                                {vStatus !== 'verified' && (
                                  <button
                                    type="button"
                                    disabled={busyUserId === u.id}
                                    onClick={() => handleVerifyRecruiter(u, 'verified')}
                                    className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
                                  >
                                    Quick Verify
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No extra profile info</span>
                          )}
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-500 tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {joinedDate}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {isUserActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/12 text-emerald-900 border border-emerald-300/70">
                              <CheckCircle className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/12 text-rose-800 border border-rose-300/70">
                              <Ban className="w-3 h-3" /> Suspended
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4 text-right space-x-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              setVerifyNote(u.recruiter_profile?.verification_note || '');
                            }}
                            title="Inspect Profile & Verify"
                            className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserActive(u)}
                                disabled={busyUserId === u.id}
                                title={isUserActive ? 'Suspend Account' : 'Activate Account'}
                                className={`p-1.5 inline-block rounded-xl ${
                                  isUserActive
                                    ? 'text-amber-600 hover:bg-amber-500/12'
                                    : 'text-emerald-600 hover:bg-emerald-500/12'
                                }`}
                              >
                                {isUserActive ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteUser(u)}
                                disabled={busyUserId === u.id}
                                title="Delete User"
                                className="p-1.5 inline-block text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 rounded-xl"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}

      {/* User Inspection & Recruiter Verification Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-[#030817]/55 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedUser.username}</h3>
                <p className="text-xs text-slate-500">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl glass-subtle text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold capitalize">{selectedUser.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Account Status</span>
                <span className="font-semibold">
                  {selectedUser.is_active !== false ? 'Active' : 'Suspended'}
                </span>
              </div>

              {selectedUser.student_profile && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Full Name</span>
                    <span className="font-semibold">{selectedUser.student_profile.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">College</span>
                    <span className="font-semibold">{selectedUser.student_profile.college || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Degree</span>
                    <span className="font-semibold">{selectedUser.student_profile.degree || '—'}</span>
                  </div>
                </>
              )}

              {selectedUser.recruiter_profile && (
                <>
                  {selectedUser.recruiter_profile.company_logo_url && (
                    <div className="flex items-center gap-3 pb-2">
                      <img
                        src={getAssetUrl(selectedUser.recruiter_profile.company_logo_url)}
                        alt={selectedUser.recruiter_profile.company_name}
                        className="w-12 h-12 rounded-xl object-cover border border-sky-200 dark:border-cyan-500/30"
                      />
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {selectedUser.recruiter_profile.company_name}
                        </p>
                        <p className="text-slate-500">{selectedUser.recruiter_profile.location || 'Location not set'}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Company</span>
                    <span className="font-semibold">{selectedUser.recruiter_profile.company_name}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Website</span>
                    <span className="font-semibold truncate max-w-[240px]">
                      {selectedUser.recruiter_profile.company_website || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Contact Email</span>
                    <span className="font-semibold">{selectedUser.recruiter_profile.contact_email || '—'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Contact Phone</span>
                    <span className="font-semibold">{selectedUser.recruiter_profile.contact_phone || '—'}</span>
                  </div>
                  {selectedUser.recruiter_profile.company_description && (
                    <div className="pt-1 border-t border-slate-200/70 dark:border-cyan-500/20">
                      <span className="text-slate-500 block mb-0.5">Description</span>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        {selectedUser.recruiter_profile.company_description}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {selectedUser.recruiter_profile && (
              <div className="p-4 rounded-xl border border-cyan-400/35 bg-cyan-500/5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Company Verification Decision
                  </span>
                  <span className="text-[11px] font-semibold uppercase text-cyan-700 dark:text-cyan-300">
                    Current: {selectedUser.recruiter_profile.verification_status || 'pending'}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Optional verification note or rejection reason..."
                  className="w-full px-3 py-2 glass-input rounded-xl text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyUserId === selectedUser.id}
                    onClick={() => handleVerifyRecruiter(selectedUser, 'verified')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    <BadgeCheck className="w-3.5 h-3.5" /> Approve &amp; Verify
                  </button>
                  <button
                    type="button"
                    disabled={busyUserId === selectedUser.id}
                    onClick={() => handleVerifyRecruiter(selectedUser, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        busy={bulkBusy || Boolean(busyUserId)}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
