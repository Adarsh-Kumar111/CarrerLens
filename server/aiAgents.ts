import mammoth from 'mammoth';
import { Type } from '@google/genai';
import { generateTextWithFallback } from './gemini.ts';
import type {
  ChatTurn,
  Internship,
  InterviewQuestion,
  MockAnswerEvaluation,
  ParsedResumeData,
  SkillGapReport,
  StudentProfile,
  TrackedApplication,
} from '../src/types.ts';

function isDocxFile(fileName: string, mimeType?: string): boolean {
  return (
    fileName.toLowerCase().endsWith('.docx') ||
    Boolean(mimeType && mimeType.includes('wordprocessingml'))
  );
}

async function extractDocxText(base64Data: string): Promise<string> {
  const buffer = Buffer.from(base64Data, 'base64');
  const result = await mammoth.extractRawText({ buffer });
  return (result.value || '').trim();
}

export async function parseResumeDocument(input: {
  fileName: string;
  rawText?: string;
  base64Data?: string;
  mimeType?: string;
}): Promise<{ rawText: string; parsed: ParsedResumeData }> {

  const instructionPrompt = `You are an expert ATS Resume Parser & Career Data Extractor.
Extract all structured details from the candidate's resume accurately.
Do NOT invent skills, companies, degrees, or projects that are not present in the resume.
Also compute an objective ATS compatibility score (0-100) based on structure, quantified impact, action verbs, and keyword clarity, and provide realistic ATS strengths and improvements.
Also include the full clean extracted text in "cleanRawText".`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: instructionPrompt }];

  let resolvedRawText = input.rawText;
  if (!resolvedRawText && input.base64Data && isDocxFile(input.fileName, input.mimeType)) {
    resolvedRawText = await extractDocxText(input.base64Data);
    if (!resolvedRawText) {
      throw new Error('Could not extract readable text from this DOCX file.');
    }
  }

  if (resolvedRawText) {
    parts.push({
      text: `RESUME FILE (${input.fileName}):\n\n${resolvedRawText}`,
    });
  } else if (input.base64Data && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.base64Data,
      },
    });
  } else {
    throw new Error('No resume text or document binary provided.');
  }

  const resp = await generateTextWithFallback({
    contents: { parts },
    config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cleanRawText: { type: Type.STRING },
            candidateName: { type: Type.STRING },
            email: { type: Type.STRING },
            phone: { type: Type.STRING },
            location: { type: Type.STRING },
            linkedinUrl: { type: Type.STRING },
            githubUrl: { type: Type.STRING },
            portfolioUrl: { type: Type.STRING },
            atsScore: { type: Type.INTEGER },
            atsSummary: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                actionVerbCount: { type: Type.INTEGER },
                quantifiedMetricsCount: { type: Type.INTEGER },
                keywordDensityScore: { type: Type.INTEGER },
              },
              required: ['strengths', 'improvements', 'actionVerbCount', 'quantifiedMetricsCount', 'keywordDensityScore'],
            },
            executiveSummary: { type: Type.STRING },
            skills: {
              type: Type.OBJECT,
              properties: {
                technical: { type: Type.ARRAY, items: { type: Type.STRING } },
                toolsAndFrameworks: { type: Type.ARRAY, items: { type: Type.STRING } },
                softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['technical', 'toolsAndFrameworks', 'softSkills'],
            },
            experience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  role: { type: Type.STRING },
                  organization: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  location: { type: Type.STRING },
                  highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['role', 'organization', 'duration', 'highlights'],
              },
            },
            education: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  degree: { type: Type.STRING },
                  institution: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  grade: { type: Type.STRING },
                },
                required: ['degree', 'institution', 'duration', 'grade'],
              },
            },
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                  description: { type: Type.STRING },
                  impact: { type: Type.STRING },
                },
                required: ['title', 'techStack', 'description'],
              },
            },
            certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'cleanRawText',
            'candidateName',
            'atsScore',
            'atsSummary',
            'executiveSummary',
            'skills',
            'experience',
            'education',
            'projects',
            'recommendedRoles',
          ],
        },
      },
    });

  const data = JSON.parse((resp.text ?? '{}').trim()) as ParsedResumeData & {
    cleanRawText?: string;
  };
  const extractedText = data.cleanRawText || input.rawText || '';
  const { cleanRawText: _, ...parsed } = data;
  return {
    rawText: extractedText,
    parsed: {
      ...parsed,
      email: parsed.email || '',
      phone: parsed.phone || '',
      location: parsed.location || '',
      certifications: parsed.certifications ?? [],
    },
  };
}

