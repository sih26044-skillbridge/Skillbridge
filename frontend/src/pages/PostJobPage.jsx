import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { jobService } from '../services/job.service';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SkillBadge } from '../components/SkillBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ArrowRight, ArrowLeft, AlertCircle, Plus } from 'lucide-react';

const COMMON_SKILLS = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Django',
  'Node.js', 'SQL', 'PostgreSQL', 'MongoDB', 'Machine Learning',
  'Deep Learning', 'NLP', 'TensorFlow', 'PyTorch', 'Pandas',
  'NumPy', 'Excel', 'Power BI', 'Tableau', 'AWS', 'Docker',
  'Kubernetes', 'Git', 'HTML', 'CSS',
];

export const PostJobPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    company_name: user?.recruiter_profile?.company_name || '',
    description: '',
    location: user?.recruiter_profile?.location || '',
    job_type: 'Internship',
    experience_level: 'Entry-level',
    salary_range: '',
    application_deadline: '',
    external_url: '',
    is_active: true,
  });

  const [skills, setSkills] = useState(isEditMode ? [] : ['Python', 'SQL']);
  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingJob, setLoadingJob] = useState(isEditMode);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditMode) return;
    const fetchExistingJob = async () => {
      try {
        setLoadingJob(true);
        const job = await jobService.getJob(id);
        setFormData({
          title: job.title || '',
          company_name: job.company_name || '',
          description: job.description || '',
          location: job.location || '',
          job_type: job.job_type || 'Internship',
          experience_level: job.experience_level || 'Entry-level',
          salary_range: job.salary_range || '',
          application_deadline: job.application_deadline
            ? new Date(job.application_deadline).toISOString().slice(0, 10)
            : '',
          external_url: job.external_url || '',
          is_active: job.is_active !== false,
        });
        setSkills(job.required_skills || []);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load job details for editing.');
      } finally {
        setLoadingJob(false);
      }
    };

    fetchExistingJob();
  }, [id, isEditMode]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleAddSkill = (skillToAdd) => {
    const val = (skillToAdd || skillInput).trim();
    if (!val) return;
    if (!skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setSkills([...skills, val]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase()));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (skills.length === 0) {
      setError('Please add at least one required skill for this posting.');
      return;
    }

    setLoading(true);

    try {
      if (isEditMode) {
        await jobService.updateJob(id, { ...formData, skills });
        notify('Job listing updated successfully.', 'success');
      } else {
        await jobService.createJob({ ...formData, skills });
        notify('Job posted successfully.', 'success');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        `Failed to ${isEditMode ? 'update' : 'create'} job posting. Please check all fields.`;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (loadingJob) {
    return <LoadingSpinner text="Loading role details..." size="lg" />;
  }

  const inputClass = 'w-full px-3.5 py-2.5 glass-input rounded-xl text-sm';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {isEditMode && (
            <Link
              to="/recruiter/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to listings
            </Link>
          )}
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditMode ? 'Edit Job Posting' : 'Post a Role or Internship'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isEditMode
              ? 'Update role expectations, status, or required skills.'
              : 'Define role expectations and required skills for automated candidate matching.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-300/70 text-rose-800 text-sm flex items-center gap-2 backdrop-blur-md">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-panel p-6 sm:p-8 rounded-2xl space-y-6 border-t-2 border-t-cyan-400/80">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Role title *
              </label>
              <input
                type="text"
                required
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Full Stack Developer"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Company name *
              </label>
              <input
                type="text"
                required
                name="company_name"
                value={formData.company_name}
                onChange={handleChange}
                placeholder="TechCorp Solutions"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Job type *
              </label>
              <select
                name="job_type"
                value={formData.job_type}
                onChange={handleChange}
                className={`${inputClass} text-slate-700`}
              >
                <option value="Internship">Internship</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Remote">Remote</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience level *
              </label>
              <select
                name="experience_level"
                value={formData.experience_level}
                onChange={handleChange}
                className={`${inputClass} text-slate-700`}
              >
                <option value="Intern">Intern</option>
                <option value="Entry-level">Entry-level (0-1 yrs)</option>
                <option value="Mid-level">Mid-level (2-4 yrs)</option>
                <option value="Senior-level">Senior-level (5+ yrs)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Location *
              </label>
              <input
                type="text"
                required
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Bengaluru / Remote"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Stipend or salary range
              </label>
              <input
                type="text"
                name="salary_range"
                value={formData.salary_range}
                onChange={handleChange}
                placeholder="₹25,000 / month or ₹6-8 LPA"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Application deadline
              </label>
              <input
                type="date"
                name="application_deadline"
                value={formData.application_deadline}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description &amp; responsibilities *
            </label>
            <textarea
              required
              rows={4}
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Outline day-to-day responsibilities, project scope, and expectations..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              External application URL (optional)
            </label>
            <input
              type="url"
              name="external_url"
              value={formData.external_url}
              onChange={handleChange}
              placeholder="https://company.careers/apply/123"
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-white/70 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Required Skills *
                </label>
                <p className="text-xs text-slate-500">
                  Used to score candidate match percentages
                </p>
              </div>
              <span className="self-start sm:self-auto text-xs font-semibold text-cyan-900 dark:text-cyan-200 bg-cyan-500/14 border border-cyan-400/55 px-2.5 py-0.5 rounded-full tabular-nums">
                {skills.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2 p-3 glass-subtle rounded-xl min-h-[48px] items-center">
              {skills.length === 0 ? (
                <span className="text-xs text-slate-400">No skills selected yet.</span>
              ) : (
                skills.map((s) => (
                  <SkillBadge
                    key={s}
                    name={s}
                    variant="removable"
                    onRemove={() => handleRemoveSkill(s)}
                  />
                ))
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 max-w-sm">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Type a skill..."
                className="flex-1 px-3.5 py-2 glass-input rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={() => handleAddSkill()}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add skill
              </button>
            </div>

            <div className="pt-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Quick Add
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {COMMON_SKILLS.filter(
                  (cs) => !skills.some((s) => s.toLowerCase() === cs.toLowerCase())
                ).map((cs) => (
                  <button
                    key={cs}
                    type="button"
                    onClick={() => handleAddSkill(cs)}
                    className="px-2.5 py-1 rounded-full text-xs bg-cyan-500/10 border border-cyan-400/45 hover:bg-cyan-500/20 text-cyan-900 dark:text-cyan-200 transition-colors"
                  >
                    + {cs}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/70 dark:border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {isEditMode ? (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="rounded border-cyan-400 text-cyan-600 focus:ring-cyan-500"
              />
              Accepting applications (Active listing)
            </label>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
          >
            {loading
              ? isEditMode
                ? 'Saving changes...'
                : 'Publishing...'
              : isEditMode
              ? 'Save changes'
              : 'Publish role'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </form>
    </div>
  );
};
