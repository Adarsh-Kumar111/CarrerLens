import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileCheck2,
  FileEdit,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Sparkles,
  Sun,
  Target,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { api, setAuthToken, type WorkspaceState } from './lib/api';
import type {
  AuthUser,
  Internship,
  InternshipMatchResult,
  ModuleId,
  RagTestCase,
} from './types';
import { AuthPortal } from './components/AuthPortal';
import { DashboardView } from './components/DashboardView';
import { ProfileResumesView, fileToResumePayload } from './components/ProfileResumesView';
import { ResumeParserView } from './components/ResumeParserView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { MatchingView } from './components/MatchingView';
import { SkillGapView } from './components/SkillGapView';
import { ResumeCoverLetterView } from './components/ResumeCoverLetterView';
import { InterviewPrepView } from './components/InterviewPrepView';
import { ApplicationTrackerView } from './components/ApplicationTrackerView';
import { AssistantView } from './components/AssistantView';

interface NavItem {
  id: ModuleId;
  label: string;
  code: string;
  icon: React.FC<{ className?: string }>;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Talent Intelligence',
    items: [
      { id: 'dashboard', label: 'Command Cockpit', code: '00', icon: LayoutDashboard },
      { id: 'profile', label: 'Profile & Resumes', code: '01', icon: UserCheck },
      { id: 'parser', label: 'Deep ATS Parser', code: '02', icon: FileCheck2 },
    ],
  },
  {
    heading: 'Opportunities & RAG',
    items: [
      { id: 'opportunities', label: 'Internship Radar', code: '03', icon: Briefcase },
      { id: 'matching', label: 'AI Vector Matching', code: '04', icon: Target },
    ],
  },
  {
    heading: 'Grow Your Skills',
    items: [
      { id: 'skill-gap', label: 'Skill Gap & Roadmap', code: '05', icon: Compass },
      { id: 'builder', label: 'Resume & Cover Letter', code: '06', icon: FileEdit },
      { id: 'interview', label: 'Interview Practice', code: '07', icon: MessageSquareText },
    ],
  },
  {
    heading: 'Pipeline & Assistant',
    items: [
      { id: 'tracker', label: 'Application Tracker', code: '08', icon: ClipboardList },
      { id: 'assistant', label: 'Product RAG Chatbot', code: '09', icon: Bot },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [internships, setInternships] = useState<Internship[]>([]);
  const [testCases, setTestCases] = useState<RagTestCase[]>([]);
  const [matches, setMatches] = useState<InternshipMatchResult[]>([]);

  // Cross-module preselection state
  const [preselectedInternship, setPreselectedInternship] = useState<Internship | null>(null);
  const [preselectedRoleForGap, setPreselectedRoleForGap] = useState<string | null>(null);
  const [preselectedDomainForInterview, setPreselectedDomainForInterview] = useState<string | null>(
    null
  );

  // Shell UI states
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [askAiOpen, setAskAiOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [quickUploading, setQuickUploading] = useState(false);
  const quickFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleAuthSuccess = async (payload: {
    user: AuthUser;
    token: string;
    workspace: WorkspaceState;
  }) => {
    setAuthToken(payload.token);
    setUser(payload.user);
    setWorkspace(payload.workspace);
    setActiveModule('dashboard');

    try {
      const [intRes, tcRes] = await Promise.all([api.getInternships(), api.getTestCases()]);
      setInternships(intRes.internships);
      setTestCases(tcRes.testCases);
      if (payload.workspace.resumes.length > 0) {
        const matchRes = await api.runMatching();
        setMatches(matchRes.matches);
      }
    } catch {
      // Initial matching can also be triggered directly inside Module 4
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setWorkspace(null);
    setMatches([]);
    setAskAiOpen(false);
  };

  const handleQuickResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQuickUploading(true);
    try {
      const payload = await fileToResumePayload(file);
      const { workspace: updated } = await api.parseResume({
        ...payload,
        setAsActive: true,
      });
      setWorkspace(updated);
      notify(`Uploaded & parsed ${payload.fileName}.`);
      setActiveModule('parser');
      api.runMatching().then((r) => setMatches(r.matches)).catch(() => {});
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setQuickUploading(false);
      if (quickFileRef.current) quickFileRef.current.value = '';
    }
  };

  const handleTailorCoverLetter = (internship: Internship) => {
    setPreselectedInternship(internship);
    setActiveModule('builder');
  };

  const handleAnalyzeSkillGap = (roleTitle: string) => {
    setPreselectedRoleForGap(roleTitle);
    setActiveModule('skill-gap');
  };

  const handlePrepareInterview = (roleTitle: string) => {
    setPreselectedDomainForInterview(roleTitle);
    setActiveModule('interview');
  };

  if (!user || !workspace) {
    return <AuthPortal onSuccess={handleAuthSuccess} />;
  }

  const activeNav = ALL_NAV_ITEMS.find((n) => n.id === activeModule) ?? ALL_NAV_ITEMS[0];
  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const profileFieldsDone = [
    workspace.profile.fullName,
    workspace.profile.email,
    workspace.profile.university,
    workspace.profile.degreeMajor,
    workspace.profile.targetRole,
    workspace.profile.bio,
    activeResume?.fileName,
  ].filter(Boolean).length;
  const profilePct = Math.round((profileFieldsDone / 7) * 100);
  const atsPct = activeResume?.parsed.atsScore ?? 0;
  const topMatchPct = matches[0]?.overallScore ?? atsPct;
  const placementReadiness = Math.min(
    99,
    Math.round(atsPct * 0.45 + profilePct * 0.3 + topMatchPct * 0.25)
  );
  const initials = (user.fullName || 'A')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`min-h-screen theme-shell bg-[#F8FAFC] text-slate-900 flex ${darkMode ? 'dark' : ''}`}>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden no-print"
        />
      )}

      {/* Deep Navy Grouped Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen w-[272px] shrink-0 bg-[#0F172A] text-slate-200 border-r border-slate-800 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center font-bold text-xs tracking-wide">
              CL
            </div>
            <div>
              <div className="text-sm font-bold text-white font-display leading-tight">
                CareerLens
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                Infosys Springboard
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Categorized Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-1">
              <div className="px-3 pb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>{group.heading}</span>
                <span className="tabular-nums text-slate-500">{group.items.length}</span>
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Placement Readiness Card + Sign Out */}
        <div className="p-3 border-t border-slate-800 space-y-2.5">
          <div className="px-3.5 py-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-slate-300">
                Placement Readiness
              </span>
              <span className="font-bold text-emerald-400 tabular-nums">
                {placementReadiness}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${placementReadiness}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Target: {workspace.profile.targetRole || 'Software Intern'}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-7 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[11px] font-mono font-bold text-indigo-700 shrink-0">
                MOD-{activeNav.code}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 truncate">
                  Career &amp; Internship Acceleration Engine
                </div>
                <div className="text-sm font-bold text-slate-900 truncate">{activeNav.label}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={quickFileRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.json"
              className="hidden"
              onChange={handleQuickResumeUpload}
            />
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAskAiOpen(true)}
              className="px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask AI Assistant</span>
              <span className="sm:hidden">Ask AI</span>
            </button>

            <button
              type="button"
              onClick={() => quickFileRef.current?.click()}
              disabled={quickUploading}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              {quickUploading ? 'Parsing...' : '+ Upload Resume'}
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('profile')}
              className="hidden md:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors shrink-0"
            >
              <div className="w-7 h-7 rounded-md bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                {initials}
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-bold text-slate-900 max-w-[110px] truncate">
                  {user.fullName}
                </div>
                <div className="text-[10px] font-semibold text-indigo-600">Edit Profile</div>
              </div>
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView
              workspace={workspace}
              matches={matches}
              onNavigate={setActiveModule}
            />
          )}

          {activeModule === 'profile' && (
            <ProfileResumesView
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={setActiveModule}
              onNotify={notify}
            />
          )}

          {activeModule === 'parser' && (
            <ResumeParserView
              workspace={workspace}
              testCases={testCases}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={setActiveModule}
              onNotify={notify}
            />
          )}

          {activeModule === 'opportunities' && (
            <OpportunitiesView
              internships={internships}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onTailorCoverLetter={handleTailorCoverLetter}
              onNotify={notify}
            />
          )}

          {activeModule === 'matching' && (
            <MatchingView
              workspace={workspace}
              matches={matches}
              testCases={testCases}
              onMatchesUpdate={setMatches}
              onWorkspaceUpdate={setWorkspace}
              onTailorCoverLetter={handleTailorCoverLetter}
              onAnalyzeSkillGap={handleAnalyzeSkillGap}
              onPrepareInterview={handlePrepareInterview}
              onNotify={notify}
            />
          )}

          {activeModule === 'skill-gap' && (
            <SkillGapView
              workspace={workspace}
              matches={matches}
              preselectedRole={preselectedRoleForGap}
              onMatchesUpdate={setMatches}
              onNavigate={setActiveModule}
              onPrepareInterview={handlePrepareInterview}
              onNotify={notify}
            />
          )}

          {activeModule === 'builder' && (
            <ResumeCoverLetterView
              workspace={workspace}
              internships={internships}
              matches={matches}
              preselectedInternship={preselectedInternship}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={setActiveModule}
              onNotify={notify}
            />
          )}

          {activeModule === 'interview' && (
            <InterviewPrepView
              workspace={workspace}
              preselectedDomain={preselectedDomainForInterview}
              onNotify={notify}
            />
          )}

          {activeModule === 'tracker' && (
            <ApplicationTrackerView
              workspace={workspace}
              internships={internships}
              onWorkspaceUpdate={setWorkspace}
              onTailorCoverLetter={handleTailorCoverLetter}
              onPrepareInterview={handlePrepareInterview}
              onNotify={notify}
            />
          )}

          {activeModule === 'assistant' && (
            <AssistantView
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-20 right-6 z-50 max-w-sm rounded-xl bg-slate-900 text-white px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs font-medium border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Ask AI Button */}
      {activeModule !== 'assistant' && (
        <button
          type="button"
          onClick={() => setAskAiOpen(true)}
          className="no-print fixed bottom-5 right-6 z-30 px-4 py-3 rounded-full bg-indigo-600 text-white text-xs font-semibold shadow-lg hover:bg-indigo-700 transition-colors inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Ask AI
        </button>
      )}

      {/* Slide-over Ask AI Drawer */}
      {askAiOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/40">
          <div className="w-full max-w-lg bg-[#F8FAFC] h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-indigo-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    CareerLens Quick Assistant
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Product RAG Helper &amp; Career Companion
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAskAiOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 p-4">
              <AssistantView
                workspace={workspace}
                onWorkspaceUpdate={setWorkspace}
                onNotify={notify}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
