import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  FileEdit,
  FileText,
  Printer,
  Send,
  Sparkles,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { Internship, InternshipMatchResult, ModuleId } from '../types';

interface ResumeCoverLetterViewProps {
  workspace: WorkspaceState;
  internships: Internship[];
  matches: InternshipMatchResult[];
  preselectedInternship: Internship | null;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onNavigate: (module: ModuleId) => void;
  onNotify: (msg: string) => void;
}

type BuilderTab = 'tailor' | 'cover-letter' | 'cv-exporter';
type CvTemplate = 'modern-tech' | 'minimalist' | 'harvard';

const TONE_OPTIONS = [
  'Professional & Detailed',
  'Enthusiastic & Builder-Focused',
  'Concise & Executive',
  'Research & Academic',
];

export const ResumeCoverLetterView: React.FC<ResumeCoverLetterViewProps> = ({
  workspace,
  internships,
  matches,
  preselectedInternship,
  onWorkspaceUpdate,
  onNavigate,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<BuilderTab>('cover-letter');
  const [applyingWithCl, setApplyingWithCl] = useState(false);

  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];

  // Tab 1: Tailor Resume State
  const [tailorRole, setTailorRole] = useState(
    preselectedInternship?.title || workspace.profile.targetRole || 'Backend Developer Intern'
  );
  const [tailorJd, setTailorJd] = useState(preselectedInternship?.description || '');
  const [tailorLoading, setTailorLoading] = useState(false);
  const [tailorResult, setTailorResult] = useState<{
    tailoredSummary: string;
    atsKeywords: string[];
    optimizedBullets: string[];
  } | null>(null);

  // Tab 2: Cover Letter Generator State (Assignment 1)
  const [selectedInternshipId, setSelectedInternshipId] = useState<string>(
    preselectedInternship?.id || internships[0]?.id || ''
  );
  const [customCompany, setCustomCompany] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [tone, setTone] = useState(TONE_OPTIONS[0]);
  const [clLoading, setClLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');

  // Tab 3: Full CV Exporter State
  const [cvTemplate, setCvTemplate] = useState<CvTemplate>('modern-tech');
  const [cvName, setCvName] = useState(
    activeResume?.parsed.candidateName || workspace.profile.fullName
  );
  const [cvEmail, setCvEmail] = useState(activeResume?.parsed.email || workspace.profile.email);
  const [cvPhone, setCvPhone] = useState(activeResume?.parsed.phone || workspace.profile.phone);
  const [cvLocation, setCvLocation] = useState(
    activeResume?.parsed.location || workspace.profile.location
  );
  const [cvHeadline, setCvHeadline] = useState(workspace.profile.targetRole);
  const [cvSummary, setCvSummary] = useState(
    activeResume?.parsed.executiveSummary || workspace.profile.bio
  );
  const [cvSkills, setCvSkills] = useState(
    activeResume
      ? [...activeResume.parsed.skills.technical, ...activeResume.parsed.skills.toolsAndFrameworks].join(
          ', '
        )
      : ''
  );
  const [cvTailoring, setCvTailoring] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedInternship) {
      setActiveTab('cover-letter');
      setSelectedInternshipId(preselectedInternship.id);
      setTailorRole(preselectedInternship.title);
      setTailorJd(preselectedInternship.description);
    } else if (!selectedInternshipId && internships.length > 0) {
      setSelectedInternshipId(internships[0].id);
    }
  }, [preselectedInternship, internships]);

  useEffect(() => {
    if (activeResume) {
      setCvName(activeResume.parsed.candidateName || workspace.profile.fullName);
      setCvEmail(activeResume.parsed.email || workspace.profile.email);
      setCvPhone(activeResume.parsed.phone || workspace.profile.phone);
      setCvLocation(activeResume.parsed.location || workspace.profile.location);
      setCvSummary(activeResume.parsed.executiveSummary || workspace.profile.bio);
      setCvSkills(
        [
          ...activeResume.parsed.skills.technical,
          ...activeResume.parsed.skills.toolsAndFrameworks,
        ].join(', ')
      );
    }
  }, [activeResume?.id]);

  const selectedInternship =
    selectedInternshipId === 'custom'
      ? undefined
      : internships.find((i) => i.id === selectedInternshipId);

  const handleTailorResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tailorRole.trim()) return;
    setTailorLoading(true);
    setError(null);
    try {
      const res = await api.tailorResume(tailorRole.trim(), tailorJd.trim() || undefined);
      setTailorResult(res);
      onNotify(`Resume bullets & ATS summary tailored for ${tailorRole}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to tailor resume.');
    } finally {
      setTailorLoading(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    setClLoading(true);
    setError(null);
    try {
      const res = await api.generateCoverLetter({
        internshipId: selectedInternship?.id,
        companyName: selectedInternship ? selectedInternship.company : customCompany || 'Target Company',
        targetRole: selectedInternship ? selectedInternship.title : customRole || workspace.profile.targetRole,
        tone,
      });
      setCoverLetter(res.coverLetter);
      onNotify(
        `Personalized cover letter generated for ${
          selectedInternship ? `${selectedInternship.title} at ${selectedInternship.company}` : customRole || 'target role'
        }.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover letter generation failed.');
    } finally {
      setClLoading(false);
    }
  };

  const handleSaveAndApplyWithCoverLetter = async () => {
    if (!selectedInternship || !coverLetter.trim()) return;
    setApplyingWithCl(true);
    setError(null);
    try {
      const matchObj = matches.find((m) => m.internship.id === selectedInternship.id);
      const { workspace: updated } = await api.applyToInternship({
        internshipId: selectedInternship.id,
        status: 'Applied',
        resumeFileName: activeResume?.fileName || 'Active_Resume.pdf',
        matchScore: matchObj?.overallScore,
        coverLetterUsed: coverLetter.trim(),
        notes: `Applied directly from Cover Letter Studio (${tone}).`,
      });
      onWorkspaceUpdate(updated);
      onNotify(
        `Applied to ${selectedInternship.title} at ${selectedInternship.company} with cover letter attached!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save application.');
    } finally {
      setApplyingWithCl(false);
    }
  };

  const appliedWithCoverLetter = selectedInternship
    ? workspace.applications.find(
        (a) => a.internshipId === selectedInternship.id && Boolean(a.coverLetterUsed)
      )
    : undefined;

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied to clipboard.`);
    } catch {
      onNotify('Copy blocked by browser permissions.');
    }
  };

  const handleDownloadTxt = (text: string, fileName: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildPlainCvText = () => {
    const expText = (activeResume?.parsed.experience || [])
      .map(
        (ex) =>
          `${ex.role} — ${ex.organization} (${ex.duration})\n${ex.highlights
            .map((h) => `• ${h}`)
            .join('\n')}`
      )
      .join('\n\n');
    const projText = (activeResume?.parsed.projects || [])
      .map((pr) => `${pr.title} [${pr.techStack.join(', ')}]\n• ${pr.description}`)
      .join('\n\n');
    const eduText = (activeResume?.parsed.education || [])
      .map((ed) => `${ed.degree} — ${ed.institution} (${ed.duration}) ${ed.grade}`)
      .join('\n');

    return `${cvName}\n${cvHeadline}\n${cvEmail} | ${cvPhone} | ${cvLocation}\n\nPROFESSIONAL SUMMARY\n${cvSummary}\n\nTECHNICAL SKILLS\n${cvSkills}\n\nEXPERIENCE\n${expText}\n\nPROJECTS\n${projText}\n\nEDUCATION\n${eduText}`;
  };

  const handleAiTailorCv = async () => {
    setCvTailoring(true);
    setError(null);
    try {
      const res = await api.tailorResume(cvHeadline || workspace.profile.targetRole);
      setCvSummary(res.tailoredSummary);
      const existing = cvSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const merged = Array.from(new Set([...existing, ...res.atsKeywords]));
      setCvSkills(merged.join(', '));
      onNotify('CV summary and ATS keywords tailored to your target role.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to tailor CV.');
    } finally {
      setCvTailoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            6. Resume &amp; Cover Letter Customization Agent
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tailor resume impact bullets, generate internship-specific cover letters grounded in
            selected internship requirements, and export ATS-ready PDF CVs.
          </p>
        </div>

        {/* 3 Mode Tabs */}
        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
          {(
            [
              ['tailor', 'Tailor Resume for Role'],
              ['cover-letter', 'AI Cover Letter Generator'],
              ['cv-exporter', 'Full CV & PDF Exporter'],
            ] as [BuilderTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="no-print rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* TAB 1: TAILOR RESUME */}
      {activeTab === 'tailor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleTailorResume}
            className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">Target Role &amp; Job Description</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Internship Role
              </label>
              <input
                type="text"
                value={tailorRole}
                onChange={(e) => setTailorRole(e.target.value)}
                placeholder="e.g., Generative AI Engineering Intern"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paste Job Description (Optional)
              </label>
              <textarea
                rows={7}
                value={tailorJd}
                onChange={(e) => setTailorJd(e.target.value)}
                placeholder="Paste internship description, required skills, and responsibilities..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={tailorLoading || !activeResume}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {tailorLoading ? 'Tailoring with Gemini AI...' : 'Generate Tailored Resume Optimization'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-5">
            {!tailorResult ? (
              <div className="py-14 text-center space-y-2">
                <FileEdit className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Enter a target role and click Generate to receive tailored summary rewrites, ATS
                  keywords, and quantified project bullets.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Tailored Resume Output for {tailorRole}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        `SUMMARY:\n${tailorResult.tailoredSummary}\n\nATS KEYWORDS:\n${tailorResult.atsKeywords.join(', ')}\n\nOPTIMIZED BULLETS:\n${tailorResult.optimizedBullets
                          .map((b) => `• ${b}`)
                          .join('\n')}`,
                        'Tailored resume content'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy All
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Tailored Executive Summary
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                    {tailorResult.tailoredSummary}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    ATS High-Priority Keywords
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tailorResult.atsKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Quantified Impact Bullets (Grounded in Your Projects &amp; Experience)
                  </div>
                  <ul className="space-y-2">
                    {tailorResult.optimizedBullets.map((b, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200"
                      >
                        <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI COVER LETTER GENERATOR (ASSIGNMENT 1) */}
      {activeTab === 'cover-letter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Internship Selector + Fetched Details + Tone */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Select Target Internship
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fetches internship title, company, required skills, responsibilities, and
                requirements, and pairs them with your active resume ({activeResume?.fileName}).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Available Internships ({internships.length})
              </label>
              <select
                value={selectedInternshipId}
                onChange={(e) => setSelectedInternshipId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {internships.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} — {item.company} ({item.workMode})
                  </option>
                ))}
                <option value="custom">+ Custom Company / Role</option>
              </select>
            </div>

            {selectedInternship ? (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {selectedInternship.title}
                    </div>
                    <div className="text-indigo-700 font-semibold inline-flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5" />
                      {selectedInternship.company} · {selectedInternship.location}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-semibold shrink-0">
                    {selectedInternship.category}
                  </span>
                </div>

                <div>
                  <div className="font-bold text-slate-700 mb-1">Required Skills</div>
                  <div className="flex flex-wrap gap-1">
                    {selectedInternship.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-[11px] font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-slate-700 mb-1">Roles &amp; Responsibilities</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {selectedInternship.rolesAndResponsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="font-bold text-slate-700 mb-0.5">Requirements</div>
                  <p className="text-slate-600">
                    {selectedInternship.educationRequirements}.{' '}
                    {selectedInternship.experienceRequirements}. {selectedInternship.otherRequirements}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={customCompany}
                    onChange={(e) => setCustomCompany(e.target.value)}
                    placeholder="e.g., Infosys, Stripe, OpenAI"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Internship Role Title
                  </label>
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="e.g., AI Engineering Intern"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Writing Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleGenerateCoverLetter}
              disabled={clLoading || !activeResume}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {clLoading
                ? 'Drafting Personalized Letter...'
                : 'Generate Personalized Cover Letter'}
            </button>
          </div>

          {/* Right: Live Editable Cover Letter Output */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Personalized Cover Letter Output
                </h2>
                <p className="text-[11px] text-slate-500">
                  {selectedInternship
                    ? `Tailored specifically for ${selectedInternship.title} at ${selectedInternship.company}`
                    : 'Edit freely before copying or downloading.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyText(coverLetter, 'Cover letter')}
                  disabled={!coverLetter}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadTxt(
                      coverLetter,
                      `Cover_Letter_${(selectedInternship?.company || customCompany || 'Internship').replace(/\s+/g, '_')}.txt`
                    )
                  }
                  disabled={!coverLetter}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .txt
                </button>
                {selectedInternship && (
                  <button
                    type="button"
                    onClick={handleSaveAndApplyWithCoverLetter}
                    disabled={!coverLetter || applyingWithCl}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {applyingWithCl
                      ? 'Saving Application...'
                      : appliedWithCoverLetter
                      ? 'Update Attached Cover Letter'
                      : 'Save & Apply with This Cover Letter'}
                  </button>
                )}
              </div>
            </div>

            {appliedWithCoverLetter && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Saved &amp; attached to your {appliedWithCoverLetter.company} application in Tracker.
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  className="font-bold text-emerald-800 hover:underline whitespace-nowrap"
                >
                  Open Application Tracker →
                </button>
              </div>
            )}

            {!coverLetter && !clLoading ? (
              <div className="py-16 text-center space-y-2">
                <Briefcase className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Choose an internship on the left and click &ldquo;Generate Personalized Cover
                  Letter&rdquo;.
                </p>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  The AI agent automatically maps your resume skills, projects, and experience to
                  the selected internship&apos;s exact responsibilities and requirements.
                </p>
              </div>
            ) : (
              <textarea
                rows={18}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Your generated cover letter will appear here..."
                className="w-full p-4 text-xs leading-relaxed text-slate-800 rounded-lg border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FULL CV GENERATOR & PDF EXPORTER */}
      {activeTab === 'cv-exporter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls (Hidden during print) */}
          <div className="no-print lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">CV Template &amp; Live Editor</h2>
              <button
                type="button"
                onClick={handleAiTailorCv}
                disabled={cvTailoring || !activeResume}
                className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                {cvTailoring ? 'Tailoring...' : 'AI-Tailor to Profile'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select CV Design
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['modern-tech', 'Modern Tech'],
                    ['minimalist', 'Minimalist'],
                    ['harvard', 'Harvard ATS'],
                  ] as [CvTemplate, string][]
                ).map(([tpl, label]) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setCvTemplate(tpl)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                      cvTemplate === tpl
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={cvName}
                  onChange={(e) => setCvName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Headline Role
                </label>
                <input
                  type="text"
                  value={cvHeadline}
                  onChange={(e) => setCvHeadline(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="text"
                  value={cvEmail}
                  onChange={(e) => setCvEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={cvPhone}
                  onChange={(e) => setCvPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={cvLocation}
                onChange={(e) => setCvLocation(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Professional Summary
              </label>
              <textarea
                rows={4}
                value={cvSummary}
                onChange={(e) => setCvSummary(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Core Skills (Comma-Separated)
              </label>
              <textarea
                rows={3}
                value={cvSkills}
                onChange={(e) => setCvSkills(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-3 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF CV
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTxt(buildPlainCvText(), `${cvName.replace(/\s+/g, '_')}_CV.txt`)}
                className="py-2.5 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                .TXT
              </button>
              <button
                type="button"
                onClick={() => handleCopyText(buildPlainCvText(), 'CV text')}
                className="py-2.5 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>
            </div>
          </div>

          {/* Right Live Printable A4 CV Preview */}
          <div className="lg:col-span-7 print-only-cv rounded-xl bg-white border border-slate-200 p-8 shadow-sm">
            {cvTemplate === 'modern-tech' && (
              <div className="space-y-5 text-slate-900">
                <div className="border-b-2 border-indigo-600 pb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight font-display">{cvName}</h2>
                    <div className="text-sm font-semibold text-indigo-600">{cvHeadline}</div>
                  </div>
                  <div className="text-right text-[11px] text-slate-600 space-y-0.5">
                    <div>{cvEmail}</div>
                    <div>
                      {cvPhone} · {cvLocation}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                    Summary
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{cvSummary}</p>
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1.5">
                    Technical Stack
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {cvSkills
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 text-[11px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                  </div>
                </div>

                {(activeResume?.parsed.experience.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Experience
                    </h3>
                    {activeResume?.parsed.experience.map((exp, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            {exp.role} · {exp.organization}
                          </span>
                          <span className="text-slate-500 font-medium">{exp.duration}</span>
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                          {exp.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {(activeResume?.parsed.projects.length ?? 0) > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Projects
                    </h3>
                    {activeResume?.parsed.projects.map((proj, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <div className="text-xs font-bold">
                          {proj.title}{' '}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({proj.techStack.join(', ')})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700">{proj.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {(activeResume?.parsed.education.length ?? 0) > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Education
                    </h3>
                    {activeResume?.parsed.education.map((ed, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold">{ed.degree}</span> — {ed.institution}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ed.duration} · {ed.grade}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {cvTemplate === 'minimalist' && (
              <div className="space-y-5 text-slate-900">
                <div className="text-center border-b border-slate-200 pb-4">
                  <h2 className="text-2xl font-semibold tracking-tight">{cvName}</h2>
                  <div className="text-xs text-slate-600 mt-1">
                    {cvHeadline} · {cvEmail} · {cvPhone} · {cvLocation}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Profile</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{cvSummary}</p>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Skills</h3>
                  <p className="text-xs text-slate-700">{cvSkills}</p>
                </div>
                {(activeResume?.parsed.experience.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-slate-900">Experience</h3>
                    {activeResume?.parsed.experience.map((exp, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-xs font-semibold">
                          <span>
                            {exp.role}, {exp.organization}
                          </span>
                          <span className="text-slate-500">{exp.duration}</span>
                        </div>
                        <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px] text-slate-700">
                          {exp.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
                {(activeResume?.parsed.projects.length ?? 0) > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900">Selected Projects</h3>
                    {activeResume?.parsed.projects.map((proj, idx) => (
                      <div key={idx} className="text-[11px] text-slate-700">
                        <span className="font-semibold text-slate-900">{proj.title}:</span>{' '}
                        {proj.description}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {cvTemplate === 'harvard' && (
              <div className="space-y-4 text-slate-950 font-serif">
                <div className="text-center border-b border-slate-900 pb-2.5">
                  <h2 className="text-xl font-bold uppercase tracking-wide">{cvName}</h2>
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    {cvLocation} · {cvPhone} · {cvEmail}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase border-b border-slate-400 pb-0.5 mb-1.5">
                    Education
                  </h3>
                  {activeResume?.parsed.education.map((ed, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span>
                        <strong>{ed.institution}</strong> — {ed.degree}
                      </span>
                      <span>
                        {ed.duration} | {ed.grade}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase border-b border-slate-400 pb-0.5 mb-1.5">
                    Summary &amp; Technical Skills
                  </h3>
                  <p className="text-[11px] leading-relaxed mb-1">{cvSummary}</p>
                  <p className="text-[11px]">
                    <strong>Skills:</strong> {cvSkills}
                  </p>
                </div>

                {(activeResume?.parsed.experience.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase border-b border-slate-400 pb-0.5 mb-1.5">
                      Experience
                    </h3>
                    <div className="space-y-2">
                      {activeResume?.parsed.experience.map((exp, idx) => (
                        <div key={idx}>
                          <div className="flex justify-between text-xs font-bold">
                            <span>
                              {exp.organization} — {exp.role}
                            </span>
                            <span className="font-normal">{exp.duration}</span>
                          </div>
                          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
                            {exp.highlights.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(activeResume?.parsed.projects.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase border-b border-slate-400 pb-0.5 mb-1.5">
                      Technical Projects
                    </h3>
                    <div className="space-y-1.5">
                      {activeResume?.parsed.projects.map((proj, idx) => (
                        <div key={idx} className="text-[11px]">
                          <strong>{proj.title}</strong> ({proj.techStack.join(', ')}) —{' '}
                          {proj.description}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!activeResume && (
              <div className="py-12 text-center text-xs text-slate-500">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                Upload a resume first to populate experience, projects, and education fields.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
