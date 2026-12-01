import fs from 'fs';
import path from 'path';
import { Type } from '@google/genai';
import {
  cosineSimilarity,
  generateBatchEmbeddings,
  generateEmbedding,
  generateTextWithFallback,
} from './gemini.ts';
import { INTERNSHIPS_DATASET } from './internshipsData.ts';
import { PRODUCT_KNOWLEDGE_BASE, type ProductKbChunk } from './productKb.ts';
import type {
  Internship,
  InternshipMatchResult,
  ParsedResumeData,
} from '../src/types.ts';

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
);
const DATA_DIR = IS_SERVERLESS
  ? path.join('/tmp', 'careerlens-data')
  : path.resolve(process.cwd(), '.data');
const INTERNSHIP_VECTORS_FILE = path.join(DATA_DIR, 'internship_vectors.json');
const PRODUCT_KB_VECTORS_FILE = path.join(DATA_DIR, 'product_kb_vectors.json');

interface VectorRecord<T> {
  id: string;
  embedding: number[];
  documentText: string;
  payload: T;
}

let internshipIndexCache: VectorRecord<Internship>[] | null = null;
let productKbIndexCache: VectorRecord<ProductKbChunk>[] | null = null;

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Fallback to in-memory cache if filesystem is read-only
  }
}

export function buildInternshipDocumentText(item: Internship): string {
  return [
    `Internship Title: ${item.title}`,
    `Company: ${item.company}`,
    `Category: ${item.category}`,
    `Location & Work Mode: ${item.location} (${item.workMode})`,
    `Duration: ${item.duration} | Stipend: ${item.stipend}`,
    `Description: ${item.description}`,
    `Required Skills: ${item.requiredSkills.join(', ')}`,
    `Preferred Skills: ${item.preferredSkills.join(', ')}`,
    `Roles & Responsibilities: ${item.rolesAndResponsibilities.join(' ')}`,
    `Education Requirements: ${item.educationRequirements}`,
    `Experience Requirements: ${item.experienceRequirements}`,
    `Other Requirements: ${item.otherRequirements}`,
  ].join('\n');
}

export function prepareCandidateEmbeddingText(parsed: ParsedResumeData): string {
  const allSkills = [
    ...parsed.skills.technical,
    ...parsed.skills.toolsAndFrameworks,
    ...parsed.skills.softSkills,
  ];
  const expText = parsed.experience
    .map((e) => `${e.role} at ${e.organization}: ${e.highlights.join(' ')}`)
    .join(' | ');
  const eduText = parsed.education
    .map((ed) => `${ed.degree} from ${ed.institution} (${ed.grade})`)
    .join(' | ');
  const projText = parsed.projects
    .map((p) => `${p.title} [${p.techStack.join(', ')}]: ${p.description}`)
    .join(' | ');

  return [
    `Candidate Target Roles: ${parsed.recommendedRoles.join(', ')}`,
    `Executive Summary: ${parsed.executiveSummary}`,
    `Technical & Tool Skills: ${allSkills.join(', ')}`,
    `Education: ${eduText || 'Not specified'}`,
    `Experience: ${expText || 'Fresher / Academic projects'}`,
    `Projects: ${projText || 'None listed'}`,
    `Certifications: ${parsed.certifications.join(', ')}`,
  ].join('\n');
}

export async function ensureInternshipVectors(
  forceReindex = false
): Promise<{ count: number; indexedAt: string; dimensions: number }> {
  ensureDataDir();

  if (!forceReindex && internshipIndexCache && internshipIndexCache.length === INTERNSHIPS_DATASET.length) {
    return {
      count: internshipIndexCache.length,
      indexedAt: new Date().toISOString(),
      dimensions: internshipIndexCache[0]?.embedding.length ?? 0,
    };
  }

  if (!forceReindex && fs.existsSync(INTERNSHIP_VECTORS_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(INTERNSHIP_VECTORS_FILE, 'utf-8')) as {
        indexedAt: string;
        records: VectorRecord<Internship>[];
      };
      if (
        Array.isArray(raw.records) &&
        raw.records.length === INTERNSHIPS_DATASET.length &&
        raw.records[0]?.embedding?.length > 0
      ) {
        // Refresh payload metadata in case descriptions updated while keeping matching IDs
        const byId = new Map(INTERNSHIPS_DATASET.map((i) => [i.id, i]));
        internshipIndexCache = raw.records.map((r) => ({
          ...r,
          payload: byId.get(r.id) ?? r.payload,
        }));
        return {
          count: internshipIndexCache.length,
          indexedAt: raw.indexedAt,
          dimensions: internshipIndexCache[0].embedding.length,
        };
      }
    } catch {
      // Rebuild index if file is corrupted
    }
  }

  const docs = INTERNSHIPS_DATASET.map(buildInternshipDocumentText);
  const embeddings = await generateBatchEmbeddings(docs);
  const indexedAt = new Date().toISOString();

  internshipIndexCache = INTERNSHIPS_DATASET.map((item, idx) => ({
    id: item.id,
    embedding: embeddings[idx],
    documentText: docs[idx],
    payload: item,
  }));

  try {
    fs.writeFileSync(
      INTERNSHIP_VECTORS_FILE,
      JSON.stringify({ indexedAt, model: 'gemini-embedding-2', records: internshipIndexCache }, null, 2),
      'utf-8'
    );
  } catch {
    // Keep in-memory index if filesystem cache write fails
  }

  return {
    count: internshipIndexCache.length,
    indexedAt,
    dimensions: internshipIndexCache[0]?.embedding.length ?? 0,
  };
}

