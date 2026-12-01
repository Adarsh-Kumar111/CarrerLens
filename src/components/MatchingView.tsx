import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  FileEdit,
  FlaskConical,
  MessageSquareText,
  Play,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type {
  Internship,
  InternshipMatchResult,
  RagTestCase,
  RagTestRunResult,
} from '../types';
import { CircularScore } from './CircularScore';

interface MatchingViewProps {
  workspace: WorkspaceState;
  matches: InternshipMatchResult[];
  testCases: RagTestCase[];
  onMatchesUpdate: (matches: InternshipMatchResult[]) => void;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onTailorCoverLetter: (internship: Internship) => void;
  onAnalyzeSkillGap: (roleTitle: string) => void;
  onPrepareInterview: (roleTitle: string) => void;
  onNotify: (msg: string) => void;
}

export const MatchingView: React.FC<MatchingViewProps> = ({
  workspace,
  matches,
  testCases,
  onMatchesUpdate,
  onWorkspaceUpdate,
  onTailorCoverLetter,
  onAnalyzeSkillGap,
  onPrepareInterview,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'live' | 'testsuite' | 'docs'>('live');
  const [scoreFilter, setScoreFilter] = useState<'all' | '80' | '70'>('all');
  const [runningMatch, setRunningMatch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Test suite state
  const [runningTests, setRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<RagTestRunResult[]>([]);

  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const appliedIds = new Set(workspace.applications.map((a) => a.internshipId));

  const filteredMatches = useMemo(() => {
    if (scoreFilter === '80') return matches.filter((m) => m.overallScore >= 80);
    if (scoreFilter === '70') return matches.filter((m) => m.overallScore >= 70);
    return matches;
  }, [matches, scoreFilter]);

  const handleRunMatching = async (resumeId?: string) => {
    setRunningMatch(true);
    setError(null);
    try {
      const res = await api.runMatching(resumeId);
      onMatchesUpdate(res.matches);
      onNotify(`Vector RAG matching completed for ${res.resumeFileName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Matching engine failed.');
    } finally {
      setRunningMatch(false);
    }
  };

  const handleRunTests = async (testCaseId?: string) => {
    setRunningTests(true);
    setError(null);
    try {
      const res = await api.runRagTests(testCaseId);
      if (testCaseId) {
        setTestResults((prev) => {
          const without = prev.filter((p) => p.testCaseId !== testCaseId);
          return [...res.results, ...without];
        });
      } else {
        setTestResults(res.results);
      }
      onNotify(`Evaluated ${res.results.length} RAG test case(s) with Gemini Embeddings.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test suite failed.');
    } finally {
      setRunningTests(false);
    }
  };

  const handleQuickApply = async (match: InternshipMatchResult) => {
    try {
      const { workspace: updated } = await api.applyToInternship({
        internshipId: match.internship.id,
        status: 'Applied',
        resumeFileName: activeResume?.fileName || 'Active_Resume.pdf',
        matchScore: match.overallScore,
        notes: match.aiRationale,
      });
      onWorkspaceUpdate(updated);
      onNotify(`Applied to ${match.internship.company} (${match.internship.title}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record application.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            4. Job-Resume Matching &amp; Compatibility Scoring Agent
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real semantic embedding search over the Internship Vector DB + grounded Gemini RAG rationales.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            onClick={() => setSubTab('live')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'live' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Live Candidate Matches
          </button>
          <button
            onClick={() => setSubTab('testsuite')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              subTab === 'testsuite' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            RAG Test Suite ({testCases.length})
          </button>
          <button
            onClick={() => setSubTab('docs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              subTab === 'docs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            RAG Approach Docs
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {subTab === 'live' && (
        <div className="space-y-5">
          {/* Active Resume & Extracted Skill Stack Bar */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">Matching For Active Resume</div>
                <div className="text-sm font-bold text-slate-900">
                  {activeResume?.fileName || 'No active resume selected'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {workspace.resumes.length > 1 && (
                  <select
                    value={activeResume?.id}
                    onChange={async (e) => {
                      const { workspace: updated } = await api.activateResume(e.target.value);
                      onWorkspaceUpdate(updated);
                      handleRunMatching(e.target.value);
                    }}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    {workspace.resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.fileName}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={() => handleRunMatching(activeResume?.id)}
                  disabled={runningMatch || !activeResume}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${runningMatch ? 'animate-spin' : ''}`} />
                  {runningMatch ? 'Computing Vector Matches...' : 'Run Vector RAG Matching'}
                </button>
              </div>
            </div>

            {activeResume && (
              <div>
                <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  Extracted Skill Stack
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...activeResume.parsed.skills.technical,
                    ...activeResume.parsed.skills.toolsAndFrameworks,
                  ].map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">Filter by Match Score:</span>
              {[
                { id: 'all', label: `All Matches (${matches.length})` },
                { id: '80', label: '80%+ Strong Match' },
                { id: '70', label: '70%+ Good Match' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setScoreFilter(f.id as typeof scoreFilter)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    scoreFilter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Match Cards */}
          {matches.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-indigo-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">
                Ready to Run Semantic RAG Matching
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click &ldquo;Run Vector RAG Matching&rdquo; to embed your active resume with Gemini
                Embedding 2 and rank every internship in the Vector Database.
              </p>
              <button
                onClick={() => handleRunMatching(activeResume?.id)}
                disabled={runningMatch}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                {runningMatch ? 'Running...' : 'Run Matching Now'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMatches.map((m) => {
                const isApplied = appliedIds.has(m.internship.id);
                return (
                  <div
                    key={m.internship.id}
                    className="rounded-xl bg-white border border-slate-200 p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {m.internship.title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {m.internship.company} · {m.internship.location} ({m.internship.workMode}) ·{' '}
                          {m.internship.duration} ·{' '}
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {m.internship.stipend}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right text-xs">
                          <div className="text-slate-500">Vector Cosine</div>
                          <div className="font-bold text-indigo-600 tabular-nums">
                            {m.vectorSimilarity}%
                          </div>
                        </div>
                        <CircularScore score={m.overallScore} label="MATCH" size={72} />
                      </div>
                    </div>

                    {/* Compatibility Bars */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">Skills Compatibility</span>
                          <span className="text-indigo-700 tabular-nums">
                            {m.skillsCompatibility}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${m.skillsCompatibility}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">Domain &amp; Vector Fit</span>
                          <span className="text-emerald-700 tabular-nums">{m.domainFit}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${m.domainFit}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Matching vs Missing Skills */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-lg bg-emerald-50/60 border border-emerald-200 p-3.5">
                        <div className="text-xs font-bold text-emerald-800 mb-2">
                          Matching Skills You Possess ({m.matchingSkills.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {m.matchingSkills.length > 0 ? (
                            m.matchingSkills.map((sk) => (
                              <span
                                key={sk}
                                className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[11px] font-semibold text-emerald-800"
                              >
                                {sk}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-600">
                              Matched semantically via academic background &amp; projects.
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-lg bg-amber-50/50 border border-amber-200 p-3.5">
                        <div className="text-xs font-bold text-amber-900 mb-2">
                          Skills to Learn / Bridge ({m.missingSkills.length})
                        </div>
                        {m.missingSkills.length === 0 ? (
                          <div className="text-xs font-semibold text-emerald-700">
                            You meet all core required skills for this internship!
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {m.missingSkills.map((sk) => (
                              <span
                                key={sk}
                                className="px-2 py-0.5 rounded bg-white border border-amber-200 text-[11px] font-semibold text-amber-800"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Grounded AI Rationale */}
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                      <span className="font-bold text-slate-900">AI Compatibility Rationale: </span>
                      {m.aiRationale}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={() => onTailorCoverLetter(m.internship)}
                        className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1"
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
                          onClick={() => handleQuickApply(m)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Apply
                        </button>
                      )}

                      <button
                        onClick={() => onAnalyzeSkillGap(m.internship.title)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        Analyze Skill Gap
                      </button>

                      <button
                        onClick={() => onPrepareInterview(m.internship.title)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <MessageSquareText className="w-3.5 h-3.5" />
                        Prepare Interview
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'testsuite' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                RAG Internship Matching Evaluation Suite (8 Test Profiles)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tests Skill-Based, Education-Based, Experience-Based, Project-Based, Multi-Skill, AI/ML, Backend, Data Science &amp; Generative AI retrieval.
              </p>
            </div>
            <button
              onClick={() => handleRunTests()}
              disabled={runningTests}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {runningTests ? 'Running All 8 RAG Tests...' : 'Run All 8 Benchmark Tests'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {testCases.map((tc) => {
              const result = testResults.find((r) => r.testCaseId === tc.id);
              return (
                <div
                  key={tc.id}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-indigo-600">
                        {tc.matchFocus}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{tc.scenarioName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Candidate: <span className="font-semibold text-slate-700">{tc.candidateName}</span> ·{' '}
                        {tc.targetDomain}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRunTests(tc.id)}
                      disabled={runningTests}
                      className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 whitespace-nowrap"
                    >
                      Run Test
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">{tc.resumeSummary}</p>

                  {result ? (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-emerald-700">
                          Retrieved Top 3 Internships
                        </span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          {result.latencyMs}ms
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {result.topMatches.map((tm, idx) => (
                          <div
                            key={tm.internship.id}
                            className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded-md px-3 py-2"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900">
                                #{idx + 1} {tm.internship.title}
                              </span>
                              <span className="text-slate-500"> · {tm.internship.company}</span>
                            </div>
                            <span className="font-bold text-indigo-700 tabular-nums shrink-0 ml-2">
                              {tm.overallScore}% (Vec {tm.vectorSimilarity}%)
                            </span>
                          </div>
                        ))}
                      </div>

                      <p className="text-[11px] text-slate-700 leading-relaxed">
                        {result.groundedEvaluation}
                      </p>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 italic">
                      Click &ldquo;Run Test&rdquo; to compute live Gemini embeddings and Top-3 retrieval.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'docs' && (
        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5 text-sm text-slate-700 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              RAG-Based Internship Matching System — Architecture &amp; Approach
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Infosys Springboard Technical Documentation
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">1. Resume Data Preparation</div>
              <p>
                Uploaded PDF/TXT resumes are parsed via <code>gemini-4-hydrogen</code> structured JSON
                extraction into normalized fields (skills, tools, experience, education, projects)
                and formatted into a dense semantic candidate document.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">2. Structured Internship Dataset</div>
              <p>
                14 curated internships across AI/ML, Generative AI, Backend, Full Stack, Data
                Science, Data Analytics, Cloud/DevOps, Mobile, Cybersecurity, QA, and Design with
                complete required/preferred skills, education, experience, duration, and work mode.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">3. Vector Embeddings &amp; Cosine Store</div>
              <p>
                Every internship document is embedded via <code>gemini-embedding-2</code> and persisted
                in <code>.data/internship_vectors.json</code>. Candidate resumes are embedded at query
                time and ranked via exact Cosine Similarity + skill overlap metrics.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-slate-900">4. Grounded RAG / LLM Layer</div>
              <p>
                Retrieved top-K internships and candidate JSON are passed to{' '}
                <code>gemini-4-hydrogen</code> with strict grounding prompts and JSON schemas so
                compatibility rationales cite only verified source facts—zero hallucinated roles.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
