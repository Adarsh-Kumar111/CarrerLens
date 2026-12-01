export interface ProductKbChunk {
  id: string;
  section: string;
  title: string;
  content: string;
}

export const PRODUCT_KNOWLEDGE_BASE: ProductKbChunk[] = [
  {
    id: 'kb-overview',
    section: 'Product Overview',
    title: 'What is CareerLens (Internship Application Agent)?',
    content:
      'CareerLens is an intelligent Internship Application Agent and Career Acceleration Platform built with 9 integrated AI modules. Its primary purpose is to help students parse their resumes, discover and semantically match with curated internships using a Vector RAG pipeline, analyze skill gaps, customize resumes and cover letters per internship, prepare for technical and behavioral interviews, track submitted applications, and get grounded career & product guidance.',
  },
  {
    id: 'kb-workflow',
    section: 'How It Works',
    title: 'Complete Step-by-Step Product Workflow',
    content:
      'The end-to-end CareerLens workflow follows 6 seamless steps: (1) Set up your Student Profile & upload your resume PDF/TXT in Module 1; (2) Deep-parse your skills, experience, projects, education, and ATS score in Module 2; (3) Browse or query the 14+ internship Knowledge Base in Module 3; (4) Run Semantic Vector RAG Job-Resume Matching in Module 4 to get ranked compatibility scores and rationales; (5) Identify missing skills and generate a learning roadmap in Module 5, then generate a tailored resume, personalized cover letter, or Harvard/Modern PDF CV in Module 6; (6) Practice mock interviews in Module 7 and track every application status in Module 8.',
  },
  {
    id: 'kb-resume-upload',
    section: 'Resume Upload & Parsing',
    title: 'How to Upload and Parse Your Resume',
    content:
      'To upload your resume, open Module 1 (Profile & Resumes) or Module 2 (Resume Parser) from the left sidebar or click "+ Add Resume" in the top bar. Select a PDF, TXT, or Markdown resume file and click "Upload & Parse Resume". The backend sends your document to Gemini AI to extract structured sections: Executive Summary, Verified Skills Matrix (Technical Skills, Tools & Frameworks, Soft Skills), Work & Internship Experience, Academic Background, Highlighted Projects, Certifications, and an ATS Score out of 100. You can also load sample candidate profiles with one click or inspect the Raw Text and JSON Schema tabs.',
  },
  {
    id: 'kb-matching',
    section: 'RAG Internship Matching',
    title: 'How the Vector RAG Internship Matching Process Works',
    content:
      'CareerLens implements a genuine Retrieval-Augmented Generation (RAG) matching pipeline. First, all internships in the Knowledge Base (containing Title, Company, Description, Required Skills, Preferred Skills, Education, Experience, Work Mode, and Duration) are converted into dense vector embeddings using Gemini Embedding (gemini-embedding-2) and stored in the server Vector Store. When you run matching, your parsed resume data is cleaned, structured, and embedded into the same vector space. We compute cosine similarity between your resume embedding and every internship vector, calculate skills compatibility and domain fit, and pass only the retrieved internship records + your resume to Gemini LLM to generate grounded compatibility rationales without fabricating any internship details.',
  },
  {
    id: 'kb-cover-letter',
    section: 'Cover Letter & Resume Customization',
    title: 'How to Generate a Personalized Cover Letter & Tailored CV',
    content:
      'Open Module 6 (Resume & Cover Letter) or click "Tailor Cover Letter" directly on any internship card in Module 3 or Module 4. Inside the "AI Cover Letter Generator" tab, choose any internship from the dropdown list (which automatically fetches the company name, role title, required skills, responsibilities, and requirements) and select your preferred tone (Professional & Detailed, Enthusiastic & Startup-Focused, or Concise & Technical). Click "Generate Custom Cover Letter" to produce an internship-specific cover letter matching your actual resume projects and skills to that exact role. You can edit it live, copy it, or download it as a .txt file. You can also tailor bullet points in Tab 1 or export a formatted PDF/Print CV using Modern Tech, Minimalist, or Harvard Structure templates in Tab 3.',
  },
  {
    id: 'kb-skill-gap',
    section: 'Skill Gap Analysis',
    title: 'How Skill Gap Analysis Works',
    content:
      'Module 5 (Skill Gap Analysis) benchmarks your parsed resume against target roles such as Backend Developer, Generative AI & LLM Engineer, Full Stack Developer, Data Scientist, Cloud & DevOps Engineer, Frontend Developer, Cybersecurity Analyst, or any custom role you enter. It produces a Readiness Score, a 3-Way Competency Matrix (Acquired & Verified, Critical Hiring Gaps, Secondary Edge), ATS missing keyword alerts, an interactive week-by-week Learning Roadmap with checkboxes, curated courses, and hands-on capstone project ideas.',
  },
  {
    id: 'kb-interview-prep',
    section: 'Interview Preparation',
    title: 'What is the Interview Preparation Feature?',
    content:
      'Module 7 (Interview Prep) helps you prepare for specific internship domains (Backend Developer, Generative AI & LLM Engineer, Full Stack Developer, Data Scientist / Analyst). It includes 4 tabs: (1) Technical Questions tagged by topic and difficulty with expandable model answers; (2) Behavioral STAR Questions; (3) AI Mock Answer Evaluator where you can type or dictate your answer using the microphone and receive an AI score out of 100, strengths, areas for improvement, a suggested answer solution, and key points to remember; and (4) a Strategy & Prep Checklist.',
  },
  {
    id: 'kb-tracker',
    section: 'Application Tracking',
    title: 'How Application Tracking & Management Works',
    content:
      'Whenever you click "Apply" on an internship in Module 3 or Module 4 and submit the pre-filled Application Modal, your application is automatically saved to Module 8 (Application Tracker). Inside the Application Tracker, you can view summary metrics across stages (Saved, Applied, Interviewing, Offer, Rejected), update application statuses inline, add interview notes, and jump straight into Cover Letter tailoring or Interview Prep for any tracked role.',
  },
  {
    id: 'kb-assistant-features',
    section: 'All Features & Assistant Modes',
    title: 'Summary of Available Features & Assistant Modes',
    content:
      'CareerLens includes 9 core modules: (1) Student Profile & Resume Management, (2) Deep Resume Parser & ATS Audit, (3) Internship Knowledge Base & RAG Indexing with Natural Language Search, (4) Job-Resume Matching & Compatibility Scoring Agent with 8 Evaluation Test Cases, (5) Skill Gap Analysis & Career Growth Engine, (6) Role-Specific Resume, Cover Letter & PDF CV Builder, (7) Interview Preparation & Mock Answer Evaluator, (8) Application Tracking & Management, and (9) Dual-mode AI Assistant featuring both a Product Assistant Chatbot with RAG + Conversational Memory and a Personalized AI Career Companion that also supports document upload Q&A and voice input.',
  },
];
