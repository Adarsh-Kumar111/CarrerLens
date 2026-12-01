import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Database,
  FileEdit,
  MapPin,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { Internship } from '../types';

interface OpportunitiesViewProps {
  internships: Internship[];
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onTailorCoverLetter: (internship: Internship) => void;
  onNotify: (msg: string) => void;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  internships,
  workspace,
  onWorkspaceUpdate,
  onTailorCoverLetter,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All Roles');
  const [searchQuery, setSearchQuery] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState<'All' | 'Remote' | 'Hybrid' | 'On-site'>('All');

  // Grounded RAG Opportunities AI Assistant
  const [nlQuery, setNlQuery] = useState('');
  const [nlLoading, setNlLoading] = useState(false);
  const [nlAnswer, setNlAnswer] = useState<string | null>(null);
  const [nlError, setNlError] = useState<string | null>(null);
  const [indexing, setIndexing] = useState(false);

  // Detail & Apply modal states
  const [detailModal, setDetailModal] = useState<Internship | null>(null);
  const [applyModal, setApplyModal] = useState<Internship | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const appliedIds = new Set(workspace.applications.map((a) => a.internshipId));

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of internships) {
      counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
    }
    return [
      { name: 'All Roles', count: internships.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [internships]);

  const filtered = useMemo(() => {
    return internships.filter((item) => {
      if (selectedCategory !== 'All Roles' && item.category !== selectedCategory) return false;
      if (workModeFilter !== 'All' && item.workMode !== workModeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.company} ${item.description} ${item.requiredSkills.join(' ')} ${item.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [internships, selectedCategory, workModeFilter, searchQuery]);

  const handleQueryAi = async (customQuery?: string) => {
    const q = (customQuery ?? nlQuery).trim();
    if (!q) return;
    setNlQuery(q);
    setNlLoading(true);
    setNlError(null);
    try {
      const res = await api.queryInternships(q);
      setNlAnswer(res.answer);
    } catch (err) {
      setNlError(err instanceof Error ? err.message : 'Query failed.');
    } finally {
      setNlLoading(false);
    }
  };

  const handleReindex = async () => {
    setIndexing(true);
    try {
      const stats = await api.indexVectors(true);
      onNotify(`Vector DB indexed ${stats.count} internships (${stats.dimensions}-dim embeddings).`);
    } catch (err) {
      setNlError(err instanceof Error ? err.message : 'Indexing failed.');
    } finally {
      setIndexing(false);
    }
  };

  const openApplyModal = (internship: Internship) => {
    setApplyModal(internship);
    setCoverNote(
      `I am excited to submit my application for the ${internship.title} role at ${internship.company}. Based on my verified resume skills and technical projects, I am eager to contribute immediately.`
    );
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModal) return;
    setSubmittingApp(true);
    try {
      const { workspace: updated } = await api.applyToInternship({
        internshipId: applyModal.id,
        status: 'Applied',
        resumeFileName: activeResume?.fileName || 'Profile_Resume.pdf',
        notes: coverNote,
      });
      onWorkspaceUpdate(updated);
      onNotify(`Application submitted to ${applyModal.company} (${applyModal.title}).`);
      setApplyModal(null);
    } catch (err) {
      setNlError(err instanceof Error ? err.message : 'Failed to submit application.');
    } finally {
      setSubmittingApp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            3. Internship Knowledge Base &amp; RAG Opportunities
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured internship dataset indexed with Gemini Embedding vectors for grounded retrieval.
          </p>
        </div>

        <button
          onClick={handleReindex}
          disabled={indexing}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Database className="w-3.5 h-3.5 text-indigo-600" />
          {indexing ? 'Re-Indexing Vector DB...' : 'Re-Index Vector DB'}
        </button>
      </div>

      {/* Opportunities AI Assistant Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-700 text-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Opportunities AI Assistant (Vector RAG)
            </div>
            <p className="text-xs text-indigo-100 mt-1">
              Ask natural questions grounded strictly in the live internship dataset—titles, stipends, skills, and requirements.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Which Backend roles use Python & FastAPI?',
            'What Generative AI & LLM internships exist?',
            'Show Remote internships with stipends',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleQueryAi(prompt)}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleQueryAi();
            }}
            placeholder="Ask about stipends, skills, locations, or internship roles..."
            className="flex-1 px-4 py-2.5 rounded-lg bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleQueryAi()}
            disabled={nlLoading}
            className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
          >
            {nlLoading ? 'Searching Vector DB...' : 'Query Opportunities'}
          </button>
        </div>

        {nlError && (
          <div className="rounded-lg bg-red-950/60 border border-red-300/40 px-4 py-2.5 text-xs text-red-100">
            {nlError}
          </div>
        )}

        {nlAnswer && (
          <div className="rounded-xl bg-white/95 text-slate-900 p-4 text-xs leading-relaxed whitespace-pre-wrap">
            {nlAnswer}
          </div>
        )}
      </div>

      {/* Category Filter Bar & Search */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === cat.name
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title, company, skill, or city..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['All', 'Remote', 'Hybrid', 'On-site'] as const).map((wm) => (
              <button
                key={wm}
                onClick={() => setWorkModeFilter(wm)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  workModeFilter === wm
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {wm}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Internship Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((item) => {
          const isApplied = appliedIds.has(item.id);
          return (
            <div
              key={item.id}
              className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-indigo-200 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                      {item.category}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{item.title}</h3>
                    <div className="text-xs font-medium text-slate-600">{item.company}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-emerald-700 tabular-nums">
                      {item.stipend}
                    </div>
                    <div className="text-[11px] text-slate-500">{item.duration}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.location} · {item.workMode}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {item.duration}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>

                <div>
                  <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                    Required Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailModal(item)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  View Full Schema
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTailorCoverLetter(item)}
                    className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    Tailor Cover Letter
                  </button>
                  {isApplied ? (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Applied
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openApplyModal(item)}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Apply
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Internship Schema Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">{detailModal.category}</div>
                <h3 className="text-lg font-bold text-slate-900">{detailModal.title}</h3>
                <p className="text-xs text-slate-500">
                  {detailModal.company} · {detailModal.location} ({detailModal.workMode}) ·{' '}
                  {detailModal.duration} · {detailModal.stipend}
                </p>
              </div>
              <button
                onClick={() => setDetailModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div>
                <div className="font-bold text-slate-900 mb-1">Description</div>
                <p>{detailModal.description}</p>
              </div>
              <div>
                <div className="font-bold text-slate-900 mb-1">Roles &amp; Responsibilities</div>
                <ul className="list-disc list-inside space-y-1">
                  {detailModal.rolesAndResponsibilities.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="font-bold text-slate-900 mb-1">Required Skills</div>
                  <div>{detailModal.requiredSkills.join(', ')}</div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="font-bold text-slate-900 mb-1">Preferred Skills</div>
                  <div>{detailModal.preferredSkills.join(', ')}</div>
                </div>
              </div>
              <div>
                <span className="font-bold text-slate-900">Education Requirements: </span>
                {detailModal.educationRequirements}
              </div>
              <div>
                <span className="font-bold text-slate-900">Experience Requirements: </span>
                {detailModal.experienceRequirements}
              </div>
              <div>
                <span className="font-bold text-slate-900">Other Requirements: </span>
                {detailModal.otherRequirements}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => {
                  const target = detailModal;
                  setDetailModal(null);
                  onTailorCoverLetter(target);
                }}
                className="px-4 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
              >
                Tailor Cover Letter
              </button>
              <button
                onClick={() => {
                  const target = detailModal;
                  setDetailModal(null);
                  openApplyModal(target);
                }}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                Apply Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitApplication}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5" />
                  Apply to {applyModal.company}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">{applyModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setApplyModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Applicant Full Name
                </label>
                <input
                  type="text"
                  readOnly
                  value={workspace.profile.fullName}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Applicant Email
                </label>
                <input
                  type="text"
                  readOnly
                  value={workspace.profile.email}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
                />
              </div>
            </div>

            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-center justify-between">
              <span>Verified Profile Resume Attached: {activeResume?.fileName || 'Profile'}</span>
              <span className="font-bold">READY</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cover Note / Application Summary
              </label>
              <textarea
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingApp}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                {submittingApp ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
