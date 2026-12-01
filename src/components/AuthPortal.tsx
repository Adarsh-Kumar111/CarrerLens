import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Check,
  Eye,
  EyeOff,
  FileSearch,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthPortalProps {
  onSuccess: (payload: { user: AuthUser; token: string; workspace: WorkspaceState }) => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'landing' | 'signup' | 'signin'>('landing');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordChecks = useMemo(
    () => [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'Uppercase & lowercase letter', met: /[a-z]/.test(password) && /[A-Z]/.test(password) },
      { label: 'Contains a number', met: /\d/.test(password) },
    ],
    [password]
  );

  const allCriteriaMet = passwordChecks.every((c) => c.met);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!allCriteriaMet) {
          throw new Error('Please satisfy all password strength requirements.');
        }
        const res = await api.register(fullName, email, password);
        onSuccess(res);
      } else {
        const res = await api.login(email, password);
        onSuccess(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin();
      onSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'landing') {
    return (
      <div className="min-h-screen bg-white text-slate-900 flex flex-col">
        {/* Clean 3-zone top navigation */}
        <header className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <Brain className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
                CareerLens
              </span>
            </div>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button onClick={() => setMode('signin')} className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0">
                Resume Parser
              </button>
              <button onClick={() => setMode('signin')} className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0">
                RAG Matching
              </button>
              <button onClick={() => setMode('signin')} className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0">
                Cover Letters
              </button>
              <button onClick={() => setMode('signin')} className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0">
                Interview Prep
              </button>
              <button onClick={() => setMode('signin')} className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0">
                AI Assistant
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setMode('signin')}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                onClick={() => setMode('signup')}
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                Get Started Free
              </button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="flex-1 flex items-center">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Career &amp; Internship Acceleration Engine
              </p>
              <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12] font-display [text-wrap:balance]">
                Accelerate Your Career with{' '}
                <span className="text-indigo-600">CareerLens</span>
              </h1>
              <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
                An integrated 9-module career operating system combining semantic Vector RAG
                internship matching, deep ATS resume parsing, skill gap diagnostics, tailored
                cover letters, mock interview evaluation, and conversational career guidance.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => setMode('signup')}
                  className="px-6 py-3 rounded-lg bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDemoLogin}
                  disabled={loading}
                  className="px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {loading ? 'Loading Workspace...' : 'Launch Demo Student Portal'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 max-w-md">
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">9</div>
                  <div className="text-xs text-slate-500">AI Modules</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">14+</div>
                  <div className="text-xs text-slate-500">Indexed Internships</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">8</div>
                  <div className="text-xs text-slate-500">RAG Test Profiles</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Semantic RAG Compatibility Preview
                    </div>
                    <div className="text-xs text-slate-500">
                      Gemini Embedding Vector Search · Grounded Matching
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-700 tabular-nums">
                    89% Match
                  </span>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-slate-900">Backend Developer Intern</h3>
                      <p className="text-xs text-slate-500">
                        TechNova Cloud · Hyderabad (Hybrid) · 6 Months · ₹28,000/mo
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md tabular-nums">
                      Top Vector Hit
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Strong alignment across Python, FastAPI, SQL, REST APIs, and Docker.
                    Vector embedding captures microservices and Redis caching projects.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
                      <FileSearch className="w-4 h-4 text-indigo-600" />
                      ATS Resume Audit
                    </div>
                    <p className="text-xs text-slate-500">
                      Extracts verified skills, projects, and action-verb metrics.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Cover Letter &amp; RAG Chat
                    </div>
                    <p className="text-xs text-slate-500">
                      Generates internship-specific cover letters &amp; product Q&amp;A with memory.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Left Hero Panel (matching video walkthrough) */}
      <div className="lg:col-span-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <button
            onClick={() => setMode('landing')}
            className="inline-flex items-center gap-2.5 text-white/90 hover:text-white transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg font-display">CareerLens</span>
          </button>

          <div className="mt-12 max-w-lg space-y-5">
            <h2 className="text-3xl lg:text-4xl font-extrabold leading-tight font-display [text-wrap:balance]">
              {mode === 'signup'
                ? 'Unlock 9 Intelligent Modules for Student Success.'
                : 'Land Your Dream Internship with Autonomous AI.'}
            </h2>
            <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
              Create your student workspace to parse resumes, discover vector-matched
              internships, close skill gaps, tailor cover letters, track applications, and
              practice AI-evaluated interviews.
            </p>
          </div>

          <div className="mt-10 space-y-3 max-w-md">
            {[
              {
                title: 'Zero-Cost for Students',
                desc: 'Full semantic RAG matching, ATS auditing, and Harvard CV exports.',
              },
              {
                title: 'Grounded RAG Architecture',
                desc: 'Real vector similarity search with zero fabricated internship details.',
              },
              {
                title: 'End-to-End Application Tracker',
                desc: 'Track applications, tailored cover letters, and interview readiness.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <div className="text-sm font-semibold text-white">{item.title}</div>
                <div className="text-xs text-slate-300 mt-0.5">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 pt-8 mt-8 border-t border-white/10 max-w-sm">
          <div>
            <div className="text-2xl font-bold tabular-nums">14+</div>
            <div className="text-xs text-slate-400">Live Roles</div>
          </div>
          <div>
            <div className="text-2xl font-bold tabular-nums">100%</div>
            <div className="text-xs text-slate-400">Grounded RAG</div>
          </div>
          <div>
            <div className="text-2xl font-bold tabular-nums">9</div>
            <div className="text-xs text-slate-400">AI Modules</div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-slate-900 font-display">
                {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'signup'
                  ? 'Join the next generation of AI-ready engineering candidates.'
                  : 'Enter your credentials to access your career portal.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              Secure
            </span>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Adarsh Kumar"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700">
                  Security Criteria Checklist
                </div>
                {passwordChecks.map((check) => (
                  <div
                    key={check.label}
                    className={`flex items-center gap-2 text-xs ${
                      check.met ? 'text-emerald-700 font-medium' : 'text-slate-500'
                    }`}
                  >
                    <Check
                      className={`w-3.5 h-3.5 ${check.met ? 'text-emerald-600' : 'text-slate-300'}`}
                    />
                    <span>{check.label}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (mode === 'signup' && !allCriteriaMet)}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                ? allCriteriaMet
                  ? 'Create Free Account'
                  : 'Complete Password Criteria to Proceed'
                : 'Sign In to Portal'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Instant Demo Student Workspace (Adarsh Kumar)
            </button>

            <p className="text-center text-xs text-slate-600">
              {mode === 'signup' ? (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('signin');
                    }}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    Sign In to Portal
                  </button>
                </>
              ) : (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('signup');
                    }}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    Create Free Account
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
