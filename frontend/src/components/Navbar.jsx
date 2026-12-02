import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getAssetUrl } from '../services/api';
import { LogOut, Menu, X, Sun, Moon } from 'lucide-react';
import { NotificationBell } from './NotificationBell';

export const Navbar = ({ showSidebarToggle = false, mobileMenuOpen = false, onToggleSidebar }) => {
  const { user, isAuthenticated, isStudent, isRecruiter, isAdmin, logout } = useAuth();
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
        <span className="bg-blue-900/12 dark:bg-cyan-500/15 text-blue-900 dark:text-cyan-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-blue-400/45 dark:border-cyan-400/40 backdrop-blur-md">
          Admin
        </span>
      );
    }
    if (role === 'recruiter') {
      return (
        <span className="bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-cyan-400/50 dark:border-cyan-400/40 backdrop-blur-md">
          Recruiter
        </span>
      );
    }
    return (
      <span className="bg-sky-500/15 text-sky-900 dark:text-cyan-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-sky-400/50 dark:border-cyan-500/40 backdrop-blur-md">
        Student
      </span>
    );
  };

  const displayName =
    user?.student_profile?.full_name ||
    user?.recruiter_profile?.company_name ||
    user?.username;

  return (
    <header className="sticky top-0 z-30 bg-white/70 dark:bg-[#07132f]/80 backdrop-blur-xl border-b border-sky-200/75 dark:border-cyan-500/20 shadow-[0_4px_24px_rgba(11,25,56,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.45)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-3">
          {/* Left: Mobile Drawer Trigger + Brand */}
          <div className="flex items-center gap-2.5">
            {showSidebarToggle && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-700 dark:text-cyan-200 hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-white/75 dark:hover:bg-blue-950/60 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0b2250] via-[#0e4a80] to-cyan-500 flex items-center justify-center text-white shadow-[0_6px_18px_rgba(6,182,212,0.3)] border border-cyan-300/35 group-hover:scale-[1.04] transition-transform">
                <svg
                  className="w-4 h-4 text-cyan-200"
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
                <span className="text-lg font-bold tracking-tight text-[#0b1938] dark:text-white leading-none">
                  Skill<span className="bg-gradient-to-r from-[#0e4a80] to-cyan-500 dark:from-sky-300 dark:to-cyan-300 bg-clip-text text-transparent">Bridge</span>
                </span>
                <span className="hidden sm:block text-[10px] text-slate-500 dark:text-sky-300/80 font-medium mt-0.5">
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
              className="p-2 rounded-xl text-[#0b1938] dark:text-cyan-300 bg-white/75 dark:bg-[#0d1f49]/80 hover:bg-white dark:hover:bg-[#132b63] border border-sky-200/80 dark:border-cyan-500/30 shadow-xs transition-all"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-cyan-700" />}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2 sm:gap-3">
                {isStudent && (
                  <Link
                    to="/student/profile"
                    aria-label="View your profile"
                    title="Profile"
                    className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-cyan-300/70 bg-cyan-500/15 flex items-center justify-center text-xs font-bold text-cyan-900 dark:text-cyan-100"
                  >
                    {user?.student_profile?.profile_picture_url ? (
                      <img
                        src={getAssetUrl(user.student_profile.profile_picture_url)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (displayName?.charAt(0) || 'S').toUpperCase()
                    )}
                  </Link>
                )}
                {(isStudent || isRecruiter || isAdmin) && <NotificationBell />}

                <div className="hidden sm:block">{getRoleBadge(user?.role)}</div>

                <div className="hidden md:flex flex-col text-right">
                  <span className="text-sm font-semibold text-[#0b1938] dark:text-sky-50 leading-none">
                    {displayName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-sky-300/80 mt-0.5">{user?.email}</span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-sky-100 hover:text-rose-700 dark:hover:text-rose-300 bg-white/75 dark:bg-[#0d1f49]/80 hover:bg-rose-50/90 dark:hover:bg-rose-950/50 rounded-xl border border-sky-200/80 dark:border-cyan-500/25 shadow-xs transition-all"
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
                    className="text-sm font-medium text-slate-700 dark:text-sky-100 hover:text-cyan-700 dark:hover:text-cyan-300 px-3 py-1.5 rounded-xl hover:bg-white/65 dark:hover:bg-[#0d1f49]/60 transition-colors"
                  >
                    Browse Jobs
                  </Link>
                  <Link
                    to="/login"
                    className="text-sm font-medium text-[#0b1938] dark:text-sky-50 px-3.5 py-1.5 rounded-xl bg-white/75 dark:bg-[#0d1f49]/80 hover:bg-white dark:hover:bg-[#132b63] border border-sky-200/80 dark:border-cyan-500/30 shadow-xs transition-all"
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
                  className="sm:hidden p-2 -mr-1 rounded-xl text-slate-700 dark:text-cyan-200 hover:bg-white/75 dark:hover:bg-[#0d1f49]/60"
                >
                  {publicMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Public Dropdown */}
        {!isAuthenticated && publicMenuOpen && (
          <div className="sm:hidden pb-4 pt-2 border-t border-sky-200/60 dark:border-cyan-500/20 space-y-2">
            <Link
              to="/jobs"
              onClick={() => setPublicMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-[#0b1938] dark:text-sky-50 hover:bg-white/75 dark:hover:bg-[#0d1f49]/75"
            >
              Browse Jobs
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setPublicMenuOpen(false)}
                className="text-center px-3 py-2 rounded-xl text-sm font-medium text-[#0b1938] dark:text-sky-50 bg-white/75 dark:bg-[#0d1f49]/80 border border-sky-200/80 dark:border-cyan-500/30"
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
