import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../services/student.service';
import { useToast } from '../context/ToastContext';
import { SkillBadge } from '../components/SkillBadge';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Loader2,
  FileCheck,
} from 'lucide-react';

export const ResumeUploadPage = () => {
  const { notify } = useToast();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    setError('');
    setResult(null);
    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF document (.pdf).');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10MB limit.');
      return;
    }
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a PDF file first.');
      return;
    }

    setUploading(true);
    setError('');
    setResult(null);

    try {
      const response = await studentService.uploadResume(file);
      setResult(response);
      notify('Resume uploaded and parsed successfully.', 'success');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to parse resume. Please ensure it is a valid PDF.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Resume Upload &amp; Skill Extraction</h1>
        <p className="text-sm text-slate-600 mt-1">
          Extract technical and soft skills from your PDF resume and update your role matches.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-300/70 flex items-center gap-3 text-sm text-rose-800 backdrop-blur-md">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="glass-panel p-6 sm:p-8 rounded-2xl space-y-5 border-t-2 border-t-cyan-400/80">
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all ${
            dragActive
              ? 'border-cyan-500 bg-cyan-500/12'
              : file
              ? 'border-emerald-400/80 bg-emerald-500/8'
              : 'border-cyan-400/50 hover:border-cyan-400 bg-white/45 dark:bg-[#07132f]/50'
            }`}
        >
          <input
            id="resume-file-input"
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center space-y-3">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-sm ${
                file
                  ? 'bg-emerald-500/15 text-emerald-700 border-emerald-300/70'
                  : 'bg-gradient-to-br from-[#0b2250]/15 to-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-400/55'
              }`}
            >
              {file ? <FileCheck className="w-7 h-7" /> : <UploadCloud className="w-7 h-7" />}
            </div>

            {file ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">{file.name}</p>
                <p className="text-xs text-emerald-700 font-medium tabular-nums">
                  {(file.size / 1024).toFixed(1)} KB &bull; Ready to parse
                </p>
                <label
                  htmlFor="resume-file-input"
                  className="inline-block text-xs text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer font-semibold pt-1"
                >
                  Choose another file
                </label>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm sm:text-base font-semibold text-slate-900">
                  Drag and drop your PDF resume here
                </p>
                <p className="text-xs text-slate-500">PDF documents up to 10 MB</p>
                <label
                  htmlFor="resume-file-input"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/14 border border-cyan-400/60 hover:bg-cyan-500/22 text-cyan-900 dark:text-cyan-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
                  Select PDF file
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl btn-gradient font-semibold text-sm disabled:opacity-50 disabled:pointer-events-none"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Parsing resume...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Parse &amp; extract skills
              </>
            )}
          </button>
        </div>
      </div>

      {result && (
        <div className="p-6 sm:p-8 rounded-2xl glass-panel space-y-6 border-t-2 border-t-emerald-400/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/70">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-300/70 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Resume processed</h2>
                <p className="text-xs text-slate-500">{result.message}</p>
              </div>
            </div>

            <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-900 border border-emerald-300/70 tabular-nums">
              {result.extracted_skills.length} technical skills
            </span>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              Extracted Technical Skills
            </h3>
            {result.extracted_skills.length === 0 ? (
              <p className="text-xs text-slate-500">
                No matching skills from the catalog were detected. You can add skills manually on your profile.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {result.extracted_skills.map((skillName) => (
                  <SkillBadge key={skillName} name={skillName} variant="matched" size="md" />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 uppercase tracking-wider">
              Extracted Soft Skills
            </h3>
            {(result.extracted_soft_skills || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                No soft skills from the supported list were detected in this document.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {result.extracted_soft_skills.map((skillName) => (
                  <SkillBadge key={skillName} name={skillName} variant="neutral" size="md" />
                ))}
              </div>
            )}
          </div>

          {result.extracted_text_preview && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Extracted Text Preview
              </h3>
              <pre className="p-3.5 glass-subtle rounded-xl text-xs text-slate-700 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                {result.extracted_text_preview}
              </pre>
            </div>
          )}

          <div className="pt-4 border-t border-white/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-600">
              Skills have been saved to your profile and job recommendations are updated.
            </span>
            <Link
              to="/student/recommendations"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold shrink-0"
            >
              View matched jobs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
