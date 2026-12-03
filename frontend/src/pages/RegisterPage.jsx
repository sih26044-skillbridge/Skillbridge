
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AuthBackground } from '../components/AuthBackground';
import {
  GraduationCap,
  Building,
  User,
  Mail,
  Lock,
  MapPin,
  School,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';

export const RegisterPage = ({ initialRole = 'student' }) => {
  const [role, setRole] = useState(initialRole);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [college, setCollege] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    const payload = {
      role,
      username: username.trim(),
      email: email.trim(),
      password,
      location: location.trim(),
      ...(role === 'student'
        ? { full_name: fullName.trim(), college: college.trim() }
        : {}),
      ...(role === 'recruiter'
        ? { company_name: companyName.trim() }
        : {}),
    };

    try {
      const user = await register(payload);

      notify('Account created successfully.', 'success');

      if (user.role === 'recruiter') {
        navigate('/recruiter/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      const resp = err.response?.data;

      if (resp) {
        if (typeof resp === 'string') {
          setError(resp);
        } else if (resp.detail) {
          setError(resp.detail);
        } else {
          const errors = Object.entries(resp)
            .map(([field, msgs]) =>
              `${field}: ${Array.isArray(msgs) ? msgs.join(' ') : msgs}`
            )
            .join(' | ');

          setError(errors || 'Registration failed.');
        }
      } else {
        setError('Network error. Please verify the backend server is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-3.5 py-2.5 glass-input rounded-xl text-sm';

  return (
    <div className="relative min-h-[82vh] flex items-center justify-center py-8 px-2 sm:px-4">
      <AuthBackground />

      <div className="relative z-10 max-w-lg w-full space-y-5">
        <div className="space-y-1.5 text-center sm:text-left">
          <h1 className="text-2xl font-bold text-slate-900">
            Create your SkillBridge account
          </h1>
          <p className="text-sm text-slate-600">
            Choose your account type to get started.
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 glass-subtle rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setRole('student')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              role === 'student'
                ? 'btn-gradient'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Student
          </button>

          <button
            type="button"
            onClick={() => setRole('recruiter')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
              role === 'recruiter'
                ? 'btn-gradient'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building className="w-4 h-4" />
            Recruiter
          </button>
        </div>

        <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-5 border-t-2 border-t-cyan-400/80">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/60 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {role === 'student' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full name
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600 dark:text-cyan-400">
                    <User className="w-4 h-4" />
                  </div>

                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Arjun Sharma"
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company or organization name
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600 dark:text-cyan-400">
                    <Building className="w-4 h-4" />
                  </div>

                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="TechCorp Solutions"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Username
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600/80 dark:text-cyan-400/85">
                    <User className="w-4 h-4" />
                  </div>

                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="arjun_s"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email address
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600/80 dark:text-cyan-400/85">
                    <Mail className="w-4 h-4" />
                  </div>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password (min 6 characters)
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600/80 dark:text-cyan-400/85">
                  <Lock className="w-4 h-4" />
                </div>

                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 glass-input rounded-xl text-sm"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-500 hover:text-cyan-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {role === 'student' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    College or institute
                  </label>

                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600/80 dark:text-cyan-400/85">
                      <School className="w-4 h-4" />
                    </div>

                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="NIT Trichy"
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div className={role === 'recruiter' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Location
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-600/80 dark:text-cyan-400/85">
                    <MapPin className="w-4 h-4" />
                  </div>

                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bengaluru, India"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
            >
              {loading
                ? 'Creating account...'
                : `Create ${role === 'student' ? 'student' : 'recruiter'} account`}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-white/60 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
