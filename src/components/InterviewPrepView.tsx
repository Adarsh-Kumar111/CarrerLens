import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Lightbulb,
  Mic,
  MicOff,
  Send,
  Sparkles,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { InterviewQuestion, MockAnswerEvaluation } from '../types';
import { CircularScore } from './CircularScore';

interface InterviewPrepViewProps {
  workspace: WorkspaceState;
  preselectedDomain: string | null;
  onNotify: (msg: string) => void;
}

const DOMAIN_PRESETS = [
  'Backend Developer',
  'Generative AI & LLM Engineer',
  'Full Stack Developer',
  'Data Science & ML',
  'Cloud & DevOps',
  'Frontend Developer',
];

type PrepTab = 'technical' | 'behavioral' | 'mock' | 'checklist';

export const InterviewPrepView: React.FC<InterviewPrepViewProps> = ({
  workspace,
  preselectedDomain,
  onNotify,
}) => {
  const [domain, setDomain] = useState(
    preselectedDomain || workspace.profile.targetRole || DOMAIN_PRESETS[0]
  );
  const [activeTab, setActiveTab] = useState<PrepTab>('technical');
  const [loading, setLoading] = useState(false);
  const [technical, setTechnical] = useState<InterviewQuestion[]>([]);
  const [behavioral, setBehavioral] = useState<InterviewQuestion[]>([]);
  const [strategyChecklist, setStrategyChecklist] = useState<string[]>([]);
  const [expandedModels, setExpandedModels] = useState<Record<string, boolean>>({});
  const [checkedTips, setCheckedTips] = useState<Record<number, boolean>>({});

  // Mock evaluator state
  const [mockQuestion, setMockQuestion] = useState('');
  const [mockAnswer, setMockAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<MockAnswerEvaluation | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeResume = workspace.resumes.find((r) => r.isActive) ?? workspace.resumes[0];

  const loadQuestions = async (targetDomain: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.generateInterviewQuestions(targetDomain);
      setTechnical(res.technical);
      setBehavioral(res.behavioral);
      setStrategyChecklist(res.strategyChecklist);
      setExpandedModels({});
      if (res.technical[0]) {
        setMockQuestion(res.technical[0].question);
      }
      onNotify(`Generated tailored interview prep pack for ${targetDomain}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate interview questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (preselectedDomain) {
      setDomain(preselectedDomain);
      loadQuestions(preselectedDomain);
    }
  }, [preselectedDomain]);

  const handleEvaluateMock = async () => {
    if (!mockQuestion.trim() || !mockAnswer.trim()) {
      setError('Select a question and enter your answer before submitting.');
      return;
    }
    setEvaluating(true);
    setError(null);
    try {
      const { evaluation: evalRes } = await api.evaluateMockAnswer(
        domain,
        mockQuestion,
        mockAnswer
      );
      setEvaluation(evalRes);
      onNotify(`Mock interview answer evaluated (${evalRes.score}%).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mock evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleUseSampleAnswer = () => {
    const all = [...technical, ...behavioral];
    const match = all.find((q) => q.question === mockQuestion);
    if (match?.modelAnswer) {
      setMockAnswer(match.modelAnswer);
    } else {
      setMockAnswer(
        'In my recent project, I designed a modular RAG pipeline using vector embeddings and structured metadata filtering. To keep latency low, I cached document vectors on disk and added fallback lexical scoring, cutting query time below 300ms while preserving high retrieval precision.'
      );
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      onNotify('Voice dictation is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };

    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setMockAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const allQuestions = [...technical, ...behavioral];

  const renderQuestionList = (items: InterviewQuestion[]) => (
    <div className="space-y-4">
      {items.map((q, idx) => {
        const isOpen = !!expandedModels[q.id];
        return (
          <div key={q.id} className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-indigo-600 tabular-nums">Q{idx + 1}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                  {q.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    q.difficulty === 'HARD'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : q.difficulty === 'MEDIUM'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {q.difficulty}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMockQuestion(q.question);
                  setActiveTab('mock');
                }}
                className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 whitespace-nowrap shrink-0"
              >
                Practice in Mock Evaluator
              </button>
            </div>

            <p className="text-sm font-semibold text-slate-900 leading-relaxed">{q.question}</p>

            <div>
              <button
                type="button"
                onClick={() => setExpandedModels((p) => ({ ...p, [q.id]: !p[q.id] }))}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
              >
                {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                {isOpen ? 'Hide Model Answer' : 'View Model Answer'}
              </button>
              {isOpen && (
                <div className="mt-2.5 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                  {q.modelAnswer}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            7. Interview Preparation &amp; Mock Evaluator Agent
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate domain &amp; resume-specific technical/STAR questions and practice answers
            with instant AI rubric scoring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadQuestions(domain)}
          disabled={loading || !activeResume}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Sparkles className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Generating Pack...' : 'Generate Question Pack'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Domain Selector */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="text-xs font-bold text-slate-800">Select Interview Domain</div>
        <div className="flex flex-wrap gap-2">
          {DOMAIN_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setDomain(preset);
                loadQuestions(preset);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                domain === preset
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {preset}
            </button>
          ))}
          <input
            type="text"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="Custom role domain..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 min-w-[200px]"
          />
        </div>
      </div>

      {/* 4 Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {(
          [
            ['technical', `Technical Questions (${technical.length})`],
            ['behavioral', `Behavioral STAR (${behavioral.length})`],
            ['mock', 'AI Mock Answer Evaluator'],
            ['checklist', `Strategy & Checklist (${strategyChecklist.length})`],
          ] as [PrepTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-700">
            Crafting personalized interview questions for {domain}...
          </p>
        </div>
      )}

      {!loading && technical.length === 0 && activeTab !== 'mock' && (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <Lightbulb className="w-9 h-9 text-indigo-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Generate Your Personalized Interview Pack</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Questions are tailored using both your active resume projects/skills and the{' '}
            <strong>{domain}</strong> interview bar.
          </p>
          <button
            type="button"
            onClick={() => loadQuestions(domain)}
            disabled={!activeResume}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            Generate Questions for {domain}
          </button>
        </div>
      )}

      {!loading && activeTab === 'technical' && technical.length > 0 && renderQuestionList(technical)}

      {!loading && activeTab === 'behavioral' && behavioral.length > 0 && renderQuestionList(behavioral)}

      {activeTab === 'mock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Mock Interview Answer Studio</h2>

            {allQuestions.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pick from Generated Questions
                </label>
                <select
                  value={mockQuestion}
                  onChange={(e) => setMockQuestion(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  {allQuestions.map((q) => (
                    <option key={q.id} value={q.question}>
                      [{q.category}] {q.question.slice(0, 95)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Interview Question
              </label>
              <textarea
                rows={3}
                value={mockQuestion}
                onChange={(e) => setMockQuestion(e.target.value)}
                placeholder="Enter or select an interview question..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Your Answer</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseSampleAnswer}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Fill Sample Answer
                  </button>
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                      listening
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {listening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {listening ? 'Listening...' : 'Voice Mic'}
                  </button>
                </div>
              </div>
              <textarea
                rows={6}
                value={mockAnswer}
                onChange={(e) => setMockAnswer(e.target.value)}
                placeholder="Type or dictate your structured answer (STAR or technical explanation)..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <button
              type="button"
              onClick={handleEvaluateMock}
              disabled={evaluating}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              {evaluating ? 'Evaluating Answer...' : 'Submit & Get AI Feedback'}
            </button>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            {!evaluation ? (
              <div className="py-16 text-center space-y-2">
                <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Submit your answer to receive an AI score, strengths, improvement areas, and a
                  calibrated model solution.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
                  <CircularScore score={evaluation.score} label="SCORE" size={76} />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">AI Rubric Evaluation</h3>
                    <p className="text-xs text-slate-500">
                      Assessed on technical depth, clarity, and structure for {domain}.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-emerald-700 mb-1">Strengths</div>
                  <ul className="space-y-1">
                    {evaluation.strengths.map((s, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="text-xs font-bold text-amber-700 mb-1">Areas to Improve</div>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {evaluation.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="text-xs font-bold text-indigo-700 mb-1">
                    Suggested Model Solution
                  </div>
                  <p className="text-xs text-slate-700 bg-indigo-50/50 border border-indigo-100 rounded-lg p-3 leading-relaxed">
                    {evaluation.suggestedSolution}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-800 mb-1">
                    Key Points to Remember
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {evaluation.keyPointsToRemember.map((kp, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {kp}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && activeTab === 'checklist' && strategyChecklist.length > 0 && (
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Pre-Interview Strategy Checklist — {domain}
          </h2>
          <div className="space-y-2">
            {strategyChecklist.map((tip, idx) => (
              <label
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={!!checkedTips[idx]}
                  onChange={() => setCheckedTips((p) => ({ ...p, [idx]: !p[idx] }))}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span
                  className={`text-xs leading-relaxed ${
                    checkedTips[idx] ? 'line-through text-slate-400' : 'text-slate-700'
                  }`}
                >
                  {tip}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
