import React, { useRef, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Code2,
  FileCode2,
  GraduationCap,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { ModuleId, RagTestCase } from '../types';
import { CircularScore } from './CircularScore';
import { fileToResumePayload } from './ProfileResumesView';

interface ResumeParserViewProps {
  workspace: WorkspaceState;
  testCases: RagTestCase[];
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onNavigate: (module: ModuleId) => void;
  onNotify: (msg: string) => void;
}

export const ResumeParserView: React.FC<ResumeParserViewProps> = ({
  workspace,
  testCases,
  onWorkspaceUpdate,
  onNavigate,
  onNotify,
}) => {
  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const [activeTab, setActiveTab] = useState<'structured' | 'ats' | 'raw' | 'json'>('structured');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [skillCategory, setSkillCategory] = useState<'technical' | 'toolsAndFrameworks' | 'softSkills'>('technical');
  const [selectedSampleId, setSelectedSampleId] = useState(testCases[0]?.id ?? 'tc-01-backend-python');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const payload = await fileToResumePayload(file);
      const { workspace: updated } = await api.parseResume({ ...payload, setAsActive: true });
      onWorkspaceUpdate(updated);
      onNotify(`Parsed ${file.name} successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse resume.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const { workspace: updated } = await api.loadSampleResume(selectedSampleId);
      onWorkspaceUpdate(updated);
      onNotify('Loaded sample candidate resume profile.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample.');
    } finally {
      setBusy(false);
    }
  };

  const handleReParse = async () => {
    if (!activeResume) return;
    setBusy(true);
    setError(null);
    try {
      const { workspace: updated } = await api.parseResume({
        fileName: activeResume.fileName,
        rawText: activeResume.rawText,
        setAsActive: true,
      });
      onWorkspaceUpdate(updated);
      onNotify('AI Re-Parse completed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-parse failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeResume || !newSkill.trim()) return;
    const trimmed = newSkill.trim();
    const updatedParsed = {
      ...activeResume.parsed,
      skills: {
        ...activeResume.parsed.skills,
        [skillCategory]: Array.from(
          new Set([...activeResume.parsed.skills[skillCategory], trimmed])
        ),
      },
    };
    const { workspace: updated } = await api.updateParsedResume(activeResume.id, updatedParsed);
    onWorkspaceUpdate(updated);
    setNewSkill('');
    onNotify(`Added "${trimmed}" to verified skills.`);
  };

  const handleSaveVerify = async () => {
    if (!activeResume) return;
    const { workspace: updated } = await api.updateParsedResume(activeResume.id, activeResume.parsed);
    onWorkspaceUpdate(updated);
    onNotify('Parsed skills & profile verified and saved.');
  };

  if (!activeResume) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900">No Active Resume Found</h2>
        <p className="text-xs text-slate-500">
          Upload a PDF/TXT resume or load a sample candidate profile to run the AI Deep Resume Parser.
        </p>
        <button
          onClick={handleLoadSample}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          Load Sample Candidate Resume
        </button>
      </div>
    );
  }

  const parsed = activeResume.parsed;
  const initials = parsed.candidateName
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const totalSkills =
    parsed.skills.technical.length +
    parsed.skills.toolsAndFrameworks.length +
    parsed.skills.softSkills.length;

  return (
    <div className="space-y-6">
      {/* Header & Quick Action Bar */}
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            2. AI Deep Resume Parser &amp; ATS Audit Studio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active File: <span className="font-semibold text-slate-700">{activeResume.fileName}</span>
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,.json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Resume (PDF / DOCX / TXT)
          </button>

          <div className="flex items-center gap-2">
            <select
              value={selectedSampleId}
              onChange={(e) => setSelectedSampleId(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700"
            >
              {testCases.map((tc) => (
                <option key={tc.id} value={tc.id}>
                  Sample: {tc.candidateName} ({tc.targetDomain})
                </option>
              ))}
            </select>
            <button
              onClick={handleLoadSample}
              disabled={busy}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
            >
              Load Sample
            </button>
          </div>

          <button
            onClick={handleReParse}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            AI Re-Parse
          </button>

          <button
            onClick={handleSaveVerify}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            Save &amp; Verify
          </button>

          <button
            onClick={() => onNavigate('matching')}
            className="ml-auto px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Rocket className="w-3.5 h-3.5" />
            Run Matching Engine
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Dark Candidate Banner with Circular ATS Score */}
      <div className="rounded-2xl bg-slate-900 text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-lg font-extrabold shrink-0">
            {initials || 'ST'}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold font-display">{parsed.candidateName}</h2>
              <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                AI Parsed Profile
              </span>
            </div>
            <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">
              {parsed.email && <span>{parsed.email}</span>}
              {parsed.phone && <span>· {parsed.phone}</span>}
              {parsed.location && <span>· {parsed.location}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="grid grid-cols-4 gap-5 text-center border-r border-white/15 pr-6">
            <div>
              <div className="text-lg font-bold tabular-nums">{totalSkills}</div>
              <div className="text-[11px] text-slate-400">Skills</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums">{parsed.experience.length}</div>
              <div className="text-[11px] text-slate-400">Experience</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums">{parsed.projects.length}</div>
              <div className="text-[11px] text-slate-400">Projects</div>
            </div>
            <div>
              <div className="text-lg font-bold tabular-nums">{parsed.education.length}</div>
              <div className="text-[11px] text-slate-400">Education</div>
            </div>
          </div>
          <CircularScore score={parsed.atsScore} label="ATS SCORE" size={78} darkBg />
        </div>
      </div>

      {/* 4 View Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit flex-wrap">
        {[
          { id: 'structured', label: 'Structured Profile & Skills' },
          { id: 'ats', label: 'ATS Audit & Optimization' },
          { id: 'raw', label: 'Raw Extracted Text' },
          { id: 'json', label: 'JSON Schema View' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'structured' && (
        <div className="space-y-6">
          {/* Executive Summary */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Executive Professional Summary</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{parsed.executiveSummary}</p>
          </div>

          {/* AI Verified Skills Matrix */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold text-slate-900">AI Verified Skills Matrix</h3>
              <span className="text-xs font-semibold text-indigo-600 tabular-nums">
                {totalSkills} Total Skills Detected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Technical Skills &amp; Languages ({parsed.skills.technical.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {parsed.skills.technical.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Developer Tools &amp; Frameworks ({parsed.skills.toolsAndFrameworks.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {parsed.skills.toolsAndFrameworks.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Soft &amp; Professional Competencies ({parsed.skills.softSkills.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {parsed.skills.softSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Inline Skill Adder */}
            <form onSubmit={handleAddSkill} className="flex flex-wrap items-center gap-2 pt-2">
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value as typeof skillCategory)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="technical">Technical Skills</option>
                <option value="toolsAndFrameworks">Tools &amp; Frameworks</option>
                <option value="softSkills">Soft Competencies</option>
              </select>
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add verified skill (e.g. Kubernetes, GraphQL, LangGraph)..."
                className="flex-1 min-w-[220px] px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add to Matrix
              </button>
            </form>
          </div>

          {/* Experience & Education */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Work &amp; Internship Experience
                </h3>
              </div>
              {parsed.experience.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No prior formal work experience listed — projects &amp; academic credentials will be emphasized.
                </p>
              ) : (
                <div className="space-y-4">
                  {parsed.experience.map((exp, idx) => (
                    <div key={idx} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                      <div className="font-semibold text-sm text-slate-900">{exp.role}</div>
                      <div className="text-xs text-slate-500">
                        {exp.organization} · {exp.duration}
                        {exp.location ? ` · ${exp.location}` : ''}
                      </div>
                      <ul className="mt-2 space-y-1 list-disc list-inside text-xs text-slate-700">
                        {exp.highlights.map((h, hIdx) => (
                          <li key={hIdx}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Academic Background</h3>
              </div>
              <div className="space-y-4">
                {parsed.education.map((edu, idx) => (
                  <div key={idx} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                    <div className="font-semibold text-sm text-slate-900">{edu.degree}</div>
                    <div className="text-xs text-slate-500">
                      {edu.institution} · {edu.duration}
                    </div>
                    <div className="text-xs font-semibold text-emerald-700 mt-1 tabular-nums">
                      {edu.grade}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Highlighted Projects & Recommended Roles */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Highlighted Projects</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parsed.projects.map((proj, idx) => (
                <div key={idx} className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <div className="font-semibold text-sm text-slate-900">{proj.title}</div>
                  <div className="text-xs text-indigo-700 font-medium">
                    Stack: {proj.techStack.join(' · ')}
                  </div>
                  <p className="text-xs text-slate-700">{proj.description}</p>
                  {proj.impact && (
                    <p className="text-xs font-medium text-emerald-700">Impact: {proj.impact}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                AI Target Role &amp; Pathway Recommendations
              </div>
              <div className="text-xs text-slate-700">
                Recommended paths: {parsed.recommendedRoles.join(' · ')}
              </div>
            </div>
            <button
              onClick={() => onNavigate('matching')}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 whitespace-nowrap"
            >
              Run Matching Engine
            </button>
          </div>
        </div>
      )}

      {activeTab === 'ats' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">ATS Telemetry Metrics</h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Overall ATS Score</span>
                <span className="font-bold text-slate-900 tabular-nums">{parsed.atsScore}/100</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Strong Action Verbs</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {parsed.atsSummary.actionVerbCount}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Quantified Metrics</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {parsed.atsSummary.quantifiedMetricsCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Keyword Density Score</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {parsed.atsSummary.keywordDensityScore}%
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-emerald-700">ATS Strengths</h3>
            <ul className="space-y-2 text-xs text-slate-700 list-disc list-inside">
              {parsed.atsSummary.strengths.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-amber-700">Recommended ATS Improvements</h3>
            <ul className="space-y-2 text-xs text-slate-700 list-disc list-inside">
              {parsed.atsSummary.improvements.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'raw' && (
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileCode2 className="w-4 h-4 text-indigo-600" />
            Cleaned Resume Text Prepared for Vector Embedding
          </div>
          <pre className="rounded-lg bg-slate-900 text-slate-100 p-4 text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {activeResume.rawText}
          </pre>
        </div>
      )}

      {activeTab === 'json' && (
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
          <div className="text-sm font-bold text-slate-900">
            Structured Candidate JSON Schema
          </div>
          <pre className="rounded-lg bg-slate-900 text-emerald-300 p-4 text-xs font-mono whitespace-pre-wrap overflow-x-auto max-h-[540px]">
            {JSON.stringify(parsed, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
