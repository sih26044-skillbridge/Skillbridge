import React, { useState, useEffect } from 'react';
import { adminService } from '../services/admin.service';
import { authService } from '../services/auth.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { Settings, ShieldCheck, KeyRound, Save, Lock } from 'lucide-react';

export const AdminSettingsPage = () => {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [settings, setSettings] = useState({
    require_recruiter_approval: false,
    max_active_jobs_per_recruiter: 25,
    allow_student_registration: true,
    allow_recruiter_registration: true,
    maintenance_banner: '',
  });

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getSettings()
      .then((res) => {
        if (!active || !res) return;
        setSettings({
          require_recruiter_approval: Boolean(res.require_recruiter_approval),
          max_active_jobs_per_recruiter: res.max_active_jobs_per_recruiter ?? 25,
          allow_student_registration:
            res.allow_student_registration !== undefined ? Boolean(res.allow_student_registration) : true,
          allow_recruiter_registration:
            res.allow_recruiter_registration !== undefined ? Boolean(res.allow_recruiter_registration) : true,
          maintenance_banner: res.maintenance_banner || '',
        });
      })
      .catch(() => {
        if (active) notify('Failed to load platform settings.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminService.updateSettings(settings);
      notify(res.message || 'Platform settings saved.', 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password.length < 6) {
      notify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      notify('New passwords do not match.', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await authService.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      notify(res.message || 'Password updated.', 'success');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update password.', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Platform Settings &amp; Security
          </h1>
          <p className="text-sm text-slate-600 dark:text-sky-100/70">
            Configure recruiter approval rules, registration controls, global banners, and admin account security.
          </p>
        </div>
      </div>

      {/* Platform Governance Settings */}
      <form onSubmit={handleSaveSettings} className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          <span>Platform Governance Controls</span>
        </div>

        <div className="space-y-4">
          <label className="flex items-start justify-between gap-4 p-4 rounded-xl glass-subtle cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Require Recruiter Verification Before Posting Jobs
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                When enabled, new or pending recruiters must be verified in Users Directory before publishing roles.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.require_recruiter_approval}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, require_recruiter_approval: e.target.checked }))
              }
              className="mt-1 h-4 w-4 rounded border-cyan-400 accent-cyan-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-4 rounded-xl glass-subtle cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Allow New Student Signups
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Disable temporarily to pause student account registration.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.allow_student_registration}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, allow_student_registration: e.target.checked }))
              }
              className="mt-1 h-4 w-4 rounded border-cyan-400 accent-cyan-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-4 rounded-xl glass-subtle cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Allow New Recruiter Signups
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Disable temporarily to restrict new employer onboarding.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.allow_recruiter_registration}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, allow_recruiter_registration: e.target.checked }))
              }
              className="mt-1 h-4 w-4 rounded border-cyan-400 accent-cyan-600"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Max Active Jobs Per Recruiter (0 = unlimited)
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={settings.max_active_jobs_per_recruiter}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    max_active_jobs_per_recruiter: Number(e.target.value),
                  }))
                }
                className="w-full px-3.5 py-2 glass-input rounded-xl text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Global Announcement / Maintenance Banner
              </label>
              <input
                type="text"
                maxLength={300}
                value={settings.maintenance_banner}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, maintenance_banner: e.target.value }))
                }
                placeholder="Leave blank to hide banner across app"
                className="w-full px-3.5 py-2 glass-input rounded-xl text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-gradient text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Admin Account Password Security */}
      <form onSubmit={handleChangePassword} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <KeyRound className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          <span>Admin Account Security</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwords.current_password}
              onChange={(e) =>
                setPasswords((prev) => ({ ...prev, current_password: e.target.value }))
              }
              className="w-full px-3.5 py-2 glass-input rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.new_password}
              onChange={(e) =>
                setPasswords((prev) => ({ ...prev, new_password: e.target.value }))
              }
              className="w-full px-3.5 py-2 glass-input rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.confirm_password}
              onChange={(e) =>
                setPasswords((prev) => ({ ...prev, confirm_password: e.target.value }))
              }
              className="w-full px-3.5 py-2 glass-input rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={changingPassword}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 text-sm font-semibold disabled:opacity-50"
          >
            <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            {changingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
