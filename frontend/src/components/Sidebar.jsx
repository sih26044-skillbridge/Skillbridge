
import React, { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAssetUrl } from '../services/api';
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
  GraduationCap,
  MessageSquare,
  BarChart3,
  Building,
  Tags,
  ClipboardList,
  Settings,
  Bookmark,
  History,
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
    { name: 'Career Insights', to: '/student/career-insights', icon: BarChart3 },
    { name: 'Matched Roles', to: '/student/recommendations', icon: Target },
    { name: 'Learning Roadmap', to: '/student/roadmap', icon: GraduationCap },
    { name: 'Resume & Parser', to: '/student/resume-upload', icon: FileText },
    { name: 'Profile & Skills', to: '/student/profile', icon: User },
    { name: 'Explore Jobs', to: '/jobs', icon: Search },
    { name: 'My Applications', to: '/student/applications', icon: Send },
    { name: 'Saved Jobs', to: '/student/saved-jobs', icon: Bookmark },
    { name: 'Feedback', to: '/student/feedback', icon: MessageSquare },
  ];

  const recruiterLinks = [
    { name: 'Overview', to: '/recruiter/dashboard', icon: LayoutDashboard },
    { name: 'Post a Role', to: '/recruiter/post-job', icon: PlusCircle },
    { name: 'Manage Listings', to: '/recruiter/jobs', icon: Briefcase },
    { name: 'All Applicants', to: '/recruiter/applicants', icon: Users },
    { name: 'Company Profile', to: '/recruiter/profile', icon: Building },
    { name: 'Browse All Jobs', to: '/jobs', icon: Search },
    { name: 'Feedback', to: '/recruiter/feedback', icon: MessageSquare },
  ];

  const adminLinks = [
    { name: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Users Directory', to: '/admin/users', icon: Users },
    { name: 'Job Moderation', to: '/admin/jobs', icon: Briefcase },
    { name: 'All Applications', to: '/admin/applications', icon: ClipboardList },
    { name: 'Skill Catalog', to: '/admin/skills', icon: Tags },
    { name: 'Manage Feedback', to: '/admin/feedback', icon: MessageSquare },
    { name: 'Audit Log', to: '/admin/audit-logs', icon: History },
    { name: 'Platform Settings', to: '/admin/settings', icon: Settings },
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
        <div className="flex items-center justify-between lg:hidden pb-3 border-b border-sky-200/60 dark:border-cyan-500/20">
          <span className="text-sm font-bold text-[#0b1938] dark:text-white">
            Workspace
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-slate-600 dark:text-cyan-200 hover:text-slate-900 dark:hover:text-white hover:bg-white/75 dark:hover:bg-blue-950/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <p className="px-3 text-[11px] font-semibold text-slate-400 dark:text-cyan-400/70 uppercase tracking-wider mb-2">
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
                      ? 'bg-gradient-to-r from-[#0b2250] via-[#0e4a80] to-cyan-600 text-white font-semibold shadow-[0_8px_22px_rgba(6,182,212,0.28)] border border-cyan-400/35'
                      : 'text-slate-700 dark:text-sky-100/80 hover:text-[#0b1938] dark:hover:text-white hover:bg-white/75 dark:hover:bg-[#0e204b]/80'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive
                          ? 'text-cyan-200'
                          : 'text-cyan-600 dark:text-cyan-400/80'
                          }`}
                      />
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
        <div className="pt-4 border-t border-sky-200/60 dark:border-cyan-500/20">
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl glass-subtle">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0b2250] to-cyan-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs border border-cyan-300/40 overflow-hidden">
              {user?.student_profile?.profile_picture_url || user?.recruiter_profile?.company_logo_url ? (
                <img
                  src={getAssetUrl(
                    user?.student_profile?.profile_picture_url ||
                    user?.recruiter_profile?.company_logo_url
                  )}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </div>

            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-[#0b1938] dark:text-sky-50 truncate">
                {displayName}
              </span>

              <span className="text-[11px] text-cyan-700 dark:text-cyan-300 font-medium capitalize">
                {user.role}
              </span>
            </div>
            {isRecruiter && (
              <Link
                to="/recruiter/profile"
                aria-label="Company profile settings"
                title="Company profile settings"
                className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-cyan-500/10 hover:text-cyan-700 dark:text-sky-200 dark:hover:text-cyan-300 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex sticky top-16 self-start w-64 h-[calc(100vh-4rem)] shrink-0 bg-white/52 dark:bg-[#07132f]/70 backdrop-blur-xl border-r border-sky-200/75 dark:border-cyan-500/20 p-4 flex-col transition-colors">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 dark:bg-black/65 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          <aside className="relative z-50 w-72 max-w-[82vw] bg-white/88 dark:bg-[#07132f]/95 backdrop-blur-2xl border-r border-sky-200/80 dark:border-cyan-500/25 h-full p-4 flex flex-col shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
