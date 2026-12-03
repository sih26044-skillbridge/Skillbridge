
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../services/student.service';
import { getAssetUrl } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SkillBadge } from '../components/SkillBadge';
import {
  User,
  Save,
  Plus,
  Award,
  Camera,
  CheckCircle,
  Circle,
  Target,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_SKILLS = [
  'Python', 'Java', 'JavaScript', 'React', 'Django', 'Node.js',
  'SQL', 'PostgreSQL', 'MongoDB', 'Machine Learning', 'Deep Learning',
  'NLP', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Excel',
  'Power BI', 'Tableau', 'AWS', 'Docker', 'Git', 'HTML', 'CSS',
];

export const StudentProfilePage = () => {
  const { notify } = useToast();
  const { refreshUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');

  const pictureInputRef = useRef(null);

  const [formData, setFormData] = useState({
    full_name: '',
    college: '',
    degree: '',
    graduation_year: '',
    location: '',
    preferred_role: '',
    bio: '',
  });

  const fetchProfile = async () => {
    try {
      const data = await studentService.getProfile();

      setProfile(data);

      setFormData({
        full_name: data.full_name || '',
        college: data.college || '',
        degree: data.degree || '',
        graduation_year: data.graduation_year || '',
        location: data.location || '',
        preferred_role: data.preferred_role || '',
        bio: data.bio || '',
      });
    } catch (err) {
      console.error(err);
      notify('Failed to load profile details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Choose a JPEG, PNG, or WebP image.', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify('Profile pictures must be 5 MB or smaller.', 'error');
      return;
    }

    setUploadingPicture(true);

    try {
      const result = await studentService.uploadProfilePicture(file);

      setProfile((current) => ({
        ...current,
        profile_picture_url: result.profile_picture_url,
      }));

      await refreshUser();

      notify('Profile picture updated.', 'success');
    } catch (err) {
      notify(
        err.response?.data?.detail || 'Failed to upload profile picture.',
        'error'
      );
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updated = await studentService.updateProfile({
        ...formData,
        graduation_year: formData.graduation_year
          ? parseInt(formData.graduation_year, 10)
          : null,
      });

      setProfile(updated);
      notify('Profile updated successfully.', 'success');
    } catch {
      notify('Failed to save changes. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (skillToAdd) => {
    const name = (skillToAdd || newSkillName).trim();

    if (!name) return;

    try {
      await studentService.addSkill(name);
      setNewSkillName('');

      notify(`Added skill: ${name}`, 'success');

      await fetchProfile();
    } catch {
      notify('Could not add skill.', 'error');
    }
  };

  const handleRemoveSkill = async (skillId, skillName) => {
    try {
      await studentService.deleteSkill(skillId);

      notify(`Removed skill: ${skillName}`, 'info');

      await fetchProfile();
    } catch {
      notify('Failed to delete skill.', 'error');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading profile..." size="lg" />;
  }

  const existingSkillNames = new Set(
    (profile?.skills || []).map((s) => s.name.toLowerCase())
  );

  const unselectedSuggestions = SUGGESTED_SKILLS.filter(
    (s) => !existingSkillNames.has(s.toLowerCase())
  );

  // Profile completion calculation
  const completionItems = [
    {
      label: 'Full name',
      complete: Boolean(formData.full_name.trim()),
    },
    {
      label: 'Preferred role',
      complete: Boolean(formData.preferred_role.trim()),
    },
    {
      label: 'College or university',
      complete: Boolean(formData.college.trim()),
    },
    {
      label: 'Degree and branch',
      complete: Boolean(formData.degree.trim()),
    },
    {
      label: 'Graduation year',
      complete: Boolean(String(formData.graduation_year).trim()),
    },
    {
      label: 'Current location',
      complete: Boolean(formData.location.trim()),
    },
    {
      label: 'Profile summary / Bio',
      complete: Boolean(formData.bio.trim()),
    },
    {
      label: 'At least one technical skill',
      complete: (profile?.skills || []).length > 0,
    },
  ];

  const completedCount = completionItems.filter(
    (item) => item.complete
  ).length;

  const completionPercentage = Math.round(
    (completedCount / completionItems.length) * 100
  );

  const missingItems = completionItems.filter(
    (item) => !item.complete
  );

  const inputClass =
    'w-full px-3.5 py-2.5 glass-input rounded-xl text-sm';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Profile &amp; Skill Inventory
        </h1>

        <p className="text-sm text-slate-600 mt-1">
          Keep your academic details, preferred role, and technical skills up to date.
        </p>
      </div>

      {/* Profile Completion Indicator */}
      <div className="glass-panel p-6 rounded-2xl space-y-5 border-t-2 border-t-emerald-400/80">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center">
              <Target className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">
                Profile Completion
              </h2>

              <p className="text-xs text-slate-500">
                Complete your profile to improve recruiter visibility.
              </p>
            </div>
          </div>

          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            {completionPercentage}%
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500 transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <span>
            {completedCount} of {completionItems.length} completed
          </span>

          <span>
            {completionPercentage === 100
              ? 'Profile completed!'
              : `${missingItems.length} remaining`}
          </span>
        </div>

        <div className="pt-3 border-t border-white/70 dark:border-cyan-500/20 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Profile Checklist
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {completionItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-2 text-sm"
              >
                {item.complete ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                )}

                <span
                  className={
                    item.complete
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-slate-500'
                  }
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {missingItems.length > 0 ? (
          <p className="text-xs text-slate-500">
            Complete the remaining fields below to reach 100%.
          </p>
        ) : (
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            Excellent! All profile details are complete.
          </p>
        )}
      </div>

      {/* Academic and Personal Details */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-6 border-t-2 border-t-cyan-400/80">
        <div className="flex items-center gap-2 pb-4 border-b border-white/70 dark:border-cyan-500/20">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>

          <h2 className="text-base font-bold text-slate-900">
            Academic &amp; Personal Details
          </h2>
        </div>

        {/* Profile Picture */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-cyan-300/70 bg-cyan-500/10 flex items-center justify-center">
            {profile?.profile_picture_url ? (
              <img
                src={getAssetUrl(profile.profile_picture_url)}
                alt={`${profile.full_name || 'Student'} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-cyan-700 dark:text-cyan-300" />
            )}
          </div>

          <div className="space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Profile picture
              </h3>

              <p className="text-xs text-slate-500">
                JPEG, PNG, or WebP; up to 5 MB.
              </p>
            </div>

            <input
              ref={pictureInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleProfilePictureChange}
              className="hidden"
              aria-label="Choose a profile picture"
            />

            <button
              type="button"
              onClick={() => pictureInputRef.current?.click()}
              disabled={uploadingPicture}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700 hover:text-cyan-700 transition-colors disabled:opacity-50"
            >
              <Camera className="h-4 w-4" />
              {uploadingPicture
                ? 'Uploading...'
                : profile?.profile_picture_url
                  ? 'Change picture'
                  : 'Upload picture'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full name
              </label>

              <input
                type="text"
                required
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Arjun Sharma"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred role
              </label>

              <input
                type="text"
                name="preferred_role"
                value={formData.preferred_role}
                onChange={handleChange}
                placeholder="Full Stack Developer / Data Scientist"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                College or university
              </label>

              <input
                type="text"
                name="college"
                value={formData.college}
                onChange={handleChange}
                placeholder="NIT Trichy"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Degree &amp; branch
              </label>

              <input
                type="text"
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                placeholder="B.Tech Computer Science"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Graduation year
              </label>

              <input
                type="number"
                name="graduation_year"
                value={formData.graduation_year}
                onChange={handleChange}
                placeholder="2026"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current location
            </label>

            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Bengaluru, India"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Summary / Bio
            </label>

            <textarea
              rows={3}
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Summarize your projects, experience, and goals for recruiters..."
              className={inputClass}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Technical Skills */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-6 border-t-2 border-t-blue-500/75">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/70 dark:border-cyan-500/20">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Technical Skills
            </h2>

            <p className="text-xs text-slate-500">
              Skills extracted from your resume or added manually
            </p>
          </div>

          <span className="self-start sm:self-auto text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/14 text-cyan-900 dark:text-cyan-200 border border-cyan-400/55 tabular-nums">
            {profile?.skills?.length || 0} skills
          </span>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Skills
          </h3>

          {(profile?.skills || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              No skills added yet. Add skills below or upload a PDF resume.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <SkillBadge
                  key={s.id}
                  name={s.name}
                  variant="removable"
                  onRemove={() => handleRemoveSkill(s.skill_id, s.name)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-white/70 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Add Skill Manually
          </h3>

          <div className="flex flex-col sm:flex-row gap-2 max-w-md">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="e.g. Docker, TypeScript, PyTorch"
              className="flex-1 px-3.5 py-2 glass-input rounded-xl text-sm"
            />

            <button
              type="button"
              onClick={() => handleAddSkill()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl btn-gradient text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </div>

        {unselectedSuggestions.length > 0 && (
          <div className="pt-4 border-t border-white/70 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick Add Common Skills
            </h3>

            <div className="flex flex-wrap gap-1.5">
              {unselectedSuggestions.slice(0, 16).map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => handleAddSkill(suggested)}
                  className="px-2.5 py-1 rounded-full text-xs bg-cyan-500/10 border border-cyan-400/45 hover:bg-cyan-500/20 text-cyan-900 dark:text-cyan-200 transition-colors inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-cyan-700 dark:text-cyan-300" />
                  {suggested}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Soft Skills */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-4 border-t-2 border-t-cyan-400/80">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/70 dark:border-cyan-500/20">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Soft Skills
            </h2>

            <p className="text-xs text-slate-500">
              {profile?.soft_skills?.length || 0} extracted from your resume
            </p>
          </div>

          <Award className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
        </div>

        {(profile?.soft_skills || []).length === 0 ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">
              No soft skills detected yet. Upload a resume mentioning skills like communication or teamwork.
            </p>

            <Link
              to="/student/resume-upload"
              className="inline-block text-xs font-semibold text-cyan-700 dark:text-cyan-300 underline"
            >
              Upload a resume
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profile.soft_skills.map((skillName) => (
              <SkillBadge
                key={skillName}
                name={skillName}
                variant="neutral"
                size="md"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