export async function analyzeSkillGap(
  parsed: ParsedResumeData,
  targetRole: string
): Promise<SkillGapReport> {
  const prompt = `Benchmark this candidate's verified resume profile against industry hiring standards for the target role: "${targetRole}".

CANDIDATE PROFILE:
${JSON.stringify({
  summary: parsed.executiveSummary,
  skills: parsed.skills,
  experience: parsed.experience,
  education: parsed.education,
  projects: parsed.projects,
})}

Provide a thorough, actionable 3-way competency diagnostic (acquiredSkills, criticalGaps, secondarySkills), ATS missing keyword alerts, a 3-phase step-by-step learning roadmap with concrete tasks, 3 curated course recommendations, and 2 portfolio capstone project ideas that close the gaps.`;

  const resp = await generateTextWithFallback({
    contents: prompt,
    config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetRole: { type: Type.STRING },
            readinessScore: { type: Type.INTEGER },
            executiveSummary: { type: Type.STRING },
            topUpskillingPriority: { type: Type.STRING },
            atsScreeningStatus: { type: Type.STRING },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            acquiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            criticalGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            secondarySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            recruiterTip: { type: Type.STRING },
            roadmapPhases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  phaseTitle: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        text: { type: Type.STRING },
                      },
                      required: ['id', 'text'],
                    },
                  },
                },
                required: ['id', 'phaseTitle', 'duration', 'tasks'],
              },
            },
            curatedCourses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  provider: { type: Type.STRING },
                  level: { type: Type.STRING },
                  focusSkill: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ['title', 'provider', 'level', 'focusSkill', 'url'],
              },
            },
            capstoneProjects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                  description: { type: Type.STRING },
                },
                required: ['title', 'difficulty', 'skillsCovered', 'description'],
              },
            },
          },
          required: [
            'targetRole',
            'readinessScore',
            'executiveSummary',
            'topUpskillingPriority',
            'atsScreeningStatus',
            'missingKeywords',
            'acquiredSkills',
            'criticalGaps',
            'secondarySkills',
            'recruiterTip',
            'roadmapPhases',
            'curatedCourses',
            'capstoneProjects',
          ],
        },
      },
    });

  const raw = JSON.parse((resp.text ?? '{}').trim()) as Omit<
    SkillGapReport,
    'acquiredCount' | 'criticalGapsCount' | 'secondaryCount' | 'phasesCount'
  >;

  return {
    ...raw,
    targetRole,
    acquiredCount: raw.acquiredSkills.length,
    criticalGapsCount: raw.criticalGaps.length,
    secondaryCount: raw.secondarySkills.length,
    phasesCount: raw.roadmapPhases.length,
  };
}

