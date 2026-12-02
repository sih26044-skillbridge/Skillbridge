import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/student.service';
import { recommendationService } from '../services/recommendation.service';
import { applicationService } from '../services/application.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import { CompanyDetailsModal } from '../components/CompanyDetailsModal';
import { BookmarkButton } from '../components/BookmarkButton';
import { useToast } from '../context/ToastContext';
import {
  FileText,
  Briefcase,
  ArrowRight,
  Building,
  MapPin,
  Plus,
  Target,
  TrendingUp,
  Send,
  Award,
  FolderKanban,
  Loader2,
  CheckCircle,
} from 'lucide-react';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const { notify } = useToast();
  const [profile, setProfile] = useState(null);
  const [selectedCompanyJob, setSelectedCompanyJob] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extractingProjects, setExtractingProjects] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [profileData, recData, appData] = await Promise.all([
          studentService.getProfile(),
          recommendationService.getRecommendations(),
          applicationService.getMyApplications(),
        ]);
        setProfile(profileData);
        setRecommendations(recData.recommendations || []);
        setApplications(appData || []);
      } catch (err) {
        notify('Failed to load dashboard metrics.', 'error');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [notify]);

  if (loading) {
    return <LoadingSpinner text="Loading your workspace..." size="lg" />;
  }

  const studentSkills = profile?.skills || [];
  const softSkills = profile?.soft_skills || [];
  const topRecommendations = recommendations.slice(0, 3);
  const recentApplications = applications.slice(0, 3);
  const activeApplicationsCount = applications.filter((application) =>
    ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'].includes(application.status)
  ).length;
  const appliedJobIds = new Set(
    applications.map((a) => a.job_id || a.job_details?.id).filter(Boolean)
  );

  const handleExtractProjects = async () => {
    setExtractingProjects(true);
    try {
      const result = await studentService.extractProjects();
      setProfile((current) => ({ ...current, projects: result.projects || [] }));
      notify(result.message || 'Projects extracted successfully.', 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Could not extract projects from your resume.', 'error');
    } finally {
      setExtractingProjects(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      Applied: 'bg-sky-500/12 text-sky-800 border-sky-300/65',
      'Under Review': 'bg-amber-500/15 text-amber-900 border-amber-300/70',
      Shortlisted: 'bg-indigo-500/15 text-indigo-800 border-indigo-300/70',
      'Interview Scheduled': 'bg-violet-500/15 text-violet-900 border-violet-300/70',
      Selected: 'bg-emerald-500/15 text-emerald-900 border-emerald-300/70 font-semibold',
      Rejected: 'bg-rose-500/12 text-rose-800 border-rose-300/70',
      Withdrawn: 'bg-slate-500/12 text-slate-700 border-slate-300/70 dark:text-slate-200 dark:border-slate-500/40',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles[status] || 'bg-white/80 text-slate-700 border-white/90'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Student Workspace
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">
            Welcome back, {profile?.full_name || user?.username}
          </h1>
          <p className="text-sm text-slate-600">
            {[profile?.college, profile?.preferred_role].filter(Boolean).join(' • ') ||
              'Keep your resume and skills updated to surface stronger role matches.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/student/resume-upload"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-gradient font-semibold text-xs sm:text-sm"
          >
            <FileText className="w-4 h-4" />
            Upload PDF Resume
          </Link>
          <Link
            to="/student/recommendations"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-subtle hover:bg-white/90 text-cyan-800 dark:text-cyan-200 font-semibold text-xs sm:text-sm transition-all"
          >
            <Target className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            All Matches ({recommendations.length})
          </Link>
        </div>
      </div>

      {/* Color-Coded KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Verified Skills</p>
            <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 mt-0.5 tabular-nums">{studentSkills.length}</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-900/12 dark:bg-blue-500/18 border border-blue-400/50 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Matched Roles</p>
            <p className="text-2xl font-bold text-blue-800 dark:text-sky-300 mt-0.5 tabular-nums">{recommendations.length}</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-300/60 text-emerald-600 flex items-center justify-center shrink-0">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Active Applications</p>
            <p className="text-2xl font-bold text-emerald-700 mt-0.5 tabular-nums">{activeApplicationsCount}</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl glass-card flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/55 text-sky-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Resumes Parsed</p>
            <p className="text-2xl font-bold text-sky-700 dark:text-cyan-300 mt-0.5 tabular-nums">{profile?.resumes_count || 0}</p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Top Matched Opportunities</h2>
              <p className="text-xs text-slate-500">
                Ranked by matched required skills over total required skills
              </p>
            </div>
            <Link
              to="/student/recommendations"
              className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1 shrink-0"
            >
              View all ({recommendations.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topRecommendations.length === 0 ? (
            <div className="p-8 rounded-2xl glass-panel text-center space-y-3">
              <Briefcase className="w-9 h-9 text-cyan-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">No job matches yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Upload your PDF resume or add skills to your profile to rank matching roles.
              </p>
              <Link
                to="/student/resume-upload"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
              >
                Upload resume
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {topRecommendations.map((item) => {
                const job = item.job;
                return (
                  <div
                    key={job.id}
                    className="p-5 rounded-2xl glass-card glass-card-interactive space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/14 text-cyan-900 dark:text-cyan-200 border border-cyan-400/55">
                          {job.job_type}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 pt-0.5">
                          <Link to={`/jobs/${job.id}`} className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors">
                            {job.title}
                          </Link>
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <button
                            type="button"
                            onClick={() => setSelectedCompanyJob(job)}
                            title="View company details"
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 font-medium hover:text-cyan-600 dark:hover:text-cyan-300 underline decoration-cyan-500/35 underline-offset-2 transition-colors cursor-pointer"
                          >
                            <Building className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                            {job.company_name}
                          </button>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> {job.location}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-start justify-between gap-3 sm:flex-col sm:items-end">
                        <BookmarkButton jobId={job.id} />
                        <MatchScoreBadge score={item.match_score} showBar={false} />
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-white/70 text-xs">
                      {item.matched_skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-emerald-800 font-semibold mr-1">Matched:</span>
                          {item.matched_skills.map((s) => (
                            <SkillBadge key={s} name={s} variant="matched" size="sm" />
                          ))}
                        </div>
                      )}
                      {item.missing_skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-rose-700 font-semibold mr-1">Missing:</span>
                          {item.missing_skills.map((s) => (
                            <SkillBadge key={s} name={s} variant="missing" size="sm" />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-emerald-800 bg-emerald-500/10 border border-emerald-300/50 px-2.5 py-0.5 rounded-full">
                        {job.salary_range || 'Competitive'}
                      </span>
                      {job.has_applied || appliedJobIds.has(job.id) ? (
                        <Link
                          to={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-900 border border-emerald-300/75 hover:bg-emerald-500/22 transition-colors"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          Applied
                        </Link>
                      ) : (
                        <Link
                          to={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl btn-gradient"
                        >
                          Review &amp; apply <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Technical Skills */}
          <div className="p-5 rounded-2xl glass-panel space-y-4 border-t-2 border-t-cyan-400/80">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Technical Skills</h3>
                <p className="text-xs text-cyan-700 dark:text-cyan-300 font-medium">{studentSkills.length} on profile</p>
              </div>
              <Link
                to="/student/profile"
                className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline flex items-center gap-1"
              >
                Manage <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {studentSkills.length === 0 ? (
              <div className="text-center py-4 space-y-2">
                <p className="text-xs text-slate-500">No skills added yet.</p>
                <Link
                  to="/student/resume-upload"
                  className="inline-block text-xs font-semibold text-cyan-700 dark:text-cyan-300 underline"
                >
                  Upload your resume
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                {studentSkills.map((sk) => (
                  <SkillBadge key={sk.id} name={sk.name} variant="default" size="sm" />
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-white/70 dark:border-cyan-500/20 flex justify-between items-center text-xs">
              <Link
                to="/student/resume-upload"
                className="text-cyan-700 dark:text-cyan-300 font-medium hover:underline flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" /> Parse PDF
              </Link>
              <Link
                to="/student/profile"
                className="text-slate-600 font-medium hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add skill
              </Link>
            </div>
          </div>

          {/* Projects from Your CV */}
          <div className="p-5 rounded-2xl glass-panel space-y-4 border-t-2 border-t-blue-500/75">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Projects from Your CV</h3>
                <p className="text-xs text-blue-700 dark:text-sky-300 font-medium">
                  {profile?.projects?.length || 0} descriptive project entries
                </p>
              </div>
              <button
                type="button"
                onClick={handleExtractProjects}
                disabled={extractingProjects || !profile?.resumes_count}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/12 border border-cyan-400/55 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold disabled:opacity-50 disabled:pointer-events-none transition-colors shrink-0"
              >
                {extractingProjects ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderKanban className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
                )}
                {extractingProjects ? 'Extracting...' : 'Extract Projects'}
              </button>
            </div>

            {profile?.projects?.length > 0 ? (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {profile.projects.map((project, index) => (
                  <article key={`${project.title}-${index}`} className="p-3 rounded-xl glass-subtle space-y-1">
                    <h4 className="text-xs font-bold text-slate-900">{project.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                      {project.description}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {profile?.resumes_count
                  ? 'Click “Extract Projects” to find project descriptions in your latest CV.'
                  : 'Upload your CV first, then extract its project descriptions here.'}
              </p>
            )}
          </div>

          {/* Resume-extracted Soft Skills */}
          <div className="p-5 rounded-2xl glass-panel space-y-3 border-t-2 border-t-cyan-400/80">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Soft Skills</h3>
                <p className="text-xs text-cyan-700 dark:text-cyan-300 font-medium">
                  {softSkills.length} extracted from resume
                </p>
              </div>
              <Award className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>

            {softSkills.length === 0 ? (
              <div className="py-2 space-y-1.5">
                <p className="text-xs text-slate-500">
                  No soft skills detected yet. Upload a resume mentioning skills like communication or teamwork.
                </p>
                <Link
                  to="/student/resume-upload"
                  className="inline-block text-xs font-semibold text-cyan-700 dark:text-cyan-300 underline"
                >
                  Parse your resume
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {softSkills.map((skill) => (
                  <SkillBadge key={skill} name={skill} variant="neutral" size="sm" />
                ))}
              </div>
            )}
          </div>

          {/* Recent Applications */}
          <div className="p-5 rounded-2xl glass-panel space-y-4 border-t-2 border-t-sky-400/80">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Recent Applications</h3>
              <Link
                to="/student/applications"
                className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
              >
                View all ({applications.length})
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <p className="text-xs text-slate-500 py-2 text-center">
                No applications submitted yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentApplications.map((app) => (
                  <div
                    key={app.id}
                    className="p-3 rounded-xl glass-subtle text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 truncate">
                        {app.job_details?.title}
                      </span>
                      {getStatusBadge(app.status)}
                    </div>
                    <div className="flex items-center justify-between text-slate-500 text-[11px]">
                      <span className="truncate">{app.job_details?.company_name}</span>
                      <span className="shrink-0 tabular-nums">
                        {app.status === 'Withdrawn' && app.withdrawn_at
                          ? `Withdrawn ${new Date(app.withdrawn_at).toLocaleDateString()}`
                          : new Date(app.applied_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <CompanyDetailsModal
        job={selectedCompanyJob}
        onClose={() => setSelectedCompanyJob(null)}
      />
    </div>
  );
};