export async function ensureProductKbVectors(
  forceReindex = false
): Promise<VectorRecord<ProductKbChunk>[]> {
  ensureDataDir();

  if (!forceReindex && productKbIndexCache && productKbIndexCache.length === PRODUCT_KNOWLEDGE_BASE.length) {
    return productKbIndexCache;
  }

  if (!forceReindex && fs.existsSync(PRODUCT_KB_VECTORS_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(PRODUCT_KB_VECTORS_FILE, 'utf-8')) as {
        records: VectorRecord<ProductKbChunk>[];
      };
      if (
        Array.isArray(raw.records) &&
        raw.records.length === PRODUCT_KNOWLEDGE_BASE.length &&
        raw.records[0]?.embedding?.length > 0
      ) {
        productKbIndexCache = raw.records;
        return productKbIndexCache;
      }
    } catch {
      // Rebuild below
    }
  }

  const docs = PRODUCT_KNOWLEDGE_BASE.map(
    (c) => `${c.section} — ${c.title}\n${c.content}`
  );
  const embeddings = await generateBatchEmbeddings(docs);

  productKbIndexCache = PRODUCT_KNOWLEDGE_BASE.map((chunk, idx) => ({
    id: chunk.id,
    embedding: embeddings[idx],
    documentText: docs[idx],
    payload: chunk,
  }));

  try {
    fs.writeFileSync(
      PRODUCT_KB_VECTORS_FILE,
      JSON.stringify({ model: 'gemini-embedding-2', records: productKbIndexCache }, null, 2),
      'utf-8'
    );
  } catch {
    // Keep in-memory index if filesystem cache write fails
  }

  return productKbIndexCache;
}

