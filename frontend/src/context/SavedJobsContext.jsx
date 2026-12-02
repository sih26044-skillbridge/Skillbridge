import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { savedJobService } from '../services/savedJob.service';

const SavedJobsContext = createContext(null);
const EMPTY_STATS = { total_saved: 0, active: 0, already_applied: 0, expiring_soon: 0 };

export const SavedJobsProvider = ({ children }) => {
  const { user, isStudent, loading: authLoading } = useAuth();
  const { notify } = useToast();
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState(() => new Set());
  const [pendingJobIds, setPendingJobIds] = useState(() => new Set());
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const refreshSavedJobs = useCallback(async () => {
    if (!isStudent) {
      setSavedJobs([]);
      setSavedJobIds(new Set());
      setStats(EMPTY_STATS);
      setLoadError('');
      return;
    }

    try {
      const allSavedJobs = [];
      let page = 1;
      let totalPages = 1;
      do {
        const data = await savedJobService.getSavedJobs({ page, limit: 100 });
        allSavedJobs.push(...(data.results || []));
        totalPages = data.pagination?.total_pages || 0;
        page += 1;
      } while (page <= totalPages);

      const savedJobStats = await savedJobService.getStats();
      setSavedJobs(allSavedJobs);
      setSavedJobIds(new Set(allSavedJobs.map((savedJob) => String(savedJob.job_id))));
      setStats(savedJobStats);
      setLoadError('');
    } catch (error) {
      setLoadError('Saved jobs could not be loaded. Please try again.');
      throw error;
    }
  }, [isStudent]);

  useEffect(() => {
    if (authLoading) return undefined;
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        await refreshSavedJobs();
      } catch (error) {
        console.error('Failed to load saved jobs:', error);
        if (mounted && isStudent) notify('Failed to load saved jobs.', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [authLoading, isStudent, user?._id, user?.id, notify, refreshSavedJobs]);

  const toggleSavedJob = useCallback(async (jobId) => {
    const id = String(jobId);
    if (!isStudent || !id || pendingJobIds.has(id)) return false;

    const wasSaved = savedJobIds.has(id);
    setPendingJobIds((current) => new Set(current).add(id));
    setSavedJobIds((current) => {
      const next = new Set(current);
      if (wasSaved) next.delete(id);
      else next.add(id);
      return next;
    });

    try {
      if (wasSaved) {
        await savedJobService.removeJob(id);
        setSavedJobs((current) => current.filter((savedJob) => String(savedJob.job_id) !== id));
        notify('Job removed from saved jobs!', 'success');
      } else {
        await savedJobService.saveJob(id);
        notify('Job saved successfully!', 'success');
      }
      refreshSavedJobs().catch((error) => {
        console.error('Failed to refresh saved jobs:', error);
        notify('Saved jobs changed, but the list could not be refreshed.', 'error');
      });
      return true;
    } catch (error) {
      setSavedJobIds((current) => {
        const next = new Set(current);
        if (wasSaved) next.add(id);
        else next.delete(id);
        return next;
      });
      notify(error.response?.data?.detail || 'Could not update saved jobs.', 'error');
      return false;
    } finally {
      setPendingJobIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }, [isStudent, notify, pendingJobIds, refreshSavedJobs, savedJobIds]);

  const value = useMemo(() => ({
    savedJobs,
    savedJobIds,
    stats,
    loading,
    loadError,
    isSaved: (jobId) => savedJobIds.has(String(jobId)),
    isPending: (jobId) => pendingJobIds.has(String(jobId)),
    toggleSavedJob,
    refreshSavedJobs,
  }), [loadError, loading, pendingJobIds, refreshSavedJobs, savedJobIds, savedJobs, stats, toggleSavedJob]);

  return <SavedJobsContext.Provider value={value}>{children}</SavedJobsContext.Provider>;
};

export const useSavedJobs = () => {
  const context = useContext(SavedJobsContext);
  if (!context) throw new Error('useSavedJobs must be used within a SavedJobsProvider');
  return context;
};
