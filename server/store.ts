import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AuthUser,
  ChatTurn,
  ResumeVersion,
  StudentProfile,
  TrackedApplication,
} from '../src/types.ts';
import { RAG_TEST_CASES } from './testCases.ts';

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
);
const DATA_DIR = IS_SERVERLESS
  ? path.join('/tmp', 'careerlens-data')
  : path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'app_db.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto
        .createHash('sha256')
        .update(`careerlens-session:${process.env.GEMINI_API_KEY || 'local-dev-secret'}`)
        .digest('hex');

export interface UserWorkspace {
  profile: StudentProfile;
  resumes: ResumeVersion[];
  applications: TrackedApplication[];
  chatHistory: ChatTurn[];
}

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  workspace: UserWorkspace;
}

interface AppDatabase {
  users: StoredUser[];
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialWorkspace(fullName: string, email: string): UserWorkspace {
  const sampleCase = RAG_TEST_CASES[0];
  const initialResume: ResumeVersion = {
    id: `res-${crypto.randomUUID().slice(0, 8)}`,
    fileName: `${fullName.replace(/\s+/g, '_')}_Resume.pdf`,
    uploadedAt: new Date().toISOString(),
    isActive: true,
    rawText: sampleCase.rawResumeText.replace(/ADARSH KUMAR|ARJUN KUMAR/gi, fullName.toUpperCase()),
    parsed: {
      ...sampleCase.parsedProfile,
      candidateName: fullName,
      email,
    },
  };

  return {
    profile: {
      fullName,
      email,
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      university: 'RV Institute of Technology',
      degreeMajor: 'B.Tech — Computer Science & Engineering',
      graduationYear: '2026',
      targetRole: 'Backend Developer Intern',
      bio: 'Computer Science Engineering student eager to apply software engineering, REST API, and AI/RAG skills in impactful internship roles.',
      linkedinUrl: `https://linkedin.com/in/${fullName.toLowerCase().replace(/\s+/g, '-')}`,
      githubUrl: `https://github.com/${fullName.toLowerCase().replace(/\s+/g, '')}`,
      portfolioUrl: 'https://portfolio.careerlens-student.dev',
    },
    resumes: [initialResume],
    applications: [
      {
        id: 'app-seed-1',
        internshipId: 'int-backend-technova',
        internshipTitle: 'Backend Developer Intern',
        company: 'TechNova Cloud',
        category: 'Software Engineering',
        location: 'Hyderabad, India',
        workMode: 'Hybrid',
        stipend: '₹28,000 / month',
        status: 'Applied',
        appliedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        resumeFileName: initialResume.fileName,
        matchScore: 89,
        notes: 'Submitted FastAPI + Redis portfolio project link.',
      },
    ],
    chatHistory: [],
  };
}

function readDb(): AppDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const empty: AppDatabase = { users: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), 'utf-8');
    return empty;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as AppDatabase;
  } catch {
    return { users: [] };
  }
}

function writeDb(db: AppDatabase): void {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}

export function createSessionToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      id: string;
      email: string;
      fullName: string;
      exp: number;
    };
    if (!parsed.id || Date.now() > parsed.exp) return null;
    return { id: parsed.id, email: parsed.email, fullName: parsed.fullName };
  } catch {
    return null;
  }
}

export function registerUser(
  fullName: string,
  email: string,
  password: string
): { user: AuthUser; token: string; workspace: UserWorkspace } {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = fullName.trim();
  const db = readDb();

  if (db.users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const { salt, hash } = hashPassword(password);
  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const workspace = createInitialWorkspace(cleanName, cleanEmail);

  const newUser: StoredUser = {
    id,
    fullName: cleanName,
    email: cleanEmail,
    passwordSalt: salt,
    passwordHash: hash,
    workspace,
  };

  db.users.push(newUser);
  writeDb(db);

  const authUser: AuthUser = { id, fullName: cleanName, email: cleanEmail };
  return { user: authUser, token: createSessionToken(authUser), workspace };
}

export function loginUser(
  email: string,
  password: string
): { user: AuthUser; token: string; workspace: UserWorkspace } {
  const cleanEmail = email.trim().toLowerCase();
  const db = readDb();
  const found = db.users.find((u) => u.email === cleanEmail);
  if (!found || !verifyPassword(password, found.passwordSalt, found.passwordHash)) {
    throw new Error('Invalid email address or password.');
  }
  const authUser: AuthUser = {
    id: found.id,
    fullName: found.fullName,
    email: found.email,
  };
  return {
    user: authUser,
    token: createSessionToken(authUser),
    workspace: found.workspace,
  };
}

export function getOrCreateDemoSession(): {
  user: AuthUser;
  token: string;
  workspace: UserWorkspace;
} {
  const demoEmail = 'adarsh.kumar.demo@careerlens.edu';
  const db = readDb();
  let demoUser = db.users.find((u) => u.email === demoEmail);

  if (!demoUser) {
    const id = 'usr-demo-adarsh';
    const randomPw = crypto.randomBytes(24).toString('hex');
    const { salt, hash } = hashPassword(randomPw);
    demoUser = {
      id,
      fullName: 'Adarsh Kumar',
      email: demoEmail,
      passwordSalt: salt,
      passwordHash: hash,
      workspace: createInitialWorkspace('Adarsh Kumar', demoEmail),
    };
    db.users.push(demoUser);
    writeDb(db);
  }

  const authUser: AuthUser = {
    id: demoUser.id,
    fullName: demoUser.fullName,
    email: demoUser.email,
  };

  return {
    user: authUser,
    token: createSessionToken(authUser),
    workspace: demoUser.workspace,
  };
}

export function ensureUserWorkspaceFromAuth(user: AuthUser): UserWorkspace {
  const db = readDb();
  const existing = db.users.find((u) => u.id === user.id);
  if (existing) return existing.workspace;

  const workspace = createInitialWorkspace(user.fullName || 'Student', user.email);
  const randomPw = crypto.randomBytes(24).toString('hex');
  const { salt, hash } = hashPassword(randomPw);
  db.users.push({
    id: user.id,
    fullName: user.fullName || 'Student',
    email: user.email,
    passwordSalt: salt,
    passwordHash: hash,
    workspace,
  });
  writeDb(db);
  return workspace;
}

export function getUserWorkspace(userId: string, fallbackUser?: AuthUser): UserWorkspace | null {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (found) return found.workspace;
  if (fallbackUser) {
    return ensureUserWorkspaceFromAuth(fallbackUser);
  }
  return null;
}

export function updateUserWorkspace(
  userId: string,
  updater: (ws: UserWorkspace) => UserWorkspace,
  fallbackUser?: AuthUser
): UserWorkspace {
  const db = readDb();
  let idx = db.users.findIndex((u) => u.id === userId);
  if (idx === -1 && fallbackUser) {
    ensureUserWorkspaceFromAuth(fallbackUser);
    const refreshed = readDb();
    idx = refreshed.users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      const updated = updater(refreshed.users[idx].workspace);
      refreshed.users[idx].workspace = updated;
      writeDb(refreshed);
      return updated;
    }
  }
  if (idx === -1) {
    throw new Error('User workspace not found.');
  }
  const updated = updater(db.users[idx].workspace);
  db.users[idx].workspace = updated;
  writeDb(db);
  return updated;
}

export function changeUserPassword(userId: string, newPassword: string): void {
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new Error('Account not found.');
  }
  const { salt, hash } = hashPassword(newPassword);
  db.users[idx].passwordSalt = salt;
  db.users[idx].passwordHash = hash;
  writeDb(db);
}
