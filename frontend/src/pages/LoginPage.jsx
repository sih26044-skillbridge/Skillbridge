import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User, AlertCircle, ArrowRight } from 'lucide-react';

export const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(username, password);
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'recruiter') {
        navigate('/recruiter/dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (u, p) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center py-8 px-2 sm:px-4">
      <div className="max-w-md w-full space-y-6">
        <div className="space-y-1.5 text-center sm:text-left">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to SkillBridge</h1>
          <p className="text-sm text-slate-600">
            Access your skill profile, job matches, or hiring pipeline.
          </p>
        </div>

        <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-5 border-t-2 border-t-sky-400/75">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-300/70 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username or email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sky-600/70">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="arjun_student or you@domain.com"
                  className="w-full pl-10 pr-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sky-600/70">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 glass-input rounded-xl text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Compact Demo Account Fillers */}
          <div className="pt-4 border-t border-white/60 space-y-2.5">
            <p className="text-[11px] font-medium text-slate-500">Demo credentials quick-fill</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('arjun_student', 'student123')}
                className="py-1.5 px-2 rounded-lg bg-sky-500/10 border border-sky-300/60 hover:bg-sky-500/20 text-sky-800 text-xs font-semibold transition-colors"
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('techcorp_recruiter', 'recruiter123')}
                className="py-1.5 px-2 rounded-lg bg-teal-500/10 border border-teal-300/60 hover:bg-teal-500/20 text-teal-800 text-xs font-semibold transition-colors"
              >
                Recruiter
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('admin', 'admin123')}
                className="py-1.5 px-2 rounded-lg bg-violet-500/10 border border-violet-300/60 hover:bg-violet-500/20 text-violet-800 text-xs font-semibold transition-colors"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-white/60 text-center text-xs text-slate-600">
            New to SkillBridge?{' '}
            <Link to="/register/student" className="font-semibold text-blue-700 hover:underline">
              Create student
            </Link>{' '}
            or{' '}
            <Link to="/register/recruiter" className="font-semibold text-teal-700 hover:underline">
              recruiter account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
