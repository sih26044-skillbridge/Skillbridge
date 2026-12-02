import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, Camera, Globe, MapPin, Mail, Phone, Save, Settings } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getAssetUrl } from '../services/api';
import { recruiterService } from '../services/recruiter.service';

const initialFormData = {
  company_name: '',
  company_website: '',
  company_description: '',
  location: '',
  contact_email: '',
  contact_phone: '',
};

const inputClass = 'w-full px-3.5 py-2.5 glass-input rounded-xl text-sm';

export const RecruiterProfilePage = () => {
  const { notify } = useToast();
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef(null);

  const loadProfile = useCallback(async () => {
    try {
      const data = await recruiterService.getProfile();
      setProfile(data);
      setFormData({
        company_name: data.company_name || '',
        company_website: data.company_website || '',
        company_description: data.company_description || '',
        location: data.location || '',
        contact_email: data.contact_email || '',
        contact_phone: data.contact_phone || '',
      });
    } catch (error) {
      notify(error.response?.data?.detail || 'Failed to load company profile.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleLogoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Choose a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Company logos must be 5 MB or smaller.', 'error');
      return;
    }

    setUploadingLogo(true);
    try {
      const result = await recruiterService.uploadCompanyLogo(file);
      setProfile((current) => ({ ...current, company_logo_url: result.company_logo_url }));
      await refreshUser();
      notify('Company logo updated.', 'success');
    } catch (error) {
      notify(error.response?.data?.detail || 'Failed to upload company logo.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updatedProfile = await recruiterService.updateProfile(formData);
      setProfile(updatedProfile);
      await refreshUser();
      notify('Company profile updated.', 'success');
    } catch (error) {
      notify(error.response?.data?.detail || 'Failed to save company profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading company profile..." size="lg" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-300">
            <Settings className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Recruiter Settings</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formData.company_name || 'Company Profile'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-sky-100/70">
            Manage your company details and the logo shown in your recruiter workspace.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 border border-cyan-400/60 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums shrink-0">
          <Briefcase className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
          {profile?.active_jobs_count || 0} active {profile?.active_jobs_count === 1 ? 'role' : 'roles'}
        </div>
      </div>

      <section className="glass-panel p-6 sm:p-8 rounded-2xl space-y-6 border-t-2 border-t-cyan-400/80">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-sky-200/60 dark:border-cyan-500/20">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-cyan-300/60 bg-cyan-500/10 flex items-center justify-center">
            {profile?.company_logo_url ? (
              <img
                src={getAssetUrl(profile.company_logo_url)}
                alt={`${profile.company_name || 'Company'} logo`}
                className="h-full w-full object-contain"
              />
            ) : (
              <Globe className="h-8 w-8 text-cyan-700 dark:text-cyan-300" />
            )}
          </div>
          <div className="space-y-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Company logo</h2>
              <p className="text-xs text-slate-500 dark:text-sky-100/60">JPEG, PNG, or WebP; up to 5 MB.</p>
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoChange}
              className="hidden"
              aria-label="Choose a company logo"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={uploadingLogo}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-sky-100 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors disabled:opacity-50"
            >
              <Camera className="h-4 w-4" />
              {uploadingLogo ? 'Uploading...' : profile?.company_logo_url ? 'Change logo' : 'Upload logo'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="company-name" className="text-xs font-semibold text-slate-700 dark:text-sky-100">Company name</label>
              <input
                id="company-name"
                name="company_name"
                type="text"
                required
                maxLength={120}
                value={formData.company_name}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="company-website" className="text-xs font-semibold text-slate-700 dark:text-sky-100">Company website</label>
              <input
                id="company-website"
                name="company_website"
                type="url"
                placeholder="https://example.com"
                value={formData.company_website}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="company-location" className="text-xs font-semibold text-slate-700 dark:text-sky-100">Company location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-600/80 dark:text-cyan-400" />
                <input
                  id="company-location"
                  name="location"
                  type="text"
                  value={formData.location}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="text-xs font-semibold text-slate-700 dark:text-sky-100">Contact email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-600/80 dark:text-cyan-400" />
                <input
                  id="contact-email"
                  name="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="contact-phone" className="text-xs font-semibold text-slate-700 dark:text-sky-100">Contact phone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-600/80 dark:text-cyan-400" />
                <input
                  id="contact-phone"
                  name="contact_phone"
                  type="tel"
                  value={formData.contact_phone}
                  onChange={handleChange}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="company-description" className="text-xs font-semibold text-slate-700 dark:text-sky-100">About the company</label>
            <textarea
              id="company-description"
              name="company_description"
              rows={5}
              maxLength={3000}
              value={formData.company_description}
              onChange={handleChange}
              placeholder="Describe your company and the work you do..."
              className={`${inputClass} resize-y`}
            />
            <p className="text-right text-xs text-slate-500 dark:text-sky-100/60">{formData.company_description.length}/3000</p>
          </div>

          <div className="flex justify-end border-t border-sky-200/60 dark:border-cyan-500/20 pt-5">
            <button
              type="submit"
              disabled={saving || !formData.company_name.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl btn-gradient px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save company profile'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
