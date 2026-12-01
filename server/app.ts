import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import {
  analyzeSkillGap,
  chatCareerCompanion,
  evaluateMockAnswer,
  generateCustomCoverLetter,
  generateInterviewQuestions,
  parseResumeDocument,
  tailorResumeForRole,
} from './aiAgents.ts';
import { INTERNSHIPS_DATASET } from './internshipsData.ts';
import {
  ensureInternshipVectors,
  ensureProductKbVectors,
  matchCandidateToInternships,
  queryOpportunitiesNaturalLanguage,
  queryProductKnowledgeBase,
} from './ragEngine.ts';
import {
  changeUserPassword,
  getOrCreateDemoSession,
  getUserWorkspace,
  loginUser,
  registerUser,
  updateUserWorkspace,
  verifySessionToken,
} from './store.ts';
import { RAG_TEST_CASES } from './testCases.ts';
import type {
  AuthUser,
  ChatTurn,
  ParsedResumeData,
  RagTestRunResult,
  ResumeVersion,
  StudentProfile,
  TrackedApplication,
} from '../src/types.ts';

interface AuthedRequest extends Request {
  authUser?: AuthUser;
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice('Bearer '.length).trim();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.authUser = user;
  next();
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'Unexpected server error.';
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: msg };
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API key rejected. Please verify your key in Environment Variables / Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry in a few seconds.',
    };
  }
  if (msg.includes('UNAVAILABLE') || msg.includes('503') || msg.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini AI is experiencing temporary high demand. Please try again in a few seconds.',
    };
  }
  return { status: 500, message: msg };
}

