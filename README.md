# CareerLens — AI Internship Application Agent & Career Acceleration Platform

CareerLens is a full-stack, 9-module AI career workspace designed to help students go from resume upload to internship offers using grounded Vector RAG matching, ATS auditing, skill gap diagnostics, tailored cover letters, mock interview evaluation, and application tracking.

---

## Key Features (9 Integrated Modules)

1. **Command Cockpit (Dashboard)** — Live placement readiness metrics, active resume summary, top matched internships, and quick navigation.
2. **Student Profile & Resume Management (Module 01)** — Manage academic profile, switch between resume versions, upload **PDF, DOCX, TXT, or Markdown** resumes, toggle Light/Dark mode, and update account password.
3. **Deep Resume Parser & ATS Audit (Module 02)** — AI-powered extraction of skills matrix, work experience, projects, education, Raw Text, JSON Schema, and an ATS compatibility score (`/100`).
4. **Internship Knowledge Base & Natural Language Search (Module 03)** — Browse curated internships and query roles in plain English using semantic RAG retrieval.
5. **Vector RAG Job-Resume Matching (Module 04)** — Generates dense vector embeddings (`gemini-embedding-2`) for candidate profiles and internship listings, computes cosine similarity + skills overlap, and provides grounded AI match rationales along with built-in RAG evaluation test cases.
6. **Skill Gap Analysis & Learning Plan (Module 05)** — Benchmark against specific target roles or analyze your top matched internships to build a trackable learning plan (**To Learn / Completed / Dismissed**), week-by-week roadmap, curated courses, and capstone ideas.
7. **Resume Tailor, Cover Letter Generator & CV Builder (Module 06)** — Generate role-specific bullet points, internship-tailored cover letters with **Save & Apply with This Cover Letter**, and printable/PDF CVs (Modern Tech, Minimalist, Harvard templates).
8. **Interview Preparation & Mock Answer Evaluator (Module 07)** — Role-specific Technical and Behavioral (STAR) questions, strategy checklists, voice dictation support, and AI scoring + feedback on practice answers.
9. **Application Tracker & CareerLens AI Assistant (Modules 08 & 09)** — Track applications across stages (`Saved`, `Applied`, `Interviewing`, `Offer`, `Rejected`) with attached cover letters, and chat with the **CareerLens Product RAG Assistant** (with conversational memory) or **AI Career Companion** (with document upload analysis).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express, TypeScript (`tsx`)
- **AI & Vector RAG:** Google Gemini API (`@google/genai` — `gemini-4-hydrogen` / `gemini-3.1-flash-lite` + `gemini-embedding-2`), cosine similarity vector search
- **Document Parsing:** `mammoth` (DOCX) & Gemini multimodal parsing (PDF/TXT/MD)
- **Deployment Ready:** Works on Vercel (Serverless `/api/index.ts` + `vercel.json`) and Node hosts (`server.ts`)

---

## Project Structure

```text
├── api/
│   └── index.ts          # Vercel serverless Express entry point
├── server/
│   ├── app.ts            # Shared Express routes & auth middleware
│   ├── aiAgents.ts       # Resume parser, skill gap, cover letter, interview & companion AI
│   ├── gemini.ts         # Gemini client, embeddings & automatic model fallback
│   ├── ragEngine.ts      # Vector indexing, cosine similarity & RAG query pipelines
│   ├── internshipsData.ts# Curated internship knowledge base
│   ├── productKb.ts      # CareerLens product documentation chunks for RAG chatbot
│   └── store.ts          # User auth, HMAC session tokens & workspace persistence
├── src/
│   ├── components/       # UI views for all 9 modules + Auth Portal
│   ├── lib/api.ts        # Typed frontend API client
│   └── types.ts          # Shared TypeScript interfaces
├── server.ts             # Node/Vite development & production server
├── vercel.json           # Vercel build & API rewrite configuration
└── .env.example          # Required environment variables template
