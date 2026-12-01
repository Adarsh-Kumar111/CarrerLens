import type {
  AuthUser,
  ChatTurn,
  Internship,
  InternshipMatchResult,
  InterviewQuestion,
  MockAnswerEvaluation,
  ParsedResumeData,
  RagTestCase,
  RagTestRunResult,
  ResumeVersion,
  SkillGapReport,
  StudentProfile,
  TrackedApplication,
} from '../types';

export interface WorkspaceState {
  profile: StudentProfile;
  resumes: ResumeVersion[];
  applications: TrackedApplication[];
  chatHistory: ChatTurn[];
}

// Keep session token strictly in JS memory
let sessionToken: string | null = null;

export function setAuthToken(token: string | null): void {
  sessionToken = token;
}

export function getAuthToken(): string | null {
  return sessionToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  let res: Response | null = null;
  let lastNetworkErr: unknown = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      res = await fetch(url, { ...options, headers, credentials: 'same-origin' });
      lastNetworkErr = null;
      break;
    } catch (err) {
      lastNetworkErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
  }

  if (!res) {
    const msg = lastNetworkErr instanceof Error ? lastNetworkErr.message : '';
    throw new Error(
      msg && msg !== 'Failed to fetch'
        ? msg
        : 'Server is waking up or temporarily unreachable. Please try again in a moment.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  register: (fullName: string, email: string, password: string) =>
    request<{ user: AuthUser; token: string; workspace: WorkspaceState }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ user: AuthUser; token: string; workspace: WorkspaceState }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  demoLogin: () =>
    request<{ user: AuthUser; token: string; workspace: WorkspaceState }>('/api/auth/demo', {
      method: 'POST',
    }),

  changePassword: (newPassword: string) =>
    request<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  saveProfile: (profile: StudentProfile) =>
    request<{ workspace: WorkspaceState }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ profile }),
    }),

  parseResume: (payload: {
    fileName: string;
    rawText?: string;
    base64Data?: string;
    mimeType?: string;
    setAsActive?: boolean;
  }) =>
    request<{ resume: ResumeVersion; workspace: WorkspaceState }>('/api/resumes/parse', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loadSampleResume: (testCaseId?: string) =>
    request<{ resume: ResumeVersion; workspace: WorkspaceState }>('/api/resumes/load-sample', {
      method: 'POST',
      body: JSON.stringify({ testCaseId }),
    }),

  activateResume: (id: string) =>
    request<{ workspace: WorkspaceState }>(`/api/resumes/${id}/activate`, {
      method: 'PUT',
    }),

  updateParsedResume: (id: string, parsed: ParsedResumeData) =>
    request<{ workspace: WorkspaceState }>(`/api/resumes/${id}/parsed`, {
      method: 'PUT',
      body: JSON.stringify({ parsed }),
    }),

  deleteResume: (id: string) =>
    request<{ workspace: WorkspaceState }>(`/api/resumes/${id}`, {
      method: 'DELETE',
    }),

  getInternships: () => request<{ internships: Internship[] }>('/api/internships'),

  indexVectors: (force = false) =>
    request<{ status: string; count: number; dimensions: number }>('/api/rag/index', {
      method: 'POST',
      body: JSON.stringify({ force }),
    }),

  queryInternships: (query: string) =>
    request<{ answer: string; matchedInternships: Internship[] }>('/api/internships/query', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  runMatching: (resumeId?: string) =>
    request<{ resumeFileName: string; matches: InternshipMatchResult[] }>('/api/matching/run', {
      method: 'POST',
      body: JSON.stringify({ resumeId }),
    }),

  getTestCases: () => request<{ testCases: RagTestCase[] }>('/api/rag/test-cases'),

  runRagTests: (testCaseId?: string) =>
    request<{ results: RagTestRunResult[] }>('/api/rag/run-tests', {
      method: 'POST',
      body: JSON.stringify({ testCaseId }),
    }),

  analyzeSkillGap: (targetRole: string) =>
    request<{ report: SkillGapReport }>('/api/skill-gap/analyze', {
      method: 'POST',
      body: JSON.stringify({ targetRole }),
    }),

  tailorResume: (targetRole: string, jobDescription?: string) =>
    request<{ tailoredSummary: string; atsKeywords: string[]; optimizedBullets: string[] }>(
      '/api/builder/tailor-resume',
      {
        method: 'POST',
        body: JSON.stringify({ targetRole, jobDescription }),
      }
    ),

  generateCoverLetter: (payload: {
    internshipId?: string;
    companyName?: string;
    targetRole?: string;
    tone: string;
  }) =>
    request<{ coverLetter: string }>('/api/builder/cover-letter', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateInterviewQuestions: (domain: string) =>
    request<{
      technical: InterviewQuestion[];
      behavioral: InterviewQuestion[];
      strategyChecklist: string[];
    }>('/api/interview/questions', {
      method: 'POST',
      body: JSON.stringify({ domain }),
    }),

  evaluateMockAnswer: (domain: string, question: string, answer: string) =>
    request<{ evaluation: MockAnswerEvaluation }>('/api/interview/evaluate', {
      method: 'POST',
      body: JSON.stringify({ domain, question, answer }),
    }),

  applyToInternship: (payload: {
    internshipId: string;
    status?: string;
    resumeFileName: string;
    matchScore?: number;
    notes?: string;
    coverLetterUsed?: string;
  }) =>
    request<{ application: TrackedApplication; workspace: WorkspaceState }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateApplication: (id: string, payload: { status?: string; notes?: string }) =>
    request<{ workspace: WorkspaceState }>(`/api/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteApplication: (id: string) =>
    request<{ workspace: WorkspaceState }>(`/api/applications/${id}`, {
      method: 'DELETE',
    }),

  sendChatMessage: (payload: {
    message: string;
    mode: 'product-rag' | 'career-companion';
    history: ChatTurn[];
    attachedDoc?: { fileName: string; text?: string; base64Data?: string; mimeType?: string };
  }) =>
    request<{ reply: ChatTurn; userTurn: ChatTurn; chatHistory: ChatTurn[] }>(
      '/api/assistant/chat',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  clearChatHistory: () =>
    request<{ chatHistory: ChatTurn[] }>('/api/assistant/history', {
      method: 'DELETE',
    }),
};
