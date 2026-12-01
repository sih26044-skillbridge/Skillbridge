import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FileText,
  User,
  Target,
  Send,
  PlusCircle,
  Briefcase,
  Users,
  Search,
  X,
} from 'lucide-react';

export const Sidebar = ({ mobileOpen = false, onClose }) => {
  const { user, isStudent, isRecruiter, isAdmin } = useAuth();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onClose]);

  const studentLinks = [
    { name: 'Overview', to: '/student/dashboard', icon: LayoutDashboard },
    { name: 'Matched Roles', to: '/student/recommendations', icon: Target },
    { name: 'Resume & Parser', to: '/student/resume-upload', icon: FileText },
    { name: 'Profile & Skills', to: '/student/profile', icon: User },
    { name: 'Explore Jobs', to: '/jobs', icon: Search },
    { name: 'My Applications', to: '/student/applications', icon: Send },
  ];

  const recruiterLinks = [
    { name: 'Overview', to: '/recruiter/dashboard', icon: LayoutDashboard },
    { name: 'Post a Role', to: '/recruiter/post-job', icon: PlusCircle },
    { name: 'Manage Listings', to: '/recruiter/jobs', icon: Briefcase },
    { name: 'Browse All Jobs', to: '/jobs', icon: Search },
  ];

  const adminLinks = [
    { name: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Users Directory', to: '/admin/users', icon: Users },
    { name: 'All Job Postings', to: '/jobs', icon: Briefcase },
  ];

  let links = [];
  if (isStudent) links = studentLinks;
  else if (isRecruiter) links = recruiterLinks;
  else if (isAdmin) links = adminLinks;
  else links = [{ name: 'Browse Jobs', to: '/jobs', icon: Search }];

  const displayName =
    user?.student_profile?.full_name ||
    user?.recruiter_profile?.company_name ||
    user?.username ||
    'User';

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-6">
        <div className="flex items-center justify-between lg:hidden pb-3 border-b border-white/60">
          <span className="text-sm font-bold text-slate-900">Workspace</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white/75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Navigation
          </p>
          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                      ? 'bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white font-semibold shadow-[0_8px_20px_rgba(37,99,235,0.25)]'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-white/75'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-100' : 'text-sky-600/70'}`} />
                      <span className="truncate">{link.name}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      {user && (
        <div className="pt-4 border-t border-white/60">
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/60 border border-white/80 shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-900 truncate">{displayName}</span>
              <span className="text-[11px] text-sky-700 font-medium capitalize">{user.role}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 shrink-0 bg-white/52 dark:bg-slate-900/60 backdrop-blur-xl border-r border-white/75 dark:border-slate-800/75 min-h-[calc(100vh-4rem)] p-4 flex-col transition-colors">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 dark:bg-black/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-white/82 dark:bg-slate-900/90 backdrop-blur-2xl border-r border-white/85 dark:border-slate-700/70 h-full p-4 flex flex-col shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
