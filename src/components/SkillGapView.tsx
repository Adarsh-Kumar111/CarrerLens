import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Compass,
  ExternalLink,
  FileEdit,
  FolderGit2,
  ListChecks,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  X,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { InternshipMatchResult, ModuleId, SkillGapReport } from '../types';
import { CircularScore } from './CircularScore';

interface SkillGapViewProps {
  workspace: WorkspaceState;
  matches: InternshipMatchResult[];
  preselectedRole: string | null;
  onMatchesUpdate: (matches: InternshipMatchResult[]) => void;
  onNavigate: (module: ModuleId) => void;
  onPrepareInterview: (role: string) => void;
  onNotify: (msg: string) => void;
}

type PlanStatus = 'to-learn' | 'completed' | 'dismissed';

interface LearningPlanSkill {
  skill: string;
  requestedBy: { title: string; company: string; score: number }[];
  status: PlanStatus;
}

const TARGET_ROLES = [
  'Backend Developer',
  'Full Stack Developer',
  'Generative AI & LLM Engineer',
  'Data Scientist / ML Engineer',
  'Cloud & DevOps Engineer',
  'Frontend Developer',
  'Cybersecurity Analyst',
  'Data Analyst',
];

type GapTab = 'overview' | 'matrix' | 'roadmap' | 'courses' | 'projects' | 'diagnostics';

