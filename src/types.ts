export type ModuleId =
  | 'dashboard'
  | 'profile'
  | 'parser'
  | 'opportunities'
  | 'matching'
  | 'skill-gap'
  | 'builder'
  | 'interview'
  | 'tracker'
  | 'assistant';

export interface StudentProfile {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  university: string;
  degreeMajor: string;
  graduationYear: string;
  targetRole: string;
  bio: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  duration: string;
  location?: string;
  highlights: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  duration: string;
  grade: string;
}

export interface ProjectItem {
  title: string;
  techStack: string[];
  description: string;
  impact?: string;
}

export interface ParsedResumeData {
  candidateName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  atsScore: number;
  atsSummary: {
    strengths: string[];
    improvements: string[];
    actionVerbCount: number;
    quantifiedMetricsCount: number;
    keywordDensityScore: number;
  };
  executiveSummary: string;
  skills: {
    technical: string[];
    toolsAndFrameworks: string[];
    softSkills: string[];
  };
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: string[];
  recommendedRoles: string[];
}

export interface ResumeVersion {
  id: string;
  fileName: string;
  uploadedAt: string;
  isActive: boolean;
  rawText: string;
  parsed: ParsedResumeData;
}

export interface Internship {
  id: string;
  title: string;
  company: string;
  category: string;
  description: string;
  rolesAndResponsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  educationRequirements: string;
  experienceRequirements: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-site';
  duration: string;
  stipend: string;
  otherRequirements: string;
}

export interface InternshipMatchResult {
  internship: Internship;
  vectorSimilarity: number;
  skillsCompatibility: number;
  domainFit: number;
  overallScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  aiRationale: string;
}

export interface RagTestCase {
  id: string;
  scenarioName: string;
  matchFocus: string;
  targetDomain: string;
  candidateName: string;
  resumeSummary: string;
  rawResumeText: string;
  expectedTopCategories: string[];
  parsedProfile: ParsedResumeData;
}

export interface RagTestRunResult {
  testCaseId: string;
  scenarioName: string;
  candidateName: string;
  matchFocus: string;
  topMatches: InternshipMatchResult[];
  latencyMs: number;
  groundedEvaluation: string;
}

export interface SkillGapReport {
  targetRole: string;
  readinessScore: number;
  acquiredCount: number;
  criticalGapsCount: number;
  secondaryCount: number;
  phasesCount: number;
  executiveSummary: string;
  topUpskillingPriority: string;
  atsScreeningStatus: string;
  missingKeywords: string[];
  acquiredSkills: string[];
  criticalGaps: string[];
  secondarySkills: string[];
  recruiterTip: string;
  roadmapPhases: {
    id: string;
    phaseTitle: string;
    duration: string;
    tasks: { id: string; text: string; completed?: boolean }[];
  }[];
  curatedCourses: {
    title: string;
    provider: string;
    level: string;
    focusSkill: string;
    url: string;
  }[];
  capstoneProjects: {
    title: string;
    difficulty: string;
    skillsCovered: string[];
    description: string;
  }[];
}

export interface InterviewQuestion {
  id: string;
  category: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  question: string;
  modelAnswer: string;
}

export interface MockAnswerEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
  suggestedSolution: string;
  keyPointsToRemember: string[];
}

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interviewing' | 'Offer' | 'Rejected';

export interface TrackedApplication {
  id: string;
  internshipId: string;
  internshipTitle: string;
  company: string;
  category: string;
  location: string;
  workMode: string;
  stipend: string;
  status: ApplicationStatus;
  appliedAt: string;
  resumeFileName: string;
  matchScore?: number;
  coverLetterUsed?: string;
  notes: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'product-rag' | 'career-companion';
  sources?: { title: string; section: string; similarity: number }[];
  attachedDocName?: string;
  docAnalysis?: {
    targetRole: string;
    keyThemes: string[];
    toneAndStyle: string;
    standoutLine: string;
  };
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
}