function normalizeSkillToken(skill: string): string {
  return skill
    .toLowerCase()
    .replace(/[^a-z0-9+#.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function skillMatches(candidateSkill: string, targetSkill: string): boolean {
  const c = normalizeSkillToken(candidateSkill);
  const t = normalizeSkillToken(targetSkill);
  if (!c || !t) return false;
  if (c === t) return true;
  if (c.length >= 3 && t.includes(c)) return true;
  if (t.length >= 3 && c.includes(t)) return true;
  const aliases: Record<string, string[]> = {
    'rest apis': ['rest', 'api', 'apis', 'fastapi', 'express'],
    apis: ['rest apis', 'fastapi', 'express', 'graphql'],
    'vector databases': ['faiss', 'chromadb', 'pinecone', 'weaviate', 'vector search', 'rag'],
    llms: ['llm', 'rag', 'generative ai', 'langchain', 'huggingface', 'transformers'],
    'html/css': ['html', 'css', 'tailwind css'],
    'data analysis': ['pandas', 'sql', 'excel', 'power bi', 'tableau', 'data visualization'],
    'machine learning': ['scikit-learn', 'xgboost', 'pytorch', 'deep learning'],
    'cloud computing': ['aws', 'docker', 'kubernetes', 'terraform'],
    testing: ['api testing', 'playwright', 'selenium', 'cypress', 'pytest', 'jest'],
  };
  const targetAliases = aliases[t] ?? [];
  const candidateAliases = aliases[c] ?? [];
  return targetAliases.includes(c) || candidateAliases.includes(t);
}

export async function matchCandidateToInternships(
  parsed: ParsedResumeData,
  topK = 8,
  includeGroundedLlmRationale = true
): Promise<InternshipMatchResult[]> {
  await ensureInternshipVectors();
  if (!internshipIndexCache) {
    throw new Error('Internship vector store failed to initialize.');
  }

  const candidateDoc = prepareCandidateEmbeddingText(parsed);
  const candidateVec = await generateEmbedding(candidateDoc);

  const candidateSkillPool = Array.from(
    new Set([
      ...parsed.skills.technical,
      ...parsed.skills.toolsAndFrameworks,
      ...parsed.projects.flatMap((p) => p.techStack),
    ])
  );

  const scored = internshipIndexCache.map((record) => {
    const internship = record.payload;
    const rawCosine = cosineSimilarity(candidateVec, record.embedding);
    // Normalize typical embedding cosine range [0.38..0.88] cleanly to [0..100]
    const vectorPct = Math.max(15, Math.min(99, Math.round(((rawCosine - 0.32) / 0.55) * 100)));

    const matchingSkills: string[] = [];
    const missingSkills: string[] = [];

    for (const reqSkill of internship.requiredSkills) {
      const hasIt = candidateSkillPool.some((cs) => skillMatches(cs, reqSkill));
      if (hasIt) {
        matchingSkills.push(reqSkill);
      } else {
        missingSkills.push(reqSkill);
      }
    }

    const reqCount = Math.max(1, internship.requiredSkills.length);
    const skillsCompatibility = Math.round((matchingSkills.length / reqCount) * 100);

    // Preferred skills bonus
    const prefMatched = internship.preferredSkills.filter((ps) =>
      candidateSkillPool.some((cs) => skillMatches(cs, ps))
    ).length;
    const prefRatio =
      internship.preferredSkills.length > 0
        ? prefMatched / internship.preferredSkills.length
        : 0;

    const domainFit = Math.min(
      99,
      Math.round(vectorPct * 0.72 + prefRatio * 28)
    );

    const overallScore = Math.min(
      98,
      Math.round(skillsCompatibility * 0.45 + vectorPct * 0.35 + domainFit * 0.2)
    );

    const fallbackRationale =
      matchingSkills.length > 0
        ? `Strong alignment for ${internship.title} at ${internship.company}: candidate matches ${matchingSkills.length}/${reqCount} core required skills (${matchingSkills.join(', ')})${missingSkills.length > 0 ? `, while ${missingSkills.join(', ')} can be bridged` : ' and meets all core requirements'}.`
        : `Semantic alignment (${vectorPct}%) based on candidate's academic background and project portfolio; upskilling in ${missingSkills.slice(0, 3).join(', ')} is recommended.`;

    return {
      internship,
      vectorSimilarity: vectorPct,
      skillsCompatibility,
      domainFit,
      overallScore,
      matchingSkills,
      missingSkills,
      aiRationale: fallbackRationale,
    };
  });

  scored.sort((a, b) => b.overallScore - a.overallScore || b.vectorSimilarity - a.vectorSimilarity);
  const topMatches = scored.slice(0, topK);

  if (includeGroundedLlmRationale && topMatches.length > 0) {
    try {
      const contextPayload = topMatches.slice(0, 6).map((m) => ({
        id: m.internship.id,
        title: m.internship.title,
        company: m.internship.company,
        requiredSkills: m.internship.requiredSkills,
        preferredSkills: m.internship.preferredSkills,
        educationRequirements: m.internship.educationRequirements,
        experienceRequirements: m.internship.experienceRequirements,
        matchingSkills: m.matchingSkills,
        missingSkills: m.missingSkills,
        vectorSimilarity: m.vectorSimilarity,
        overallScore: m.overallScore,
      }));

      const prompt = `You are a grounded RAG Internship Matching Analyst.
Analyze why each retrieved internship matches (or partially matches) this candidate based STRICTLY on the provided candidate data and retrieved internship JSON.
Do NOT invent any skills, degrees, companies, stipends, or requirements that are not present in the source data.

CANDIDATE PROFILE:
Name: ${parsed.candidateName}
Summary: ${parsed.executiveSummary}
Education: ${parsed.education.map((e) => `${e.degree} (${e.grade})`).join('; ') || 'N/A'}
Experience: ${parsed.experience.map((e) => `${e.role} at ${e.organization}`).join('; ') || 'Fresher / Academic projects'}
Projects: ${parsed.projects.map((p) => `${p.title} (${p.techStack.join(', ')})`).join('; ') || 'N/A'}
Verified Skills: ${candidateSkillPool.join(', ')}

RETRIEVED INTERNSHIPS:
${JSON.stringify(contextPayload, null, 2)}

Return a JSON array with 1 concise, grounded 1-2 sentence rationale per internship id.`;

      const resp = await generateTextWithFallback({
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                rationale: { type: Type.STRING },
              },
              required: ['id', 'rationale'],
            },
          },
        },
      });

      const parsedRationales = JSON.parse((resp.text ?? '[]').trim()) as {
        id: string;
        rationale: string;
      }[];
      const byId = new Map(parsedRationales.map((r) => [r.id, r.rationale]));
      for (const m of topMatches) {
        const llmText = byId.get(m.internship.id);
        if (llmText && llmText.trim().length > 10) {
          m.aiRationale = llmText.trim();
        }
      }
    } catch (err) {
      // Surface real upstream API errors if Gemini fails completely on key/quota; otherwise fallback rationale remains
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('GEMINI_API_KEY') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        throw err;
      }
    }
  }

  return topMatches;
}

