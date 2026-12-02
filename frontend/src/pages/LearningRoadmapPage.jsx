import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle,
  Circle,
  Clock,
  GraduationCap,
  RefreshCw,
  Target,
} from 'lucide-react';

import { roadmapService } from '../services/roadmap.service';
import { jobService } from '../services/job.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import { MatchScoreBadge } from '../components/MatchScoreBadge';

const getErrorMessage = (err, fallback) =>
  err.response?.data?.message ||
  err.response?.data?.detail ||
  err.message ||
  fallback;

const getJobId = (roadmap) => {
  if (!roadmap?.job) return '';

  return typeof roadmap.job === 'object'
    ? roadmap.job._id || roadmap.job.id || ''
    : roadmap.job;
};

export const LearningRoadmapPage = () => {
  const [jobs, setJobs] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [updatingMilestoneId, setUpdatingMilestoneId] = useState('');
  const [error, setError] = useState('');
  const [notification, setNotification] = useState('');
  const [milestoneFilter, setMilestoneFilter] = useState('all');

  const fetchData = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError('');

      const [jobsResponse, roadmapsResponse] = await Promise.all([
        jobService.getJobs(),
        roadmapService.getRoadmaps(),
      ]);

      const availableJobs = Array.isArray(jobsResponse)
        ? jobsResponse
        : jobsResponse?.jobs || [];

      const activeJobs = availableJobs.filter(
        (job) => job.is_active !== false
      );

      const savedRoadmaps = roadmapsResponse?.roadmaps || [];

      setJobs(activeJobs);
      setRoadmaps(savedRoadmaps);

      setSelectedJobId((currentId) => {
        if (currentId && activeJobs.some((job) => job.id === currentId)) {
          return currentId;
        }

        const existingJobId = getJobId(savedRoadmaps[0]);

        if (
          existingJobId &&
          activeJobs.some((job) => job.id === existingJobId)
        ) {
          return existingJobId;
        }

        return activeJobs[0]?.id || '';
      });
    } catch (err) {
      console.error('Failed to load roadmap data:', err);

      setError(
        getErrorMessage(
          err,
          'Unable to load jobs and learning roadmaps. Please try again.'
        )
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId),
    [jobs, selectedJobId]
  );

  const currentRoadmap = useMemo(
    () =>
      roadmaps.find(
        (roadmap) => getJobId(roadmap) === selectedJobId
      ),
    [roadmaps, selectedJobId]
  );

  const milestones = currentRoadmap?.milestones || [];

  const completedCount = milestones.filter(
    (milestone) => milestone.status === 'completed'
  ).length;

  const pendingCount = milestones.filter(
    (milestone) => milestone.status === 'pending'
  ).length;

  const progress = currentRoadmap?.progress ?? 0;

  const sortedMilestones = useMemo(
    () => [...milestones].sort((a, b) => a.order - b.order),
    [milestones]
  );

  const filteredMilestones = useMemo(() => {
    if (milestoneFilter === 'completed') {
      return sortedMilestones.filter(
        (milestone) => milestone.status === 'completed'
      );
    }

    if (milestoneFilter === 'pending') {
      return sortedMilestones.filter(
        (milestone) => milestone.status === 'pending'
      );
    }

    return sortedMilestones;
  }, [sortedMilestones, milestoneFilter]);

  const handleGenerate = async () => {
    if (!selectedJobId || generating) return;

    try {
      setGenerating(true);
      setError('');
      setNotification('');

      const response = await roadmapService.createRoadmap(selectedJobId);
      const updatedRoadmap = response.roadmap;

      setRoadmaps((current) => {
        const exists = current.some(
          (item) => item._id === updatedRoadmap._id
        );

        if (exists) {
          return current.map((item) =>
            item._id === updatedRoadmap._id ? updatedRoadmap : item
          );
        }

        return [updatedRoadmap, ...current];
      });

      setNotification(
        response.message || 'Your learning roadmap is ready.'
      );
    } catch (err) {
      console.error('Failed to generate roadmap:', err);

      setError(
        getErrorMessage(
          err,
          'Could not generate the learning roadmap. Please try again.'
        )
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleMilestoneToggle = async (milestone) => {
    if (!currentRoadmap || updatingMilestoneId) return;

    const nextStatus =
      milestone.status === 'completed' ? 'pending' : 'completed';

    try {
      setUpdatingMilestoneId(milestone._id);
      setError('');
      setNotification('');

      const response = await roadmapService.updateMilestone(
        currentRoadmap._id,
        milestone._id,
        nextStatus
      );

      const updatedRoadmap = response.roadmap;

      setRoadmaps((current) =>
        current.map((item) =>
          item._id === updatedRoadmap._id ? updatedRoadmap : item
        )
      );

      setNotification(
        nextStatus === 'completed'
          ? `${milestone.skillName} marked as completed.`
          : `${milestone.skillName} marked as pending.`
      );
    } catch (err) {
      console.error('Failed to update milestone:', err);

      setError(
        getErrorMessage(
          err,
          'Unable to update milestone status. Please try again.'
        )
      );
    } finally {
      setUpdatingMilestoneId('');
    }
  };

  if (loading) {
    return (
      <LoadingSpinner
        text="Loading your learning roadmap..."
        size="lg"
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
              <GraduationCap className="w-3.5 h-3.5" />
              Personalized Learning
            </span>

            <h1 className="text-2xl font-bold text-slate-900">
              Your Learning Roadmap
            </h1>

            <p className="text-sm text-slate-600 max-w-2xl">
              Choose a career opportunity, identify the skills you are missing,
              and follow an ordered learning plan to become job-ready.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchData()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl glass-subtle hover:bg-white text-slate-800 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="target-job"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Select your target job
            </label>

            <select
              id="target-job"
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                setMilestoneFilter('all');
                setNotification('');
                setError('');
              }}
              className="w-full px-3.5 py-3 glass-input rounded-xl text-sm"
              disabled={jobs.length === 0}
            >
              {jobs.length === 0 && (
                <option value="">No active jobs available</option>
              )}

              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} — {job.company_name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!selectedJobId || generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-gradient text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Target className="w-4 h-4" />
            {generating
              ? 'Generating...'
              : currentRoadmap
                ? 'Open My Roadmap'
                : 'Generate Roadmap'}
          </button>
        </div>

        {selectedJob && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 border-t border-white/70 dark:border-cyan-500/20 pt-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Briefcase className="w-3.5 h-3.5 text-cyan-600" />
              {selectedJob.company_name}
            </span>

            <span>{selectedJob.job_type}</span>
            <span>{selectedJob.location}</span>
            <span>
              {(selectedJob.required_skills || []).length} required skills
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-300/70 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {notification && (
        <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-300/70 text-emerald-900 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          {notification}
        </div>
      )}

      {!currentRoadmap ? (
        <div className="p-10 sm:p-14 text-center rounded-2xl glass-panel space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/12 border border-cyan-400/40 flex items-center justify-center">
            <BookOpen className="w-7 h-7 text-cyan-600 dark:text-cyan-300" />
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            No roadmap for this role yet
          </h2>

          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Select a target job above and generate your personalized learning
            roadmap based on your existing skills.
          </p>

          {jobs.length === 0 && (
            <p className="text-xs text-slate-500">
              No active jobs are currently available.
            </p>
          )}

          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:underline"
          >
            Explore available jobs <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  Your target
                </span>

                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {currentRoadmap.targetTitle}
                </h2>

                <p className="text-sm text-slate-600 mt-1">
                  {currentRoadmap.companyName}
                </p>
              </div>

              <div className="sm:text-right">
                <MatchScoreBadge
                  score={currentRoadmap.matchScore}
                  showBar={true}
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Current skill match
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-800">
                  Learning progress
                </span>

                <span className="text-sm font-bold text-cyan-800 dark:text-cyan-300 tabular-nums">
                  {progress}%
                </span>
              </div>

              <div
                className="h-3 w-full rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Learning roadmap progress"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-sky-400 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="text-xs text-slate-500">
                {completedCount} of {milestones.length} milestones completed
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-300/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle className="w-4 h-4" />
                  Matched Skills ({(currentRoadmap.matchedSkills || []).length})
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(currentRoadmap.matchedSkills || []).length > 0 ? (
                    currentRoadmap.matchedSkills.map((skill) => (
                      <SkillBadge
                        key={skill}
                        name={skill}
                        variant="matched"
                        size="sm"
                      />
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">
                      No matching skills yet.
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-rose-500/8 border border-rose-300/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4" />
                  Missing Skills ({(currentRoadmap.missingSkills || []).length})
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(currentRoadmap.missingSkills || []).length > 0 ? (
                    currentRoadmap.missingSkills.map((skill) => (
                      <SkillBadge
                        key={skill}
                        name={skill}
                        variant="missing"
                        size="sm"
                      />
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">
                      No missing skills. Great work!
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Learning Milestones
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Complete each milestone and track your progress.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'All', value: 'all', count: milestones.length },
                  { label: 'Pending', value: 'pending', count: pendingCount },
                  {
                    label: 'Completed',
                    value: 'completed',
                    count: completedCount,
                  },
                ].map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setMilestoneFilter(filter.value)}
                    aria-pressed={milestoneFilter === filter.value}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      milestoneFilter === filter.value
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-800 dark:text-cyan-300'
                        : 'glass-subtle border-white/50 text-slate-600 hover:border-cyan-400'
                    }`}
                  >
                    {filter.label} ({filter.count})
                  </button>
                ))}
              </div>
            </div>

            {milestones.length === 0 ? (
              <div className="p-8 text-center rounded-2xl glass-panel space-y-2">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-500" />

                <h3 className="font-bold text-slate-900">
                  You already have all required skills!
                </h3>

                <p className="text-xs text-slate-500">
                  There are no missing skills to add to your learning plan.
                </p>
              </div>
            ) : filteredMilestones.length === 0 ? (
              <div className="p-8 text-center rounded-2xl glass-panel space-y-2">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-500" />

                <h3 className="font-bold text-slate-900">
                  No {milestoneFilter} milestones
                </h3>

                <p className="text-xs text-slate-500">
                  Try selecting another filter to view your learning milestones.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMilestones.map((milestone) => {
                  const completed = milestone.status === 'completed';
                  const updating =
                    updatingMilestoneId === milestone._id;

                  return (
                    <div
                      key={milestone._id}
                      className={`p-4 sm:p-5 rounded-2xl glass-card border transition-colors ${
                        completed
                          ? 'border-emerald-300/60'
                          : 'border-white/60 dark:border-cyan-500/15'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleMilestoneToggle(milestone)}
                          disabled={Boolean(updatingMilestoneId)}
                          aria-label={
                            completed
                              ? `Mark ${milestone.skillName} as pending`
                              : `Mark ${milestone.skillName} as completed`
                          }
                          className="mt-0.5 shrink-0 disabled:opacity-50"
                        >
                          {completed ? (
                            <CheckCircle className="w-6 h-6 text-emerald-600" />
                          ) : (
                            <Circle className="w-6 h-6 text-slate-400 hover:text-cyan-600 transition-colors" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                              Step {milestone.order}
                            </span>

                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                completed
                                  ? 'bg-emerald-500/10 text-emerald-800 border-emerald-300/70'
                                  : 'bg-amber-500/10 text-amber-800 border-amber-300/70'
                              }`}
                            >
                              {completed ? 'Completed' : 'Pending'}
                            </span>
                          </div>

                          <h3
                            className={`text-base font-bold ${
                              completed
                                ? 'text-emerald-800 dark:text-emerald-300'
                                : 'text-slate-900'
                            }`}
                          >
                            {milestone.title}
                          </h3>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {milestone.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {milestone.resourceUrl && (
                              <a
                                href={milestone.resourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:underline"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                Learning resource
                                <ArrowUpRight className="w-3 h-3" />
                              </a>
                            )}

                            {completed && milestone.completedAt && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <Clock className="w-3 h-3" />
                                Completed{' '}
                                {new Date(
                                  milestone.completedAt
                                ).toLocaleDateString()}
                              </span>
                            )}

                            {updating && (
                              <span className="text-[11px] text-cyan-700">
                                Updating...
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};