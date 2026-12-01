import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Briefcase,
  Building,
  GraduationCap,
  ArrowRight,
  CheckCircle,
  Check,
  AlertCircle,
} from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated, isStudent, isRecruiter, isAdmin } = useAuth();

  const getDashboardLink = () => {
    if (isStudent) return '/student/dashboard';
    if (isRecruiter) return '/recruiter/dashboard';
    if (isAdmin) return '/admin/dashboard';
    return '/student/dashboard';
  };

  return (
    <div className="space-y-16 sm:space-y-20 py-4 sm:py-8">
      {/* Asymmetric Midnight Blue + Cyan Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/12 border border-cyan-400/50 text-cyan-800 dark:text-cyan-300 text-xs font-semibold backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            Verified Skill Mapping &amp; Campus Hiring
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
            Hire and get hired on{' '}
            <span className="bg-gradient-to-r from-[#0e4a80] via-sky-500 to-cyan-400 dark:from-sky-300 dark:via-cyan-300 dark:to-cyan-400 bg-clip-text text-transparent">
              verified skills
            </span>
            , not guesswork.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            SkillBridge parses student resumes into normalized skill profiles, scores fit
            transparently against role requirements, and gives recruiters a structured
            hiring pipeline.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isAuthenticated ? (
              <Link
                to={getDashboardLink()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl btn-gradient text-sm font-semibold"
              >
                Open Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register/student"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl btn-gradient text-sm font-semibold"
                >
                  <GraduationCap className="w-4 h-4 text-cyan-200" />
                  Join as Student
                </Link>
                <Link
                  to="/register/recruiter"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl glass-panel hover:bg-white/90 text-slate-800 text-sm font-semibold transition-all"
                >
                  <Building className="w-4 h-4 text-cyan-500" />
                  Hire Talent
                </Link>
              </>
            )}

            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-cyan-700 dark:text-cyan-300 hover:text-cyan-500 transition-colors"
            >
              Browse open roles
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Frosted Midnight Preview Card */}
        <div className="lg:col-span-5">
          <div className="glass-panel rounded-2xl p-6 space-y-5 relative overflow-hidden border-t-2 border-t-cyan-400/80">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/75">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  Sample Skill Match Report
                </p>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Backend Engineering Intern
                </h2>
                <p className="text-xs text-slate-500">TechCorp Solutions &bull; Bengaluru</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 text-xs font-bold tabular-nums shrink-0">
                80% match
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Role readiness</span>
                <span className="font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">4 / 5 skills</span>
              </div>
              <div className="w-full h-2.5 bg-white/75 dark:bg-slate-800/80 rounded-full overflow-hidden border border-white/85 dark:border-cyan-500/20">
                <div className="h-full bg-gradient-to-r from-[#0e4a80] via-sky-500 to-cyan-400 rounded-full w-4/5" />
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Matched from Resume
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['Node.js', 'JavaScript', 'MongoDB', 'Git'].map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/14 text-emerald-900 dark:text-emerald-200 border border-emerald-400/55 font-medium"
                    >
                      <Check className="w-3 h-3 text-emerald-500" />
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Skill Gap Identified
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/12 text-rose-800 dark:text-rose-200 border border-rose-400/55 font-medium">
                  <AlertCircle className="w-3 h-3 text-rose-500" />
                  Docker
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="space-y-8 pt-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
              Workflow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Built for transparent placements
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Every recommendation and candidate ranking uses deterministic skill matching—no black boxes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl glass-card glass-card-interactive space-y-3">
            <span className="inline-block font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
              01 / RESUME PARSING
            </span>
            <h3 className="text-base font-bold text-slate-900">Extract skills in seconds</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Upload a PDF resume to automatically extract technical and soft skills, normalize acronyms, and keep your profile current.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card glass-card-interactive space-y-3">
            <span className="inline-block font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-900/12 dark:bg-blue-500/18 text-blue-900 dark:text-sky-200 border border-blue-400/45">
              02 / SKILL MATCHING
            </span>
            <h3 className="text-base font-bold text-slate-900">See exact skill gaps</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Roles are ranked by matched skills over total required skills so students know both where they fit and what to learn next.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-card glass-card-interactive space-y-3">
            <span className="inline-block font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
              03 / HIRING PIPELINE
            </span>
            <h3 className="text-base font-bold text-slate-900">Structured review stages</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Recruiters inspect candidate profiles, match breakdowns, and PDF resumes while updating status from Applied through Selected.
            </p>
          </div>
        </div>
      </section>

      {/* Role Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 sm:p-8 rounded-2xl glass-panel space-y-5 border-t-2 border-t-cyan-400/80">
          <div className="flex items-center gap-3 text-slate-900">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-cyan-600 dark:text-cyan-300" />
            </div>
            <h3 className="text-lg font-bold">For Students &amp; Graduates</h3>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Parse PDF resumes with automatic technical and soft-skill extraction</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Spot missing required skills before applying to roles</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Track live application status updates from recruiters</span>
            </li>
          </ul>

          <div className="pt-1">
            <Link
              to="/register/student"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
            >
              Create student account <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-2xl glass-panel space-y-5 border-t-2 border-t-blue-500/75">
          <div className="flex items-center gap-3 text-slate-900">
            <div className="w-10 h-10 rounded-xl bg-blue-900/12 dark:bg-blue-500/18 border border-blue-400/45 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-blue-800 dark:text-sky-300" />
            </div>
            <h3 className="text-lg font-bold">For Recruiting Teams</h3>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Publish internships and full-time roles with structured skill tags</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Review full candidate profiles, portfolios, and uploaded PDFs</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>Filter and advance applicants across recruitment stages with feedback</span>
            </li>
          </ul>

          <div className="pt-1">
            <Link
              to="/register/recruiter"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
            >
              Create recruiter account <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
