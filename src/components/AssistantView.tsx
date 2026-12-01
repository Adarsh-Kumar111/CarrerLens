import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  FileText,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { ChatTurn } from '../types';
import { fileToResumePayload } from './ProfileResumesView';

interface AssistantViewProps {
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onNotify: (msg: string) => void;
  compact?: boolean;
}

const PRODUCT_RAG_PROMPTS = [
  'What is this product and how does it work?',
  'How can I upload my resume?',
  'How does the internship matching process work?',
  'How can I generate a cover letter?',
  'What is the interview preparation feature?',
  'Can you explain the process step by step?',
];

const CAREER_PROMPTS = [
  'What are my strongest skills for Generative AI internships?',
  'Which tracked application should I prioritize preparing for?',
  'Draft a 30-second elevator pitch from my active resume.',
];

export const AssistantView: React.FC<AssistantViewProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNotify,
  compact = false,
}) => {
  const [mode, setMode] = useState<'product-rag' | 'career-companion'>('product-rag');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [attachedDoc, setAttachedDoc] = useState<{
    fileName: string;
    text?: string;
    base64Data?: string;
    mimeType?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const visibleMessages = workspace.chatHistory.filter((m) =>
    mode === 'product-rag' ? m.mode === 'product-rag' : m.mode !== 'product-rag'
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, sending, mode]);

  const handleAttachFile = async (file: File) => {
    try {
      const payload = await fileToResumePayload(file);
      setAttachedDoc({
        fileName: payload.fileName,
        text: payload.rawText,
        base64Data: payload.base64Data,
        mimeType: payload.mimeType,
      });
      setMode('career-companion');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read attachment.');
    }
  };

  const handleSend = async (overrideMsg?: string) => {
    const text = (overrideMsg ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    if (!overrideMsg) setInput('');

    try {
      const res = await api.sendChatMessage({
        message: text,
        mode,
        history: visibleMessages,
        attachedDoc: attachedDoc ?? undefined,
      });
      onWorkspaceUpdate({
        ...workspace,
        chatHistory: res.chatHistory,
      });
      setAttachedDoc(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    const res = await api.clearChatHistory();
    onWorkspaceUpdate({ ...workspace, chatHistory: res.chatHistory });
    onNotify('Conversation memory cleared.');
  };

  const handleVoice = () => {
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
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const prompts = mode === 'product-rag' ? PRODUCT_RAG_PROMPTS : CAREER_PROMPTS;

  return (
    <div className={`flex flex-col ${compact ? 'h-full' : 'space-y-5'}`}>
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 font-display">
              9. Product RAG Assistant &amp; AI Career Companion
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Switch between our Knowledge-Base RAG Product Assistant (with conversational memory)
              and your personalized Career Companion with document analysis.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Memory
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('product-rag')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              mode === 'product-rag' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Product Assistant (RAG + Memory)
          </button>
          <button
            type="button"
            onClick={() => setMode('career-companion')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              mode === 'career-companion' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Career Companion
          </button>
        </div>
        {compact && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear memory"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Chat Container */}
      <div
        className={`rounded-xl bg-white border border-slate-200 flex flex-col overflow-hidden ${
          compact ? 'flex-1 min-h-0' : 'h-[560px]'
        }`}
      >
        {/* Scrollable Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {visibleMessages.length === 0 && (
            <div className="py-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Bot className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {mode === 'product-rag'
                    ? 'CareerLens Product Assistant (RAG + Memory)'
                    : 'Personalized AI Career Companion'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {mode === 'product-rag'
                    ? 'Retrieves grounded answers directly from the CareerLens Knowledge Base and remembers follow-up questions across turns.'
                    : 'Answers tailored to your active resume, target role, and tracked applications. Attach PDF/TXT documents for instant analysis.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 pt-2 max-w-xl mx-auto">
                {prompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-colors text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {visibleMessages.map((msg: ChatTurn) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-indigo-700 border border-slate-200'
                }`}
              >
                {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[82%] space-y-2 ${
                  msg.role === 'user' ? 'items-end flex flex-col' : ''
                }`}
              >
                {msg.attachedDocName && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-[11px] font-semibold text-indigo-800">
                    <FileText className="w-3 h-3" />
                    Attached: {msg.attachedDocName}
                  </div>
                )}

                <div
                  className={`rounded-xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((src, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800 tabular-nums"
                      >
                        KB: {src.title} ({src.similarity}%)
                      </span>
                    ))}
                  </div>
                )}

                {msg.docAnalysis && (
                  <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 p-3 text-[11px] space-y-1.5 text-slate-700">
                    <div className="font-bold text-indigo-900">
                      Document Analysis · Target: {msg.docAnalysis.targetRole}
                    </div>
                    <div>
                      <strong>Themes:</strong> {msg.docAnalysis.keyThemes.join(' · ')}
                    </div>
                    <div>
                      <strong>Tone &amp; Style:</strong> {msg.docAnalysis.toneAndStyle}
                    </div>
                    <div>
                      <strong>Standout Line:</strong> &ldquo;{msg.docAnalysis.standoutLine}&rdquo;
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              {mode === 'product-rag'
                ? 'Retrieving Knowledge Base chunks & generating grounded reply...'
                : 'Thinking with your resume & career context...'}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Bar */}
        <div className="border-t border-slate-200 p-3 bg-slate-50 space-y-2">
          {attachedDoc && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
              <span className="inline-flex items-center gap-1.5 font-medium truncate">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                {attachedDoc.fileName}
              </span>
              <button
                type="button"
                onClick={() => setAttachedDoc(null)}
                className="text-indigo-700 hover:text-indigo-950"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            {mode === 'career-companion' && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAttachFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="Attach cover letter or resume for analysis"
                  className="p-2 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleVoice}
              title="Voice input"
              className={`p-2 rounded-lg border shrink-0 ${
                listening
                  ? 'bg-red-100 border-red-300 text-red-700'
                  : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'product-rag'
                  ? 'Ask about CareerLens features, workflow, or follow-ups...'
                  : 'Ask your AI Career Companion...'
              }
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
