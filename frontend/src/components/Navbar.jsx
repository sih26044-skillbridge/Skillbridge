import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, Menu, X, Sun, Moon } from 'lucide-react';
import { NotificationBell } from './NotificationBell';

export const Navbar = ({ showSidebarToggle = false, mobileMenuOpen = false, onToggleSidebar }) => {
  const { user, isAuthenticated, isStudent, isRecruiter, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [publicMenuOpen, setPublicMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') {
      return (
        <span className="bg-violet-500/15 text-violet-800 dark:text-violet-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-violet-300/70 dark:border-violet-500/40 backdrop-blur-md">
          Admin
        </span>
      );
    }
    if (role === 'recruiter') {
      return (
        <span className="bg-teal-500/15 text-teal-800 dark:text-teal-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-teal-300/70 dark:border-teal-500/40 backdrop-blur-md">
          Recruiter
        </span>
      );
    }
    return (
      <span className="bg-sky-500/15 text-sky-800 dark:text-sky-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-sky-300/70 dark:border-sky-500/40 backdrop-blur-md">
        Student
      </span>
    );
  };

  const displayName =
    user?.student_profile?.full_name ||
    user?.recruiter_profile?.company_name ||
    user?.username;

  return (
    <header className="sticky top-0 z-30 bg-white/68 dark:bg-slate-900/75 backdrop-blur-xl border-b border-white/80 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(37,99,235,0.05)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-3">
          {/* Left: Mobile Drawer Trigger + Brand */}
          <div className="flex items-center gap-2.5">
            {showSidebarToggle && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white/75 dark:hover:bg-slate-800/75 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-[0_6px_18px_rgba(37,99,235,0.28)] group-hover:scale-[1.04] transition-transform">
                <svg
                  className="w-4 h-4 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 17V7l8-4 8 4v10l-8 4-8-4Z" />
                  <path d="M12 12v9" />
                  <path d="m12 12 8-5" />
                  <path d="M12 12 4 7" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                  Skill<span className="bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 bg-clip-text text-transparent">Bridge</span>
                </span>
                <span className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Talent &amp; Skill Network
                </span>
              </div>
            </Link>
          </div>

          {/* Right Side Navigation */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Light/Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl text-slate-700 dark:text-amber-300 bg-white/65 dark:bg-slate-800/75 hover:bg-white dark:hover:bg-slate-800 border border-white/80 dark:border-slate-700/70 shadow-xs transition-all"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 sm:gap-3">
                {(isStudent || isRecruiter) && <NotificationBell />}

                <div className="hidden sm:block">{getRoleBadge(user?.role)}</div>

                <div className="hidden md:flex flex-col text-right">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-none">
                    {displayName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user?.email}</span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 bg-white/75 dark:bg-slate-800/75 hover:bg-rose-50/90 dark:hover:bg-rose-950/50 rounded-xl border border-white/85 dark:border-slate-700/70 shadow-xs transition-all"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <>
                <div className="hidden sm:flex items-center gap-2.5">
                  <Link
                    to="/jobs"
                    className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-300 px-3 py-1.5 rounded-xl hover:bg-white/65 dark:hover:bg-slate-800/65 transition-colors"
                  >
                    Browse Jobs
                  </Link>
                  <Link
                    to="/login"
                    className="text-sm font-medium text-slate-800 dark:text-slate-100 px-3.5 py-1.5 rounded-xl bg-white/75 dark:bg-slate-800/75 hover:bg-white dark:hover:bg-slate-800 border border-white/85 dark:border-slate-700/70 shadow-xs transition-all"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register/student"
                    className="text-sm font-semibold px-4 py-1.5 rounded-xl btn-gradient"
                  >
                    Get started
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setPublicMenuOpen((prev) => !prev)}
                  aria-label="Toggle navigation menu"
                  className="sm:hidden p-2 -mr-1 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-slate-800/75"
                >
                  {publicMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Public Dropdown */}
        {!isAuthenticated && publicMenuOpen && (
          <div className="sm:hidden pb-4 pt-2 border-t border-white/60 dark:border-slate-800 space-y-2">
            <Link
              to="/jobs"
              onClick={() => setPublicMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-white/75 dark:hover:bg-slate-800/75"
            >
              Browse Jobs
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setPublicMenuOpen(false)}
                className="text-center px-3 py-2 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-800/75 border border-white/85 dark:border-slate-700"
              >
                Sign in
              </Link>
              <Link
                to="/register/student"
                onClick={() => setPublicMenuOpen(false)}
                className="text-center px-3 py-2 rounded-xl text-sm font-semibold btn-gradient"
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
