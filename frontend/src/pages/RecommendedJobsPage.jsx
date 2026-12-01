import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { recommendationService } from '../services/recommendation.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';
import {
  Building,
  MapPin,
  ArrowRight,
  AlertCircle,
  FileText,
  User,
  CheckCircle,
  Target,
} from 'lucide-react';

export const RecommendedJobsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const res = await recommendationService.getRecommendations();
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to compute job recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  if (loading) {
    return <LoadingSpinner text="Calculating skill match rankings..." size="lg" />;
  }

  const recommendations = data?.recommendations || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel space-y-4 border-l-4 border-l-indigo-600">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/12 text-indigo-800 border border-indigo-300/60">
              Skill Matching
            </span>
            <h1 className="text-2xl font-bold text-slate-900 pt-0.5">
              Recommended Opportunities
            </h1>
            <p className="text-sm text-slate-600">
              Open roles ranked against your verified skills profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/student/resume-upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle hover:bg-white text-slate-800 text-xs font-semibold transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-sky-700" /> Update Resume
            </Link>
            <Link
              to="/student/profile"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-gradient text-xs font-semibold"
            >
              <User className="w-3.5 h-3.5" /> Edit Skills
            </Link>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-sky-500/8 border border-sky-300/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
          <div>
            <span className="font-semibold text-sky-900">Scoring formula:</span>{' '}
            <code className="font-mono text-[11px] bg-white/85 px-2 py-0.5 rounded border border-white text-indigo-900">
              (Matched Required Skills / Total Required Skills) × 100
            </code>
          </div>
          <span className="font-semibold text-sky-800 tabular-nums shrink-0">
            {data?.student_skills_count || 0} skills on profile
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-300/70 text-rose-800 text-sm flex items-center gap-2 backdrop-blur-md">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="p-12 text-center rounded-2xl glass-panel space-y-3">
          <Target className="w-10 h-10 text-indigo-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No active recommendations</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Upload a resume or add skills to your profile to rank matching roles.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((item, index) => {
            const job = item.job;
            const rankClass =
              index === 0
                ? 'bg-amber-500/15 text-amber-800 border-amber-300/70'
                : index === 1
                ? 'bg-sky-500/15 text-sky-800 border-sky-300/70'
                : 'bg-indigo-500/12 text-indigo-800 border-indigo-300/60';
            return (
              <div
                key={job.id}
                className="p-5 sm:p-6 rounded-2xl glass-card glass-card-interactive space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-mono font-bold px-2 py-0.5 rounded-full border ${rankClass}`}>
                        #{index + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/12 text-sky-900 border border-sky-300/60 font-semibold">
                        {job.job_type}
                      </span>
                      <span className="text-slate-500 font-medium">{job.experience_level}</span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                      <Link to={`/jobs/${job.id}`} className="hover:text-blue-700 transition-colors">
                        {job.title}
                      </Link>
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1 font-semibold text-slate-800">
                        <Building className="w-3.5 h-3.5 text-sky-600" />
                        {job.company_name}
                      </span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-teal-600" />
                        {job.location}
                      </span>
                      {job.salary_range && (
                        <span className="font-semibold text-emerald-800 bg-emerald-500/10 border border-emerald-300/50 px-2 py-0.5 rounded-full">
                          {job.salary_range}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 min-w-[140px]">
                    <MatchScoreBadge score={item.match_score} showBar={true} />
                    <span className="text-[11px] text-slate-500 font-medium tabular-nums mt-1 block">
                      {item.matched_skills.length} of {item.total_required} required skills
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl glass-subtle space-y-3">
                  {item.matched_skills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-emerald-800 flex items-center gap-1 mr-1">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Matched:
                      </span>
                      {item.matched_skills.map((s) => (
                        <SkillBadge key={s} name={s} variant="matched" size="sm" />
                      ))}
                    </div>
                  )}

                  {item.missing_skills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-rose-800 flex items-center gap-1 mr-1">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600" /> Missing:
                      </span>
                      {item.missing_skills.map((s) => (
                        <SkillBadge key={s} name={s} variant="missing" size="sm" />
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-slate-600 line-clamp-1 max-w-lg">{job.description}</p>

                  <div className="shrink-0">
                    {job.has_applied ? (
                      <span className="inline-block text-xs font-semibold text-emerald-800 bg-emerald-500/14 border border-emerald-300/70 px-3 py-1.5 rounded-xl">
                        Applied
                      </span>
                    ) : (
                      <Link
                        to={`/jobs/${job.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
                      >
                        Review &amp; apply <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
