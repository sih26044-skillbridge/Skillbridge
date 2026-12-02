import React, { useState, useEffect } from 'react';
import { recruiterService } from '../services/recruiter.service';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Building, Globe, MapPin, Mail, Phone, Save, Briefcase } from 'lucide-react';

export const RecruiterProfilePage = () => {
  const { refreshUser } = useAuth();
  const { notify } = useToast();

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    company_name: '',
    company_website: '',
    company_description: '',
    location: '',
    contact_email: '',
    contact_phone: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const data = await recruiterService.getProfile();
        setProfile(data);
        setFormData({
          company_name: data.company_name || '',
          company_website: data.company_website || '',
          company_description: data.company_description || '',
          location: data.location || '',
          contact_email: data.contact_email || data.email || '',
          contact_phone: data.contact_phone || '',
        });
      } catch (err) {
        console.error(err);
        notify('Failed to load recruiter company profile.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [notify]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.company_name.trim()) {
      notify('Company name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const updated = await recruiterService.updateProfile(formData);
      setProfile(updated);
      await refreshUser();
      notify('Company profile updated successfully.', 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update company profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading company profile..." size="lg" />;
  }

  const inputClass = 'w-full px-3.5 py-2.5 glass-input rounded-xl text-sm';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Organization Profile
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">
            {formData.company_name || 'Company Profile'}
          </h1>
          <p className="text-sm text-slate-600">
            Keep your organization details up to date for applicants and pre-filled job postings.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums shrink-0">
          <Briefcase className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
          {profile?.active_jobs_count || 0} active {profile?.active_jobs_count === 1 ? 'role' : 'roles'}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-panel p-6 sm:p-8 rounded-2xl space-y-5 border-t-2 border-t-cyan-400/80"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-white/70 dark:border-cyan-500/20">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/55 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
            <Building className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Company &amp; Contact Information</h2>
            <p className="text-xs text-slate-500">
              Signed in as @{profile?.username} ({profile?.email})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Company or organization name *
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Headquarters / primary location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Bengaluru, India"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Company website
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                name="company_website"
                value={formData.company_website}
                onChange={handleChange}
                placeholder="https://company.com"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hiring contact email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                name="contact_email"
                value={formData.contact_email}
                onChange={handleChange}
                placeholder="careers@company.com"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Contact phone
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400/85 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                name="contact_phone"
                value={formData.contact_phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            About your organization
          </label>
          <textarea
            rows={4}
            name="company_description"
            value={formData.company_description}
            onChange={handleChange}
            placeholder="Describe your company mission, engineering culture, and what kinds of talent you hire..."
            className={inputClass}
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

