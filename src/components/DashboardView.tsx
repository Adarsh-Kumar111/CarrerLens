import React from 'react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  ClipboardList,
  Compass,
  FileCheck2,
  FileEdit,
  MessageSquareText,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import type { WorkspaceState } from '../lib/api';
import type { InternshipMatchResult, ModuleId } from '../types';

interface DashboardViewProps {
  workspace: WorkspaceState;
  matches: InternshipMatchResult[];
  onNavigate: (module: ModuleId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  matches,
  onNavigate,
}) => {
  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];
  const parsed = activeResume?.parsed;
  const skillCount = parsed
    ? parsed.skills.technical.length + parsed.skills.toolsAndFrameworks.length
    : 0;
  const profileCompletion = Math.min(
    100,
    Math.round(
      ([
        workspace.profile.fullName,
        workspace.profile.email,
        workspace.profile.university,
        workspace.profile.degreeMajor,
        workspace.profile.targetRole,
        workspace.profile.bio,
        activeResume?.fileName,
      ].filter(Boolean).length /
        7) *
        100
    )
  );
  const topMatch = matches[0];

  const moduleCards: {
    id: ModuleId;
    num: string;
    title: string;
    desc: string;
    status: string;
    cta: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'profile',
      num: '1.',
      title: 'Profile & Resumes',
      desc: 'Manage personal career details, academic records, and resume versions.',
      status: `${profileCompletion}% Ready`,
      cta: 'Edit Profile',
      icon: <UserCheck className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'parser',
      num: '2.',
      title: 'Resume Parser',
      desc: 'Deep-extract skills, projects, experience, and ATS audit insights.',
      status: `${skillCount} Skills Verified`,
      cta: 'View Extraction',
      icon: <FileCheck2 className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'opportunities',
      num: '3.',
      title: 'Internship Knowledge Base',
      desc: 'Browse curated openings & query the vector-indexed internship KB.',
      status: '14+ Indexed Roles',
      cta: 'Explore Opportunities',
      icon: <Briefcase className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'matching',
      num: '4.',
      title: 'Job-Resume Matching',
      desc: 'Semantic RAG vector similarity scoring and 8-case benchmark suite.',
      status: topMatch ? `Top: ${topMatch.overallScore}%` : 'RAG Ready',
      cta: 'See Matches',
      icon: <Target className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'skill-gap',
      num: '5.',
      title: 'Skill Gap Analysis',
      desc: 'Benchmark your skills against industry roles and build a learning roadmap.',
      status: 'Diagnostics',
      cta: 'Analyze Gaps',
      icon: <Compass className="w-4 h-4 text-amber-600" />,
    },
    {
      id: 'builder',
      num: '6.',
      title: 'Resume & Cover Letter Agent',
      desc: 'Tailor resumes, generate role-specific cover letters, and export Harvard PDFs.',
      status: '3 CV Templates',
      cta: 'Build & Tailor',
      icon: <FileEdit className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'interview',
      num: '7.',
      title: 'Interview Prep Agent',
      desc: 'Domain technical & STAR questions with live AI mock answer evaluation.',
      status: parsed ? `${parsed.atsScore}% ATS Base` : 'Ready',
      cta: 'Practice Mock',
      icon: <MessageSquareText className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'tracker',
      num: '8.',
      title: 'Application Tracker',
      desc: 'Manage submitted internship applications, interview stages, and follow-ups.',
      status: `${workspace.applications.length} Tracked`,
      cta: 'Manage Pipeline',
      icon: <ClipboardList className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'assistant',
      num: '9.',
      title: 'AI Career & Product RAG Agent',
      desc: 'Dual-mode RAG Product Assistant with memory & personalized Career Coach.',
      status: 'Memory Active',
      cta: 'Launch Assistant',
      icon: <Bot className="w-4 h-4 text-indigo-600" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-indigo-100">
            Student Career Command Center
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold font-display tracking-tight">
            Welcome back, {workspace.profile.fullName.split(' ')[0]}!
          </h1>
          <p className="text-sm text-indigo-100">
            Target Role: <span className="font-semibold text-white">{workspace.profile.targetRole}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Major: <span className="font-semibold text-white">{workspace.profile.degreeMajor}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('opportunities')}
            className="px-4 py-2.5 rounded-lg bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-colors whitespace-nowrap"
          >
            Browse Opportunities
          </button>
          <button
            onClick={() => onNavigate('assistant')}
            className="px-4 py-2.5 rounded-lg bg-indigo-500/40 border border-white/25 text-white text-sm font-semibold hover:bg-indigo-500/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            AI Career Assistant
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">Profile &amp; ATS Score</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {parsed ? `${parsed.atsScore}%` : `${profileCompletion}%`}
            </span>
            <span className="text-xs font-medium text-emerald-700">Verified</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Active: {activeResume?.fileName || 'None'}</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">Extracted Skill Stack</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{skillCount}</span>
            <span className="text-xs font-medium text-indigo-600">Indexed</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Technical &amp; Framework Competencies</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">Semantic Vector Matches</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {matches.length > 0 ? matches.filter((m) => m.overallScore >= 60).length : '14+'}
            </span>
            <span className="text-xs font-medium text-indigo-600">
              {topMatch ? `Top ${topMatch.overallScore}%` : 'Run RAG'}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Gemini Embedding Cosine Store</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">Applications Tracked</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {workspace.applications.length}
            </span>
            <span className="text-xs font-medium text-emerald-700">Pipeline Active</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Tracked across all stages</div>
        </div>
      </div>

      {/* 9 Core Career Modules Grid */}
      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-display">
            The 9 Core Career Modules
          </h2>
          <p className="text-xs text-slate-500">
            Autonomous RAG agents synchronized with your active resume and career objectives.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {moduleCards.map((card) => (
            <button
              key={card.id}
              onClick={() => onNavigate(card.id)}
              className="text-left rounded-xl bg-white border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center">
                      {card.icon}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {card.num} {card.title}
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                    {card.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
