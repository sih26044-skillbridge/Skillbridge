import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Megaphone } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/auth.service';

const CURRENT_YEAR = new Date().getFullYear();

export const MainLayout = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [maintenanceBanner, setMaintenanceBanner] = useState('');

  useEffect(() => {
    let active = true;
    authService
      .getPlatformConfig()
      .then((cfg) => {
        if (active) {
          setMaintenanceBanner(cfg?.maintenance_banner || '');
        }
      })
      .catch(() => {
        // Non-blocking banner lookup
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const isLandingPage = location.pathname === '/';
  const showSidebar = isAuthenticated && !isLandingPage;

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip text-[#0b1938] dark:text-sky-50">
      {/* Midnight Blue + Cyan Atmospheric Mesh Backdrop */}
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[linear-gradient(135deg,#e8f1ff_0%,#eef8ff_45%,#e0f7fa_100%)] dark:bg-[linear-gradient(135deg,#030817_0%,#081433_48%,#041b2d_100%)] transition-colors duration-300">
        <div className="absolute -top-36 -left-24 w-[34rem] h-[34rem] rounded-full bg-cyan-300/45 dark:bg-cyan-500/22 blur-[115px]" />
        <div className="absolute top-1/5 -right-28 w-[32rem] h-[32rem] rounded-full bg-blue-400/32 dark:bg-blue-700/28 blur-[120px]" />
        <div className="absolute -bottom-32 left-1/4 w-[34rem] h-[34rem] rounded-full bg-sky-300/40 dark:bg-cyan-400/18 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/3 w-[22rem] h-[22rem] rounded-full bg-cyan-200/35 dark:bg-blue-500/16 blur-[110px]" />
      </div>

      <Navbar
        showSidebarToggle={showSidebar}
        mobileMenuOpen={mobileMenuOpen}
        onToggleSidebar={() => setMobileMenuOpen((prev) => !prev)}
      />

      {maintenanceBanner && (
        <div className="relative z-20 bg-gradient-to-r from-[#0b2250] via-[#0e4a80] to-cyan-600 text-white px-4 py-2 text-xs sm:text-sm font-medium text-center flex items-center justify-center gap-2 shadow-sm">
          <Megaphone className="w-4 h-4 text-cyan-200 shrink-0" />
          <span>{maintenanceBanner}</span>
        </div>
      )}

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

      <footer className="relative z-10 bg-white/60 dark:bg-[#060f26]/75 backdrop-blur-xl border-t border-sky-200/70 dark:border-cyan-500/20 py-5 px-4 sm:px-6 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-sky-200/80">
          <span>SkillBridge &mdash; Academia&ndash;Industry Talent &amp; Skill Mapping Platform</span>
          <span>&copy; {CURRENT_YEAR} SkillBridge</span>
        </div>
      </footer>
    </div>
  );
};
