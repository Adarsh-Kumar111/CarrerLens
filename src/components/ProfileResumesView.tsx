import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { ModuleId, ResumeVersion, StudentProfile } from '../types';

interface ProfileResumesViewProps {
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onNavigate: (module: ModuleId) => void;
  onNotify: (msg: string) => void;
}

export function fileToResumePayload(file: File): Promise<{
  fileName: string;
  rawText?: string;
  base64Data?: string;
  mimeType?: string;
}> {
  return new Promise((resolve, reject) => {
    const isText =
      file.type.startsWith('text/') ||
      /\.(txt|md|json|csv)$/i.test(file.name);
    const isDocx =
      /\.docx$/i.test(file.name) ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected file.'));

    if (isText) {
      reader.onload = () => {
        resolve({
          fileName: file.name,
          rawText: String(reader.result || ''),
        });
      };
      reader.readAsText(file);
    } else {
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve({
          fileName: file.name,
          base64Data: base64,
          mimeType: isDocx
            ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            : file.type || 'application/pdf',
        });
      };
      reader.readAsDataURL(file);
    }
  });
}

export const ProfileResumesView: React.FC<ProfileResumesViewProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
  onNotify,
}) => {
  const [form, setForm] = useState<StudentProfile>(workspace.profile);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (newPassword || confirmPassword) {
        if (newPassword !== confirmPassword) {
          throw new Error('New password and confirmation password do not match.');
        }
        await api.changePassword(newPassword);
      }

      const { workspace: updated } = await api.saveProfile(form);
      onWorkspaceUpdate(updated);
      const changedPw = Boolean(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      onNotify(
        changedPw
          ? 'Student profile and account password updated.'
          : 'Student profile saved successfully.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAndParse = async () => {
    if (!selectedFile) {
      setError('Please choose a PDF or TXT resume file first.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const payload = await fileToResumePayload(selectedFile);
      const { workspace: updated } = await api.parseResume({
        ...payload,
        setAsActive: true,
      });
      onWorkspaceUpdate(updated);
      setForm(updated.profile);
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = '';
      onNotify(`Resume uploaded & parsed: ${payload.fileName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume parsing failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadResume = (res: ResumeVersion) => {
    const content =
      res.rawText ||
      `${res.parsed.candidateName}\n${res.parsed.email} | ${res.parsed.phone}\n\n${res.parsed.executiveSummary}\n\nSkills: ${[...res.parsed.skills.technical, ...res.parsed.skills.toolsAndFrameworks].join(', ')}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.fileName.replace(/\.[^.]+$/, '') + '.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleActivate = async (id: string) => {
    const { workspace: updated } = await api.activateResume(id);
    onWorkspaceUpdate(updated);
    onNotify('Active resume updated.');
  };

  const handleDelete = async (id: string) => {
    const { workspace: updated } = await api.deleteResume(id);
    onWorkspaceUpdate(updated);
    onNotify('Resume version removed.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            1. Student Profile &amp; Resume Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain your academic profile and upload PDF/TXT resumes for semantic RAG matching.
          </p>
        </div>
        <button
          onClick={() => onNavigate('parser')}
          className="px-4 py-2 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors inline-flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Open Deep Parser Studio
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Student Academic & Career Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-5"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Student Academic &amp; Career Profile
            </h2>
            <p className="text-xs text-slate-500">
              Used to pre-fill internship applications, personalized cover letters, and CV templates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Optional Password Update (from Screenshot 1) */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                Change Account Password (Optional)
              </div>
              <span className="text-[11px] text-slate-500">
                Leave blank to keep your current password
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower & number"
                    className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                University / College
              </label>
              <input
                type="text"
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Degree &amp; Major
              </label>
              <input
                type="text"
                value={form.degreeMajor}
                onChange={(e) => setForm({ ...form, degreeMajor: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Graduation Year
              </label>
              <input
                type="text"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Internship Role
              </label>
              <input
                type="text"
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Professional Bio / Objective
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                LinkedIn URL
              </label>
              <input
                type="text"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub URL</label>
              <input
                type="text"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Portfolio / Website
              </label>
              <input
                type="text"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Profile Details'}
          </button>
        </form>

        {/* Right: Resume Management & Versions */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Resume Management &amp; Versions
            </h2>
            <span className="text-xs font-semibold text-emerald-700 tabular-nums">
              {workspace.resumes.length} Stored
            </span>
          </div>

          {/* Upload Zone */}
          <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Upload Your Resume</div>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports PDF, DOCX, TXT, or Markdown for automatic AI skill &amp; ATS parsing.
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.json"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-white file:text-indigo-700 hover:file:bg-indigo-50 cursor-pointer"
            />
            <button
              type="button"
              onClick={handleUploadAndParse}
              disabled={uploading || !selectedFile}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {uploading ? 'Parsing with Gemini AI...' : 'Upload & Parse Resume'}
            </button>
          </div>

          {/* Stored Resume Versions */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-700">Your Resume Versions</div>
            {workspace.resumes.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No resumes uploaded yet. Upload your first resume above.
              </p>
            ) : (
              workspace.resumes.map((res) => (
                <div
                  key={res.id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    res.isActive ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {res.fileName}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          ATS Score: {res.parsed.atsScore}/100 · Uploaded{' '}
                          {new Date(res.uploadedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    {res.isActive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleActivate(res.id)}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline shrink-0"
                      >
                        Set Active
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">
                    {res.parsed.executiveSummary}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!res.isActive) await handleActivate(res.id);
                        onNavigate('parser');
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Deep Extract
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(res)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                      {workspace.resumes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDelete(res.id)}
                          className="text-xs font-medium text-red-600 hover:text-red-700 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