export function createApp(): Express {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, app: 'CareerLens' });
  });

  // ==================== AUTH ROUTES ====================
  app.post('/api/auth/register', (req: Request, res: Response) => {
    try {
      const { fullName, email, password } = req.body ?? {};
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (typeof email !== 'string' || !email.includes('@')) {
        res.status(400).json({ error: 'Valid email address is required.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' });
        return;
      }
      const result = registerUser(fullName, email, password);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = loginUser(email, password);
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  app.post('/api/auth/demo', (_req: Request, res: Response) => {
    const result = getOrCreateDemoSession();
    res.json(result);
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const workspace = getUserWorkspace(req.authUser!.id, req.authUser);
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ user: req.authUser, workspace });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const { newPassword } = req.body ?? {};
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        res.status(400).json({ error: 'New password must be at least 8 characters.' });
        return;
      }
      if (!/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
        res.status(400).json({
          error: 'New password must include uppercase, lowercase, and a number.',
        });
        return;
      }
      getUserWorkspace(req.authUser!.id, req.authUser);
      changeUserPassword(req.authUser!.id, newPassword);
      res.json({ ok: true, message: 'Account password updated successfully.' });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  });

  // ==================== WORKSPACE / PROFILE / TRACKER ====================
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const profile = req.body?.profile as StudentProfile | undefined;
    if (!profile || typeof profile.fullName !== 'string') {
      res.status(400).json({ error: 'Invalid profile payload.' });
      return;
    }
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        profile,
      }),
      req.authUser
    );
    res.json({ workspace: ws });
  });

  app.post('/api/resumes/parse', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { fileName, rawText, base64Data, mimeType, setAsActive } = req.body ?? {};
      if (typeof fileName !== 'string' || (!rawText && !base64Data)) {
        res.status(400).json({ error: 'Resume fileName and content are required.' });
        return;
      }

      const { rawText: cleanText, parsed } = await parseResumeDocument({
        fileName,
        rawText,
        base64Data,
        mimeType,
      });

      const newVersion: ResumeVersion = {
        id: `res-${crypto.randomUUID().slice(0, 8)}`,
        fileName,
        uploadedAt: new Date().toISOString(),
        isActive: setAsActive !== false,
        rawText: cleanText,
        parsed,
      };

      const ws = updateUserWorkspace(
        req.authUser!.id,
        (curr) => {
          const updatedList = newVersion.isActive
            ? curr.resumes.map((r) => ({ ...r, isActive: false }))
            : [...curr.resumes];
          return {
            ...curr,
            resumes: [newVersion, ...updatedList],
            profile: {
              ...curr.profile,
              fullName: parsed.candidateName || curr.profile.fullName,
              email: parsed.email || curr.profile.email,
              phone: parsed.phone || curr.profile.phone,
              location: parsed.location || curr.profile.location,
              bio: parsed.executiveSummary || curr.profile.bio,
              linkedinUrl: parsed.linkedinUrl || curr.profile.linkedinUrl,
              githubUrl: parsed.githubUrl || curr.profile.githubUrl,
              portfolioUrl: parsed.portfolioUrl || curr.profile.portfolioUrl,
            },
          };
        },
        req.authUser
      );

      res.json({ resume: newVersion, workspace: ws });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/resumes/load-sample', requireAuth, (req: AuthedRequest, res: Response) => {
    const testCaseId = req.body?.testCaseId as string | undefined;
    const sample =
      RAG_TEST_CASES.find((t) => t.id === testCaseId) ?? RAG_TEST_CASES[0];

    const newVersion: ResumeVersion = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      fileName: `${sample.candidateName.replace(/\s+/g, '_')}_Sample_Resume.pdf`,
      uploadedAt: new Date().toISOString(),
      isActive: true,
      rawText: sample.rawResumeText,
      parsed: sample.parsedProfile,
    };

    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        resumes: [
          newVersion,
          ...curr.resumes.map((r) => ({ ...r, isActive: false })),
        ],
      }),
      req.authUser
    );

    res.json({ resume: newVersion, workspace: ws });
  });

  app.put('/api/resumes/:id/activate', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        resumes: curr.resumes.map((r) => ({ ...r, isActive: r.id === id })),
      }),
      req.authUser
    );
    res.json({ workspace: ws });
  });

  app.put('/api/resumes/:id/parsed', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const parsed = req.body?.parsed as ParsedResumeData | undefined;
    if (!parsed) {
      res.status(400).json({ error: 'Parsed resume payload required.' });
      return;
    }
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        resumes: curr.resumes.map((r) => (r.id === id ? { ...r, parsed } : r)),
      }),
      req.authUser
    );
    res.json({ workspace: ws });
  });

  app.delete('/api/resumes/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => {
        const remaining = curr.resumes.filter((r) => r.id !== id);
        if (remaining.length > 0 && !remaining.some((r) => r.isActive)) {
          remaining[0].isActive = true;
        }
        return { ...curr, resumes: remaining };
      },
      req.authUser
    );
    res.json({ workspace: ws });
  });

  // ==================== APPLICATION TRACKER (MODULE 8) ====================
  app.post('/api/applications', requireAuth, (req: AuthedRequest, res: Response) => {
    const body = req.body ?? {};
    const internship = INTERNSHIPS_DATASET.find((i) => i.id === body.internshipId);
    if (!internship) {
      res.status(404).json({ error: 'Selected internship not found.' });
      return;
    }

    const appEntry: TrackedApplication = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      internshipId: internship.id,
      internshipTitle: internship.title,
      company: internship.company,
      category: internship.category,
      location: internship.location,
      workMode: internship.workMode,
      stipend: internship.stipend,
      status: body.status || 'Applied',
      appliedAt: new Date().toISOString(),
      resumeFileName: body.resumeFileName || 'Active_Resume.pdf',
      matchScore: typeof body.matchScore === 'number' ? body.matchScore : undefined,
      coverLetterUsed: body.coverLetterUsed || '',
      notes: body.notes || '',
    };

    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => {
        const existsIdx = curr.applications.findIndex(
          (a) => a.internshipId === internship.id
        );
        if (existsIdx >= 0) {
          const updated = [...curr.applications];
          updated[existsIdx] = {
            ...updated[existsIdx],
            status: appEntry.status,
            resumeFileName: appEntry.resumeFileName || updated[existsIdx].resumeFileName,
            matchScore: appEntry.matchScore ?? updated[existsIdx].matchScore,
            coverLetterUsed: appEntry.coverLetterUsed || updated[existsIdx].coverLetterUsed,
            notes: appEntry.notes || updated[existsIdx].notes,
            appliedAt: appEntry.appliedAt,
          };
          return { ...curr, applications: updated };
        }
        return { ...curr, applications: [appEntry, ...curr.applications] };
      },
      req.authUser
    );

    res.json({ application: appEntry, workspace: ws });
  });

  app.patch('/api/applications/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const { status, notes } = req.body ?? {};
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === id
            ? {
                ...a,
                status: status ?? a.status,
                notes: notes !== undefined ? notes : a.notes,
              }
            : a
        ),
      }),
      req.authUser
    );
    res.json({ workspace: ws });
  });

  app.delete('/api/applications/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        applications: curr.applications.filter((a) => a.id !== id),
      }),
      req.authUser
    );
    res.json({ workspace: ws });
  });

  // ==================== INTERNSHIPS KB & RAG MATCHING (MODULES 3 & 4) ====================
  app.get('/api/internships', (_req: Request, res: Response) => {
    res.json({ internships: INTERNSHIPS_DATASET });
  });

  app.post('/api/rag/index', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const force = Boolean(req.body?.force);
      const stats = await ensureInternshipVectors(force);
      await ensureProductKbVectors(force);
      res.json({ status: 'ready', ...stats });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/internships/query', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const query = req.body?.query;
      if (typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Query string is required.' });
        return;
      }
      const result = await queryOpportunitiesNaturalLanguage(query.trim());
      res.json(result);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/matching/run', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const resumeId = req.body?.resumeId as string | undefined;
      const targetResume =
        (resumeId ? ws.resumes.find((r) => r.id === resumeId) : undefined) ??
        ws.resumes.find((r) => r.isActive) ??
        ws.resumes[0];

      if (!targetResume) {
        res.status(400).json({ error: 'Please upload or load a resume first.' });
        return;
      }

      const matches = await matchCandidateToInternships(targetResume.parsed, 10, true);
      res.json({ resumeFileName: targetResume.fileName, matches });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/rag/test-cases', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({ testCases: RAG_TEST_CASES });
  });

  app.post('/api/rag/run-tests', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const testCaseId = req.body?.testCaseId as string | undefined;
      const selected = testCaseId
        ? RAG_TEST_CASES.filter((t) => t.id === testCaseId)
        : RAG_TEST_CASES;

      if (selected.length === 0) {
        res.status(404).json({ error: 'Test case not found.' });
        return;
      }

      await ensureInternshipVectors();
      const results: RagTestRunResult[] = [];

      for (const tc of selected) {
        const t0 = Date.now();
        const matches = await matchCandidateToInternships(tc.parsedProfile, 3, true);
        const latencyMs = Date.now() - t0;
        const topMatch = matches[0];
        results.push({
          testCaseId: tc.id,
          scenarioName: tc.scenarioName,
          candidateName: tc.candidateName,
          matchFocus: tc.matchFocus,
          topMatches: matches,
          latencyMs,
          groundedEvaluation: topMatch
            ? `Top retrieved role: ${topMatch.internship.title} at ${topMatch.internship.company} (${topMatch.overallScore}% match, ${topMatch.vectorSimilarity}% vector cosine). ${topMatch.aiRationale}`
            : 'No matches retrieved.',
        });
      }

      res.json({ results });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ==================== SKILL GAP, RESUME TAILOR & COVER LETTER (MODULES 5 & 6) ====================
  app.post('/api/skill-gap/analyze', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const targetRole = req.body?.targetRole;
      if (typeof targetRole !== 'string' || !targetRole.trim()) {
        res.status(400).json({ error: 'Target role is required.' });
        return;
      }
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      const activeResume =
        ws?.resumes.find((r) => r.isActive) ?? ws?.resumes[0];
      if (!activeResume) {
        res.status(400).json({ error: 'Please upload a resume first.' });
        return;
      }
      const report = await analyzeSkillGap(activeResume.parsed, targetRole.trim());
      res.json({ report });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/builder/tailor-resume', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { targetRole, jobDescription } = req.body ?? {};
      if (typeof targetRole !== 'string' || !targetRole.trim()) {
        res.status(400).json({ error: 'Target role is required.' });
        return;
      }
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      const activeResume = ws?.resumes.find((r) => r.isActive) ?? ws?.resumes[0];
      if (!activeResume) {
        res.status(400).json({ error: 'Please upload a resume first.' });
        return;
      }
      const result = await tailorResumeForRole(
        activeResume.parsed,
        targetRole.trim(),
        typeof jobDescription === 'string' ? jobDescription : undefined
      );
      res.json(result);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/builder/cover-letter', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { internshipId, companyName, targetRole, tone } = req.body ?? {};
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const activeResume = ws.resumes.find((r) => r.isActive) ?? ws.resumes[0];
      if (!activeResume) {
        res.status(400).json({ error: 'Please upload a resume first.' });
        return;
      }
      const internship = internshipId
        ? INTERNSHIPS_DATASET.find((i) => i.id === internshipId)
        : undefined;

      const result = await generateCustomCoverLetter({
        parsed: activeResume.parsed,
        profile: ws.profile,
        internship,
        companyName: internship?.company ?? companyName ?? 'Target Company',
        targetRole: internship?.title ?? targetRole ?? ws.profile.targetRole,
        tone: tone || 'Professional & Detailed',
      });
      res.json(result);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ==================== INTERVIEW PREP (MODULE 7) ====================
  app.post('/api/interview/questions', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const domain = req.body?.domain || 'Backend Developer';
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      const activeResume = ws?.resumes.find((r) => r.isActive) ?? ws?.resumes[0];
      if (!activeResume) {
        res.status(400).json({ error: 'Please upload a resume first.' });
        return;
      }
      const data = await generateInterviewQuestions(domain, activeResume.parsed);
      res.json(data);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/interview/evaluate', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { domain, question, answer } = req.body ?? {};
      if (typeof question !== 'string' || typeof answer !== 'string' || !answer.trim()) {
        res.status(400).json({ error: 'Question and answer are required.' });
        return;
      }
      const evaluation = await evaluateMockAnswer(
        domain || 'Backend Developer',
        question,
        answer.trim()
      );
      res.json({ evaluation });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // ==================== AI ASSISTANT & PRODUCT RAG CHATBOT (MODULE 9) ====================
  app.post('/api/assistant/chat', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { message, mode, history, attachedDoc } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }
      const ws = getUserWorkspace(req.authUser!.id, req.authUser);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const chatMode = mode === 'product-rag' ? 'product-rag' : 'career-companion';
      const turnHistory: ChatTurn[] = Array.isArray(history) ? history : ws.chatHistory;

      let assistantReply: ChatTurn;

      if (chatMode === 'product-rag') {
        const productRes = await queryProductKnowledgeBase(
          message.trim(),
          turnHistory
            .filter((h) => h.mode === 'product-rag' || !h.mode)
            .map((h) => ({ role: h.role, content: h.content }))
        );
        assistantReply = {
          id: `msg-${crypto.randomUUID().slice(0, 8)}`,
          role: 'assistant',
          content: productRes.answer,
          timestamp: new Date().toISOString(),
          mode: 'product-rag',
          sources: productRes.sources,
        };
      } else {
        const activeResume = ws.resumes.find((r) => r.isActive) ?? ws.resumes[0];
        const careerRes = await chatCareerCompanion({
          message: message.trim(),
          history: turnHistory.filter((h) => h.mode !== 'product-rag'),
          profile: ws.profile,
          parsed: activeResume?.parsed,
          applications: ws.applications,
          attachedDoc,
        });
        assistantReply = {
          id: `msg-${crypto.randomUUID().slice(0, 8)}`,
          role: 'assistant',
          content: careerRes.answer,
          timestamp: new Date().toISOString(),
          mode: 'career-companion',
          docAnalysis: careerRes.docAnalysis,
        };
      }

      const userTurn: ChatTurn = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        role: 'user',
        content: message.trim(),
        timestamp: new Date().toISOString(),
        mode: chatMode,
        attachedDocName: attachedDoc?.fileName,
      };

      const updatedWs = updateUserWorkspace(
        req.authUser!.id,
        (curr) => ({
          ...curr,
          chatHistory: [...curr.chatHistory, userTurn, assistantReply].slice(-40),
        }),
        req.authUser
      );

      res.json({ reply: assistantReply, userTurn, chatHistory: updatedWs.chatHistory });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.delete('/api/assistant/history', requireAuth, (req: AuthedRequest, res: Response) => {
    const ws = updateUserWorkspace(
      req.authUser!.id,
      (curr) => ({
        ...curr,
        chatHistory: [],
      }),
      req.authUser
    );
    res.json({ chatHistory: ws.chatHistory });
  });

  return app;
}