export async function tailorResumeForRole(
  parsed: ParsedResumeData,
  targetRole: string,
  jobDescription?: string
): Promise<{
  tailoredSummary: string;
  atsKeywords: string[];
  optimizedBullets: string[];
}> {
  const resp = await generateTextWithFallback({
    contents: `Candidate Profile:\n${JSON.stringify(parsed)}\n\nTarget Role: ${targetRole}\nJob Description / Keywords: ${jobDescription || 'Standard industry internship description'}\n\nGenerate a tailored professional summary, 8–10 ATS recommended keywords & competencies, and 4–5 quantified impact bullet points grounded strictly in the candidate's actual projects and experience.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          tailoredSummary: { type: Type.STRING },
          atsKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          optimizedBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['tailoredSummary', 'atsKeywords', 'optimizedBullets'],
      },
    },
  });

  return JSON.parse((resp.text ?? '{}').trim());
}

export async function generateCustomCoverLetter(input: {
  parsed: ParsedResumeData;
  profile: StudentProfile;
  internship?: Internship;
  companyName: string;
  targetRole: string;
  tone: string;
}): Promise<{ coverLetter: string }> {

  const internshipContext = input.internship
    ? `SELECTED INTERNSHIP DETAILS:
- Title: ${input.internship.title}
- Company: ${input.internship.company}
- Category: ${input.internship.category}
- Location / Work Mode: ${input.internship.location} (${input.internship.workMode})
- Duration: ${input.internship.duration}
- Description: ${input.internship.description}
- Required Skills: ${input.internship.requiredSkills.join(', ')}
- Preferred Skills: ${input.internship.preferredSkills.join(', ')}
- Roles & Responsibilities: ${input.internship.rolesAndResponsibilities.join('; ')}
- Education & Experience Requirements: ${input.internship.educationRequirements} | ${input.internship.experienceRequirements}`
    : `TARGET ROLE: ${input.targetRole} at ${input.companyName}`;

  const prompt = `Write a personalized, internship-specific cover letter (320–420 words) in tone: "${input.tone}".
It MUST explicitly connect the candidate's real skills, projects, education, and experience from their resume to the exact requirements, responsibilities, and mission of the selected internship. Never produce a generic template. Do not invent fake achievements.

CANDIDATE PROFILE & RESUME:
Name: ${input.profile.fullName || input.parsed.candidateName}
Email: ${input.profile.email || input.parsed.email} | Phone: ${input.profile.phone || input.parsed.phone} | Location: ${input.profile.location || input.parsed.location}
Education: ${input.parsed.education.map((e) => `${e.degree} at ${e.institution} (${e.grade})`).join('; ') || input.profile.degreeMajor}
Technical Skills: ${[...input.parsed.skills.technical, ...input.parsed.skills.toolsAndFrameworks].join(', ')}
Experience: ${input.parsed.experience.map((e) => `${e.role} at ${e.organization}: ${e.highlights.join(' ')}`).join(' | ') || 'Academic & hands-on engineering projects'}
Projects: ${input.parsed.projects.map((p) => `${p.title} (${p.techStack.join(', ')}): ${p.description}`).join(' | ')}

${internshipContext}`;

  const resp = await generateTextWithFallback({
    contents: prompt,
    config: {
      systemInstruction:
        'You are an executive career coach writing tailored, authentic internship cover letters. Return only the clean cover letter text ready to copy or send, including header salutation and sign-off.',
    },
  });

  return { coverLetter: (resp.text ?? '').trim() };
}

export async function generateInterviewQuestions(
  domain: string,
  parsed: ParsedResumeData
): Promise<{
  technical: InterviewQuestion[];
  behavioral: InterviewQuestion[];
  strategyChecklist: string[];
}> {
  const prompt = `Generate domain-specific interview preparation content for internship role: "${domain}", personalized to this candidate's skills (${parsed.skills.technical.slice(0, 8).join(', ')}).
Return:
- 4 Technical Questions (with category, difficulty EASY/MEDIUM/HARD, question, and detailed modelAnswer)
- 3 Behavioral STAR Questions (with category, difficulty EASY/MEDIUM, question, and structured STAR modelAnswer)
- 5 concise Strategy & Preparation Checklist items.`;

  const resp = await generateTextWithFallback({
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          technical: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                category: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                question: { type: Type.STRING },
                modelAnswer: { type: Type.STRING },
              },
              required: ['id', 'category', 'difficulty', 'question', 'modelAnswer'],
            },
          },
          behavioral: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                category: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                question: { type: Type.STRING },
                modelAnswer: { type: Type.STRING },
              },
              required: ['id', 'category', 'difficulty', 'question', 'modelAnswer'],
            },
          },
          strategyChecklist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['technical', 'behavioral', 'strategyChecklist'],
      },
    },
  });

  return JSON.parse((resp.text ?? '{}').trim());
}

export async function evaluateMockAnswer(
  domain: string,
  question: string,
  candidateAnswer: string
): Promise<MockAnswerEvaluation> {
  const resp = await generateTextWithFallback({
    contents: `Role Domain: ${domain}\nInterview Question: "${question}"\nCandidate's Answer: "${candidateAnswer}"\n\nEvaluate this candidate's interview answer objectively and constructively. Score 0-100 based on technical accuracy, depth, clarity, and structure.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedSolution: { type: Type.STRING },
          keyPointsToRemember: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'score',
          'strengths',
          'improvements',
          'suggestedSolution',
          'keyPointsToRemember',
        ],
      },
    },
  });

  return JSON.parse((resp.text ?? '{}').trim());
}

