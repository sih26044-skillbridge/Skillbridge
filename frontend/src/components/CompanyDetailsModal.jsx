import React, { useEffect, useState } from 'react';
import { getAssetUrl } from '../services/api';
import {
  Building2,
  MapPin,
  Globe,
  Mail,
  Phone,
  ExternalLink,
  X,
  FileText,
  BadgeCheck,
} from 'lucide-react';

function normalizeWebsiteUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export const CompanyDetailsModal = ({ job, onClose }) => {
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);

  const details = job?.company_details || {};
  const companyName = details.company_name || job?.company_name || 'Company Details';
  const location = details.location || job?.location || '';
  const description = details.company_description || '';
  const contactEmail = details.contact_email || '';
  const contactPhone = details.contact_phone || '';
  const websiteUrl = normalizeWebsiteUrl(details.company_website);
  const resolvedLogoUrl = details.company_logo_url ? getAssetUrl(details.company_logo_url) : null;
  const logoUrl = resolvedLogoUrl && failedLogoUrl !== resolvedLogoUrl ? resolvedLogoUrl : null;

  useEffect(() => {
    if (!job) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#030817]/60 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-details-modal-title"
    >
      <div
        className="bg-white/95 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30 text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${companyName} logo`}
                onError={() => setFailedLogoUrl(resolvedLogoUrl)}
                className="w-16 h-16 rounded-2xl object-cover border border-sky-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b193c] shadow-sm shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-cyan-500/20 dark:to-sky-500/20 border border-sky-200 dark:border-cyan-500/30 flex items-center justify-center shrink-0">
                <Building2 className="w-8 h-8 text-cyan-600 dark:text-cyan-400" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30">
                  Recruiter Company Profile
                </span>
                {details.verification_status === 'verified' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 border border-emerald-400/50 dark:text-emerald-300">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <h3
                id="company-details-modal-title"
                className="text-xl font-bold text-slate-900 dark:text-white truncate"
              >
                {companyName}
              </h3>
              {location && (
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span className="truncate">{location}</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl bg-sky-50/70 dark:bg-[#0b193c]/70 border border-sky-100 dark:border-cyan-500/20 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-cyan-300/80">
            <FileText className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>About Company</span>
          </div>
          {description ? (
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed max-h-44 overflow-y-auto">
              {description}
            </p>
          ) : (
            <p className="text-sm text-slate-400 dark:text-slate-500 italic">
              No company description has been added by this recruiter yet.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-slate-200/80 dark:border-cyan-500/20 bg-white/70 dark:bg-[#0b193c]/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              <Globe className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Website</span>
            </div>
            {websiteUrl ? (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-cyan-700 dark:text-cyan-300 hover:underline break-all"
              >
                <span className="truncate max-w-[180px]">{details.company_website}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : (
              <span className="text-xs text-slate-400 dark:text-slate-500">Not provided</span>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-cyan-500/20 bg-white/70 dark:bg-[#0b193c]/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              <MapPin className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Location</span>
            </div>
            {location ? (
              <span className="font-medium text-slate-800 dark:text-slate-200">{location}</span>
            ) : (
              <span className="text-xs text-slate-400 dark:text-slate-500">Not provided</span>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-cyan-500/20 bg-white/70 dark:bg-[#0b193c]/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              <Mail className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Contact Email</span>
            </div>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-cyan-700 dark:text-cyan-300 hover:underline break-all"
              >
                {contactEmail}
              </a>
            ) : (
              <span className="text-xs text-slate-400 dark:text-slate-500">Not provided</span>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-cyan-500/20 bg-white/70 dark:bg-[#0b193c]/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              <Phone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Contact Phone</span>
            </div>
            {contactPhone ? (
              <a
                href={`tel:${contactPhone}`}
                className="font-medium text-slate-800 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-300"
              >
                {contactPhone}
              </a>
            ) : (
              <span className="text-xs text-slate-400 dark:text-slate-500">Not provided</span>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#0284c7] to-[#06b6d4] text-white hover:opacity-95 transition-opacity shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