export const SkillGapView: React.FC<SkillGapViewProps> = ({
  workspace,
  matches,
  preselectedRole,
  onMatchesUpdate,
  onNavigate,
  onPrepareInterview,
  onNotify,
}) => {
  const [selectedRole, setSelectedRole] = useState<string>(
    preselectedRole || workspace.profile.targetRole || TARGET_ROLES[0]
  );
  const [customRole, setCustomRole] = useState('');
  const [activeTab, setActiveTab] = useState<GapTab>('overview');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<SkillGapReport | null>(null);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Top-Matched Internships Learning Plan state (Screenshot 2 workflow)
  const [topMatchCount, setTopMatchCount] = useState<number>(5);
  const [analyzingMatches, setAnalyzingMatches] = useState(false);
  const [planTab, setPlanTab] = useState<'to-learn' | 'completed' | 'dismissed' | 'all'>('to-learn');
  const [learningPlan, setLearningPlan] = useState<LearningPlanSkill[]>([]);
  const [planAnalyzedCount, setPlanAnalyzedCount] = useState<number>(0);

  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const recognizedSkills = activeResume
    ? Array.from(
        new Set([
          ...activeResume.parsed.skills.technical,
          ...activeResume.parsed.skills.toolsAndFrameworks,
        ])
      )
    : [];

  const runAnalysis = async (roleToAnalyze: string) => {
    const clean = roleToAnalyze.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const { report: resReport } = await api.analyzeSkillGap(clean);
      setReport(resReport);
      setCompletedTasks({});
      onNotify(`Skill gap diagnostic generated for ${clean}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze skill gap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (preselectedRole) {
      setSelectedRole(preselectedRole);
      runAnalysis(preselectedRole);
    }
  }, [preselectedRole]);

  const toggleTask = (taskId: string) => {
    setCompletedTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleAnalyzeTopMatches = async () => {
    if (!activeResume) return;
    setAnalyzingMatches(true);
    setError(null);
    try {
      let currentMatches = matches;
      if (currentMatches.length === 0) {
        const res = await api.runMatching(activeResume.id);
        currentMatches = res.matches;
        onMatchesUpdate(res.matches);
      }

      const slice = currentMatches.slice(0, topMatchCount);
      const skillMap = new Map<string, { title: string; company: string; score: number }[]>();

      for (const m of slice) {
        for (const missing of m.missingSkills) {
          const clean = missing.trim();
          if (!clean) continue;
          const arr = skillMap.get(clean) ?? [];
          arr.push({
            title: m.internship.title,
            company: m.internship.company,
            score: m.overallScore,
          });
          skillMap.set(clean, arr);
        }
      }

      setLearningPlan((prev) => {
        const prevStatusBySkill = new Map(prev.map((item) => [item.skill.toLowerCase(), item.status]));
        const next: LearningPlanSkill[] = Array.from(skillMap.entries())
          .sort((a, b) => b[1].length - a[1].length)
          .map(([skill, requestedBy]) => ({
            skill,
            requestedBy,
            status: prevStatusBySkill.get(skill.toLowerCase()) ?? 'to-learn',
          }));
        return next;
      });
      setPlanAnalyzedCount(slice.length);
      onNotify(
        `Analyzed missing skills across your top ${slice.length} matched internships.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze top matched internships.');
    } finally {
      setAnalyzingMatches(false);
    }
  };

  const setSkillPlanStatus = (skill: string, status: PlanStatus) => {
    setLearningPlan((prev) =>
      prev.map((item) => (item.skill === skill ? { ...item, status } : item))
    );
  };

  const toLearnCount = learningPlan.filter((i) => i.status === 'to-learn').length;
  const completedCount = learningPlan.filter((i) => i.status === 'completed').length;
  const dismissedCount = learningPlan.filter((i) => i.status === 'dismissed').length;
  const visiblePlanItems = learningPlan.filter((item) =>
    planTab === 'all' ? true : item.status === planTab
  );

  const totalRoadmapTasks =
    report?.roadmapPhases.reduce((acc, p) => acc + p.tasks.length, 0) ?? 0;
  const doneRoadmapTasks = Object.values(completedTasks).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            5. Skill Gap Analysis &amp; Recommendation Agent
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Benchmark your active resume ({activeResume?.fileName || 'No resume'}) against industry
            hiring bars and build a structured learning roadmap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => runAnalysis(customRole.trim() || selectedRole)}
          disabled={loading || !activeResume}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Sparkles className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Running Diagnostic...' : 'Run Skill Gap Analysis'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Top Matched Internships Learning Plan (from Screenshot 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Skills on Your Resume</h2>
            <span className="text-xs font-bold text-indigo-700 tabular-nums">
              {recognizedSkills.length} recognised skills
            </span>
          </div>
          {recognizedSkills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recognizedSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium"
                >
                  {sk}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Upload a resume to extract your verified skills.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Update My Learning Plan</h2>
            <p className="text-xs text-slate-500 mt-1">
              Compares your resume with your best-matching RAG internships and lists the skills to
              learn while preserving your progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={topMatchCount}
              onChange={(e) => setTopMatchCount(Number(e.target.value))}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value={3}>Top 3 matches</option>
              <option value={5}>Top 5 matches</option>
              <option value={8}>Top 8 matches</option>
            </select>
            <button
              type="button"
              onClick={handleAnalyzeTopMatches}
              disabled={analyzingMatches || !activeResume}
              className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Sparkles className={`w-3.5 h-3.5 ${analyzingMatches ? 'animate-spin' : ''}`} />
              {analyzingMatches ? 'Analyzing Matches...' : `Analyze My Top ${topMatchCount} Matches`}
            </button>
          </div>
        </div>
      </div>

      {/* Your Learning Plan Tabs (To Learn / Completed / Dismissed / All) */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your Learning Plan</h2>
            <p className="text-[11px] text-slate-500">
              {planAnalyzedCount > 0
                ? `Missing skills extracted across your top ${planAnalyzedCount} matched internships`
                : 'Click "Analyze My Top 5 Matches" above to build your personalized skill learning queue.'}
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            {(
              [
                ['to-learn', `To Learn (${toLearnCount})`],
                ['completed', `Completed (${completedCount})`],
                ['dismissed', `Dismissed (${dismissedCount})`],
                ['all', `All (${learningPlan.length})`],
              ] as ['to-learn' | 'completed' | 'dismissed' | 'all', string][]
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setPlanTab(tabId)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  planTab === tabId ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {learningPlan.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No skill gaps queued yet. Click &ldquo;Analyze My Top {topMatchCount} Matches&rdquo; to
            compare your active resume against your best internship matches.
          </p>
        ) : visiblePlanItems.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No skills in the <strong>{planTab.replace('-', ' ')}</strong> tab right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visiblePlanItems.map((item) => (
              <div
                key={item.skill}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{item.skill}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
                      Requested by {item.requestedBy.length} match
                      {item.requestedBy.length > 1 ? 'es' : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.requestedBy.map((r) => `${r.title} (${r.company})`).join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => setSkillPlanStatus(item.skill, 'completed')}
                      title="Mark as completed"
                      className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100 inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      Done
                    </button>
                  )}
                  {item.status !== 'dismissed' && (
                    <button
                      type="button"
                      onClick={() => setSkillPlanStatus(item.skill, 'dismissed')}
                      title="Dismiss skill"
                      className="px-2 py-1 rounded bg-white text-slate-600 border border-slate-200 text-[11px] font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      Dismiss
                    </button>
                  )}
                  {item.status !== 'to-learn' && (
                    <button
                      type="button"
                      onClick={() => setSkillPlanStatus(item.skill, 'to-learn')}
                      title="Move back to To Learn"
                      className="px-2 py-1 rounded bg-white text-indigo-700 border border-indigo-200 text-[11px] font-semibold hover:bg-indigo-50 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Role Benchmarking Selector */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Target className="w-4 h-4 text-indigo-600" />
            Select Target Internship Role Benchmark
          </div>
          <span className="text-xs text-slate-500">
            Active benchmark:{' '}
            <strong className="text-slate-900">{customRole.trim() || selectedRole}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {TARGET_ROLES.map((role) => {
            const active = !customRole.trim() && selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setCustomRole('');
                  setSelectedRole(role);
                  runAnalysis(role);
                }}
                disabled={loading}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customRole.trim()) runAnalysis(customRole.trim());
          }}
          className="flex flex-wrap gap-2 pt-1"
        >
          <input
            type="text"
            value={customRole}
            onChange={(e) => setCustomRole(e.target.value)}
            placeholder="Or enter a custom target role (e.g., AI Agent Engineer, SRE Intern)..."
            className="flex-1 min-w-[240px] px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !customRole.trim() || !activeResume}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Benchmark Custom Role
          </button>
        </form>
      </div>

      {!report && !loading && (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Ready to Benchmark Your Resume</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Pick a target role above or click &ldquo;Run Skill Gap Analysis&rdquo; to evaluate your
            readiness score, ATS keyword coverage, 3-way competency matrix, and study roadmap.
          </p>
          <button
            type="button"
            onClick={() => runAnalysis(customRole.trim() || selectedRole)}
            disabled={!activeResume}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            Analyze Against {customRole.trim() || selectedRole}
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-700">
            Auditing resume competencies against {customRole.trim() || selectedRole}...
          </p>
        </div>
      )}

      {report && !loading && (
        <div className="space-y-6">
          {/* Dark Hero Summary Card */}
          <div className="rounded-xl bg-slate-950 text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <CircularScore score={report.readinessScore} label="READINESS" size={88} darkBg />
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Target Benchmark · {report.targetRole}
                </div>
                <h2 className="text-lg font-bold font-display">
                  {report.readinessScore >= 75
                    ? 'Strong Hiring Readiness'
                    : report.readinessScore >= 55
                    ? 'Developing Fit — Targeted Upskilling Needed'
                    : 'Foundational Stage — High Upskilling Opportunity'}
                </h2>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Priority Focus: <span className="text-white font-semibold">{report.topUpskillingPriority}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 shrink-0">
              <div className="rounded-lg bg-white/10 px-3 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-emerald-300">
                  {report.acquiredCount}
                </div>
                <div className="text-[10px] text-slate-300">Acquired</div>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-amber-300">
                  {report.criticalGapsCount}
                </div>
                <div className="text-[10px] text-slate-300">Critical Gaps</div>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-sky-300">
                  {report.secondaryCount}
                </div>
                <div className="text-[10px] text-slate-300">Nice-to-Have</div>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 text-center">
                <div className="text-base font-bold tabular-nums text-indigo-300">
                  {report.phasesCount}
                </div>
                <div className="text-[10px] text-slate-300">Phases</div>
              </div>
            </div>
          </div>

          {/* 6 Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
            {(
              [
                ['overview', 'Executive Overview'],
                ['matrix', '3-Way Competency Matrix'],
                ['roadmap', `Interview Roadmap (${doneRoadmapTasks}/${totalRoadmapTasks})`],
                ['courses', 'Curated Courses'],
                ['projects', 'Capstone Projects'],
                ['diagnostics', 'Full Diagnostics'],
              ] as [GapTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Executive Assessment</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{report.executiveSummary}</p>
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-xs font-bold text-slate-800 mb-1">Recruiter Perspective</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{report.recruiterTip}</p>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">ATS Keyword Screening</h3>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      {report.atsScreeningStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    High-impact keywords recruiters expect for {report.targetRole} that are missing
                    or under-emphasized in your resume:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="px-2.5 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-indigo-950 font-medium">
                  Turn these insights into immediate action across CareerLens:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('builder')}
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    Tailor Resume Keywords
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrepareInterview(report.targetRole)}
                    className="px-3.5 py-2 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 inline-flex items-center gap-1.5"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    Practice {report.targetRole} Interview
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'matrix' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-xl bg-white border border-emerald-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-emerald-900 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Verified Acquired Skills
                  </h3>
                  <span className="text-xs font-bold tabular-nums text-emerald-700">
                    {report.acquiredSkills.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {report.acquiredSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-amber-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-900 inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Critical Skill Gaps
                  </h3>
                  <span className="text-xs font-bold tabular-nums text-amber-700">
                    {report.criticalGaps.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {report.criticalGaps.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-sky-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-sky-900 inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-sky-600" />
                    Competitive Bonus Skills
                  </h3>
                  <span className="text-xs font-bold tabular-nums text-sky-700">
                    {report.secondarySkills.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {report.secondarySkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'roadmap' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <ListChecks className="w-4 h-4 text-indigo-600" />
                  Interactive Study Checklist Progress
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-40 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{
                        width: `${
                          totalRoadmapTasks
                            ? Math.round((doneRoadmapTasks / totalRoadmapTasks) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-slate-700">
                    {doneRoadmapTasks}/{totalRoadmapTasks} tasks
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {report.roadmapPhases.map((phase, idx) => (
                  <div
                    key={phase.id}
                    className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                          Phase {idx + 1} · {phase.duration}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{phase.phaseTitle}</h3>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {phase.tasks.map((task) => {
                        const checked = !!completedTasks[task.id];
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            className="w-full text-left flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`text-xs leading-relaxed ${
                                checked ? 'line-through text-slate-400' : 'text-slate-700'
                              }`}
                            >
                              {task.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {report.curatedCourses.map((course, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                        {course.provider}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {course.level}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{course.title}</h3>
                    <p className="text-xs text-slate-600">
                      Closes skill gap: <span className="font-semibold">{course.focusSkill}</span>
                    </p>
                  </div>
                  <a
                    href={course.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Open Course Resource
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {report.capstoneProjects.map((proj, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                      <FolderGit2 className="w-4 h-4 text-indigo-600" />
                      {proj.title}
                    </div>
                    <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {proj.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{proj.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {proj.skillsCovered.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Full Competency Diagnostic JSON</h3>
              <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto max-h-[420px]">
                {JSON.stringify(report, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
