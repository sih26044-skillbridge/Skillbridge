import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();

export const MainLayout = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLandingPage = location.pathname === '/';
  const showSidebar = isAuthenticated && !isLandingPage;

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip text-slate-900 dark:text-slate-100">
      {/* Luminous Multi-Tone Atmospheric Mesh Backdrop (Light & Dark) */}
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[linear-gradient(135deg,#eaf2ff_0%,#f1f5fe_42%,#e8f8f5_100%)] dark:bg-[linear-gradient(135deg,#050811_0%,#0b1222_45%,#07161b_100%)] transition-colors duration-300">
        <div className="absolute -top-36 -left-24 w-[34rem] h-[34rem] rounded-full bg-sky-300/45 dark:bg-sky-500/18 blur-[115px]" />
        <div className="absolute top-1/5 -right-28 w-[32rem] h-[32rem] rounded-full bg-violet-300/38 dark:bg-indigo-500/20 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/4 w-[34rem] h-[34rem] rounded-full bg-teal-300/40 dark:bg-teal-500/16 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/3 w-[22rem] h-[22rem] rounded-full bg-amber-200/30 dark:bg-violet-500/12 blur-[110px]" />
      </div>

      <Navbar
        showSidebarToggle={showSidebar}
        mobileMenuOpen={mobileMenuOpen}
        onToggleSidebar={() => setMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex-1 flex relative">
        {showSidebar && (
          <Sidebar
            mobileOpen={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
          />
        )}

        <main
          className={`flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${
            !showSidebar ? 'max-w-7xl mx-auto w-full' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>

      <footer className="bg-white/55 dark:bg-slate-950/60 backdrop-blur-xl border-t border-white/75 dark:border-slate-800/70 py-5 px-4 sm:px-6 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>SkillBridge &mdash; Academia&ndash;Industry Talent &amp; Skill Mapping Platform</span>
          <span>&copy; {CURRENT_YEAR} SkillBridge</span>
        </div>
      </footer>
    </div>
  );
};