export async function queryOpportunitiesNaturalLanguage(query: string): Promise<{
  answer: string;
  matchedInternships: Internship[];
}> {
  await ensureInternshipVectors();
  if (!internshipIndexCache) {
    throw new Error('Internship vector store not initialized.');
  }

  const qVec = await generateEmbedding(query);
  const ranked = internshipIndexCache
    .map((rec) => ({
      internship: rec.payload,
      similarity: cosineSimilarity(qVec, rec.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  const contextText = ranked
    .map(
      (r, idx) =>
        `[${idx + 1}] ${r.internship.title} at ${r.internship.company} | Category: ${r.internship.category} | Location: ${r.internship.location} (${r.internship.workMode}) | Duration: ${r.internship.duration} | Stipend: ${r.internship.stipend}\nRequired Skills: ${r.internship.requiredSkills.join(', ')}\nPreferred Skills: ${r.internship.preferredSkills.join(', ')}\nEducation: ${r.internship.educationRequirements}\nExperience: ${r.internship.experienceRequirements}\nDescription: ${r.internship.description}`
    )
    .join('\n\n');

  const response = await generateTextWithFallback({
    contents: `User question: "${query}"\n\nRetrieved Internships from Vector DB:\n${contextText}`,
    config: {
      systemInstruction: `You are the Opportunities AI Assistant for CareerLens.
STRICT RULES:
1. Answer questions ONLY about CareerLens internships, roles, skills, stipends, and eligibility using ONLY the retrieved internship records provided.
2. Include exact titles, companies, stipends, locations/work modes, and required skills from the records. Never invent internship details not present in the context.
3. If the user asks ANY unrelated general-knowledge or off-topic question outside CareerLens and internships (such as "Who is the PM of India?", sports, weather, or politics), do NOT answer it; politely reply: "I'm here specifically to help you explore internships and opportunities inside CareerLens. Ask me about roles, skills, stipends, or locations!"`,
    },
  });

  return {
    answer: response.text ?? 'No matching internships found in the knowledge base.',
    matchedInternships: ranked.map((r) => r.internship),
  };
}

export async function queryProductKnowledgeBase(
  query: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<{
  answer: string;
  sources: { title: string; section: string; similarity: number }[];
}> {
  const kbVectors = await ensureProductKbVectors();

  // Combine recent user context for follow-up coreference resolution during retrieval
  const lastUserMsg = [...history].reverse().find((h) => h.role === 'user')?.content ?? '';
  const retrievalQuery = lastUserMsg ? `${lastUserMsg}\nFollow-up: ${query}` : query;
  const queryVec = await generateEmbedding(retrievalQuery);

  const ranked = kbVectors
    .map((rec) => ({
      chunk: rec.payload,
      similarity: cosineSimilarity(queryVec, rec.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4);

  const kbContext = ranked
    .map(
      (r, idx) =>
        `[KB Source ${idx + 1}: ${r.chunk.section} - ${r.chunk.title}]\n${r.chunk.content}`
    )
    .join('\n\n');

  const recentHistoryText = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const response = await generateTextWithFallback({
    contents: `${recentHistoryText ? `CONVERSATION HISTORY:\n${recentHistoryText}\n\n` : ''}RETRIEVED PRODUCT KNOWLEDGE BASE:\n${kbContext}\n\nCURRENT USER QUESTION:\n${query}`,
    config: {
      systemInstruction: `You are the CareerLens Product Assistant Chatbot.
STRICT RULES:
1. You ONLY guide users on CareerLens (its 9 modules, workflow, resume upload & ATS parsing, vector RAG internship matching, cover letter & CV generation, skill gap roadmap, mock interview prep, and application tracking) using ONLY the provided RETRIEVED PRODUCT KNOWLEDGE BASE and CONVERSATION HISTORY.
2. Remember previous turns in the conversation history so follow-up questions (e.g., "Can you explain that step by step?", "How do I download it?", "What about the next module?") are answered seamlessly without forcing the user to repeat themselves.
3. If the user asks ANY off-topic or unrelated question outside CareerLens (for example: "Who is the PM of India?", politics, weather, sports, trivia, general coding homework, or external unrelated facts), do NOT answer that off-topic question and do NOT invent features. Instead, politely reply:
"I'm here specifically to help you with CareerLens—such as uploading and parsing your resume, finding matched internships, generating personalized cover letters, checking skill gaps, practicing interviews, and tracking your applications. Ask me anything about CareerLens and I'll be happy to guide you!"
4. Keep responses helpful, clear, and concise.`,
    },
  });

  return {
    answer:
      response.text ??
      'I could not retrieve an answer from the product knowledge base right now.',
    sources: ranked.slice(0, 3).map((r) => ({
      title: r.chunk.title,
      section: r.chunk.section,
      similarity: Math.round(r.similarity * 100),
    })),
  };
}
