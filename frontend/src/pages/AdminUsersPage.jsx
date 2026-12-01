import React, { useState, useEffect } from 'react';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import {
  Users,
  Search,
  GraduationCap,
  Building,
  Shield,
  Filter,
  CheckCircle,
  Calendar,
  Mail,
} from 'lucide-react';

export const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const data = await adminService.getUsers(roleFilter);
        setUsers(data || []);
      } catch (err) {
        console.error('Failed to load users:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [roleFilter]);

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    const username = (u.username || '').toLowerCase();
    const email = (u.email || '').toLowerCase();
    const fullName = (u.student_profile?.full_name || '').toLowerCase();
    const college = (u.student_profile?.college || '').toLowerCase();
    const company = (u.recruiter_profile?.company_name || '').toLowerCase();
    return (
      username.includes(q) ||
      email.includes(q) ||
      fullName.includes(q) ||
      college.includes(q) ||
      company.includes(q)
    );
  });

  const totalStudents = users.filter((u) => u.role === 'student').length;
  const totalRecruiters = users.filter((u) => u.role === 'recruiter').length;
  const totalAdmins = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-sky-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/12 text-sky-800 border border-sky-300/60">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Platform Users</h1>
          <p className="text-sm text-slate-600">
            Search and filter registered students, recruiters, and administrators.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-sky-500/12 border border-sky-300/60 text-xs font-semibold text-sky-900 tabular-nums">
          {users.length} total accounts
        </div>
      </div>

      {/* Role KPI Filters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setRoleFilter('')}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === '' ? 'ring-2 ring-blue-500/50 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">All Users</p>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">{users.length}</p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter('student')}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'student' ? 'ring-2 ring-sky-500/50 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Students</p>
            <GraduationCap className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-sky-700 mt-1.5 tabular-nums">{totalStudents}</p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter('recruiter')}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'recruiter' ? 'ring-2 ring-teal-500/50 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recruiters</p>
            <Building className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-teal-700 mt-1.5 tabular-nums">{totalRecruiters}</p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter('admin')}
          className={`text-left p-4 sm:p-5 rounded-2xl glass-card transition-all ${
            roleFilter === 'admin' ? 'ring-2 ring-violet-500/50 bg-white/85' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Admins</p>
            <Shield className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-2xl font-bold text-violet-700 mt-1.5 tabular-nums">{totalAdmins}</p>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-sky-600/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search username, email, college, company..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 shrink-0">
            <Filter className="w-3.5 h-3.5 text-sky-600" /> Role:
          </span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 glass-input rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="recruiter">Recruiters</option>
            <option value="admin">Administrators</option>
          </select>
        </div>
      </div>

      {/* Users List */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-900">No users match your search</p>
          <p className="text-xs text-slate-500">Adjust your search query or role filter.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filteredUsers.map((u) => {
              const roleBadge =
                u.role === 'admin'
                  ? 'bg-violet-500/12 text-violet-900 border-violet-300/60'
                  : u.role === 'recruiter'
                    ? 'bg-teal-500/12 text-teal-900 border-teal-300/60'
                    : 'bg-sky-500/12 text-sky-900 border-sky-300/60';
              return (
                <div key={u.id} className="p-4 rounded-2xl glass-card space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{u.username}</p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${roleBadge}`}>
                      {u.role}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 pt-2 border-t border-white/70">
                    {u.student_profile
                      ? `${u.student_profile.full_name}${u.student_profile.college ? ` • ${u.student_profile.college}` : ''}`
                      : u.recruiter_profile
                        ? u.recruiter_profile.company_name
                        : 'No profile details'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 border-b border-white/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Profile Details</th>
                    <th className="px-6 py-3.5">Joined</th>
                    <th className="px-6 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60">
                  {filteredUsers.map((u) => {
                    const initials = (u.username || 'U').slice(0, 2).toUpperCase();
                    const roleBadge =
                      u.role === 'admin'
                        ? 'bg-violet-500/12 text-violet-900 border-violet-300/60'
                        : u.role === 'recruiter'
                          ? 'bg-teal-500/12 text-teal-900 border-teal-300/60'
                          : 'bg-sky-500/12 text-sky-900 border-sky-300/60';

                    const avatarGrad =
                      u.role === 'admin'
                        ? 'from-violet-500 to-indigo-600'
                        : u.role === 'recruiter'
                        ? 'from-teal-500 to-emerald-600'
                        : 'from-sky-500 to-blue-600';

                    const joinedDate = u.date_joined
                      ? new Date(u.date_joined).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                      : '—';

                    return (
                      <tr key={u.id} className="hover:bg-white/55 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${avatarGrad} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs`}>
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

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${roleBadge}`}
                          >
                            {u.role === 'student' && <GraduationCap className="w-3 h-3 mr-1" />}
                            {u.role === 'recruiter' && <Building className="w-3 h-3 mr-1" />}
                            {u.role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
                            {u.role}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-xs">
                          {u.student_profile ? (
                            <div>
                              <p className="font-semibold text-slate-900">{u.student_profile.full_name}</p>
                              <p className="text-slate-500">
                                {u.student_profile.college
                                  ? `${u.student_profile.college}${u.student_profile.degree ? ` • ${u.student_profile.degree}` : ''
                                  }`
                                  : 'Academic details not specified'}
                              </p>
                            </div>
                          ) : u.recruiter_profile ? (
                            <div>
                              <p className="font-semibold text-slate-900">
                                {u.recruiter_profile.company_name}
                              </p>
                              <p className="text-slate-500">
                                {u.recruiter_profile.location || 'Location not specified'}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No extra profile info</span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-xs text-slate-500 tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {joinedDate}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/12 text-emerald-900 border border-emerald-300/70">
                              <CheckCircle className="w-3 h-3" /> Active
                            </span>
                            {u.is_staff && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-500/12 text-violet-800 border border-violet-300/60">
                                Staff
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