export async function chatCareerCompanion(input: {
  message: string;
  history: ChatTurn[];
  profile: StudentProfile;
  parsed?: ParsedResumeData;
  applications: TrackedApplication[];
  attachedDoc?: { fileName: string; text?: string; base64Data?: string; mimeType?: string };
}): Promise<{
  answer: string;
  docAnalysis?: {
    targetRole: string;
    keyThemes: string[];
    toneAndStyle: string;
    standoutLine: string;
  };
}> {

  const recentHistory = input.history
    .slice(-10)
    .map((h) => `${h.role === 'user' ? 'Student' : 'Career Companion'}: ${h.content}`)
    .join('\n');

  const contextBlock = `STUDENT PROFILE:
Name: ${input.profile.fullName} | Target Role: ${input.profile.targetRole} | Major: ${input.profile.degreeMajor}
${input.parsed ? `Active Resume Skills: ${[...input.parsed.skills.technical, ...input.parsed.skills.toolsAndFrameworks].join(', ')}\nATS Score: ${input.parsed.atsScore}/100\nProjects: ${input.parsed.projects.map((p) => p.title).join(', ')}` : 'No resume parsed yet.'}
Tracked Applications: ${input.applications.map((a) => `${a.internshipTitle} at ${a.company} (${a.status})`).join('; ') || 'None yet'}`;

  if (input.attachedDoc) {
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `${contextBlock}\n\n${recentHistory ? `CONVERSATION HISTORY:\n${recentHistory}\n\n` : ''}The student attached a document named "${input.attachedDoc.fileName}" and wrote: "${input.message}".
Analyze the document thoroughly and respond helpfully. Also extract structured metadata (targetRole, keyThemes, toneAndStyle, standoutLine).`,
      },
    ];

    let docText = input.attachedDoc.text;
    if (
      !docText &&
      input.attachedDoc.base64Data &&
      isDocxFile(input.attachedDoc.fileName, input.attachedDoc.mimeType)
    ) {
      docText = await extractDocxText(input.attachedDoc.base64Data);
    }

    if (docText) {
      parts.push({ text: `ATTACHED DOCUMENT CONTENT:\n${docText}` });
    } else if (input.attachedDoc.base64Data && input.attachedDoc.mimeType) {
      parts.push({
        inlineData: {
          mimeType: input.attachedDoc.mimeType,
          data: input.attachedDoc.base64Data,
        },
      });
    }

    const resp = await generateTextWithFallback({
      contents: { parts },
      config: {
        systemInstruction: `You are the CareerLens AI Career Companion analyzing an uploaded career document.
ONLY assist with CareerLens career documents (resumes, cover letters, job descriptions). If the user asks unrelated off-topic questions (e.g., "Who is the PM of India?", weather, politics), politely redirect them to CareerLens features.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            docAnalysis: {
              type: Type.OBJECT,
              properties: {
                targetRole: { type: Type.STRING },
                keyThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
                toneAndStyle: { type: Type.STRING },
                standoutLine: { type: Type.STRING },
              },
              required: ['targetRole', 'keyThemes', 'toneAndStyle', 'standoutLine'],
            },
          },
          required: ['answer', 'docAnalysis'],
        },
      },
    });

    return JSON.parse((resp.text ?? '{}').trim());
  }

  const resp = await generateTextWithFallback({
    contents: `${contextBlock}\n\n${recentHistory ? `CONVERSATION HISTORY:\n${recentHistory}\n\n` : ''}STUDENT QUESTION:\n${input.message}`,
    config: {
      systemInstruction: `You are the CareerLens AI Career Companion.
STRICT RULES:
1. You ONLY assist with CareerLens and the student's internship & career preparation (resumes, skills, internship matching, cover letters, skill gaps, interview prep, and application tracking).
2. Remember prior conversation turns for natural follow-up answers.
3. If the student asks an unrelated general-knowledge or off-topic question (such as "Who is the PM of India?", sports, movies, weather, or politics), do NOT answer the off-topic question. Politely reply:
"I'm here specifically to help you with CareerLens—from analyzing your resume and matching internships to tailoring cover letters, closing skill gaps, and practicing interviews. Let me know what you'd like to work on in CareerLens!"`,
    },
  });

  return { answer: (resp.text ?? '').trim() };
}
