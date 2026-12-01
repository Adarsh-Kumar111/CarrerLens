import type { RagTestCase } from '../src/types.ts';

export const RAG_TEST_CASES: RagTestCase[] = [
  {
    id: 'tc-01-backend-python',
    scenarioName: 'Test Case 1: Skill-Based Matching (Backend Python & FastAPI)',
    matchFocus: 'Skill-Based & Backend Development',
    targetDomain: 'Software Engineering / Backend',
    candidateName: 'Adarsh Kumar',
    resumeSummary:
      'B.Tech CSE undergrad specializing in Python, FastAPI, Node.js, PostgreSQL, Redis, Docker, and RESTful microservices.',
    rawResumeText: `ADARSH KUMAR | Bengaluru, India | adarsh.kumar.dev@gmail.com | +91 98765 43210
SUMMARY: Computer Science Engineering student passionate about backend architecture, distributed REST APIs, and database optimization using Python, FastAPI, PostgreSQL, Redis, and Docker.
SKILLS: Python, FastAPI, Node.js, Express, JavaScript, TypeScript, SQL, PostgreSQL, MongoDB, Redis, Docker, Git, REST APIs, Data Structures & Algorithms.
EXPERIENCE: Student Developer, InfoSpringboard Tech Lab (May 2025 - Aug 2025): Built REST microservices in Python/FastAPI with PostgreSQL indexing and Redis caching reducing API p95 latency by 34%.
EDUCATION: B.Tech in Computer Science & Engineering, RV Institute of Technology (2022 - 2026), CGPA: 8.84/10.
PROJECTS: High-Throughput URL Shortener & Rate Limiter (FastAPI, Redis, Docker, PostgreSQL); Real-time Telemetry Ingestion Service (Python Asyncio, JWT Auth).`,
    expectedTopCategories: ['Software Engineering', 'Full Stack'],
    parsedProfile: {
      candidateName: 'Adarsh Kumar',
      email: 'adarsh.kumar.dev@gmail.com',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      atsScore: 84,
      atsSummary: {
        strengths: ['Quantified latency improvement (34%)', 'Strong backend stack alignment', 'Clean technical categorization'],
        improvements: ['Add Kubernetes or CI/CD pipeline metrics', 'Include system design throughput numbers'],
        actionVerbCount: 14,
        quantifiedMetricsCount: 4,
        keywordDensityScore: 88,
      },
      executiveSummary:
        'Motivated Computer Science Engineering student with hands-on experience building scalable backend services using Python, FastAPI, Node.js, PostgreSQL, Redis, and Docker.',
      skills: {
        technical: ['Python', 'FastAPI', 'Node.js', 'SQL', 'PostgreSQL', 'REST APIs', 'TypeScript', 'Data Structures & Algorithms'],
        toolsAndFrameworks: ['Docker', 'Redis', 'Express', 'MongoDB', 'Git', 'Postman'],
        softSkills: ['Problem Solving', 'Team Collaboration', 'Technical Documentation', 'Agile Workflow'],
      },
      experience: [
        {
          role: 'Student Developer',
          organization: 'InfoSpringboard Tech Lab',
          duration: 'May 2025 - Aug 2025',
          location: 'Bengaluru',
          highlights: [
            'Built REST microservices in Python/FastAPI with PostgreSQL indexing and Redis caching.',
            'Reduced API p95 latency by 34% and authored automated pytest suites.',
          ],
        },
      ],
      education: [
        {
          degree: 'Bachelor of Technology — Computer Science & Engineering',
          institution: 'RV Institute of Technology',
          duration: '2022 - 2026',
          grade: 'CGPA: 8.84 / 10',
        },
      ],
      projects: [
        {
          title: 'High-Throughput URL Shortener & Rate Limiter',
          techStack: ['FastAPI', 'Redis', 'PostgreSQL', 'Docker'],
          description: 'Designed distributed token-bucket rate limiting and low-latency redirect service.',
          impact: 'Handled 2,500+ req/sec in local benchmark load testing.',
        },
      ],
      certifications: ['Infosys Springboard Python & Backend Microservices'],
      recommendedRoles: ['Backend Developer Intern', 'Full Stack Developer Intern', 'Software Engineering Intern'],
    },
  },
  {
    id: 'tc-02-genai-rag',
    scenarioName: 'Test Case 2: Generative AI & RAG Pipeline Specialist',
    matchFocus: 'Generative AI & Project-Based Matching',
    targetDomain: 'Artificial Intelligence',
    candidateName: 'Riya Sharma',
    resumeSummary:
      'AI Engineer candidate with production RAG projects using vector databases (FAISS, ChromaDB), LLM orchestration, and FastAPI.',
    rawResumeText: `RIYA SHARMA | Hyderabad, India | riya.sharma.ai@gmail.com
SUMMARY: Final-year AI & Data Science undergraduate focused on Generative AI, Retrieval-Augmented Generation (RAG), semantic embeddings, and LLM evaluation pipelines.
SKILLS: Python, LLMs, RAG, Vector Databases, FAISS, ChromaDB, LangChain, Prompt Engineering, FastAPI, PyTorch, HuggingFace, APIs.
PROJECTS: Enterprise Policy RAG Copilot (Built semantic chunking + FAISS vector search + FastAPI backend achieving 93% grounded citation accuracy); Multi-Agent Resume Matcher (Python, embeddings, structured JSON evaluation).
EDUCATION: B.Tech in Artificial Intelligence & Machine Learning (2022 - 2026), CGPA: 9.1/10.`,
    expectedTopCategories: ['Artificial Intelligence'],
    parsedProfile: {
      candidateName: 'Riya Sharma',
      email: 'riya.sharma.ai@gmail.com',
      phone: '+91 98111 22334',
      location: 'Hyderabad, India',
      atsScore: 90,
      atsSummary: {
        strengths: ['Direct RAG & Vector DB terminology', 'Quantified grounding accuracy (93%)', 'Strong AI engineering focus'],
        improvements: ['Add cloud deployment experience (AWS/GCP)'],
        actionVerbCount: 11,
        quantifiedMetricsCount: 3,
        keywordDensityScore: 92,
      },
      executiveSummary:
        'AI & Machine Learning undergraduate specializing in Generative AI, Retrieval-Augmented Generation (RAG), dense vector embeddings, and grounded LLM systems.',
      skills: {
        technical: ['Python', 'LLMs', 'RAG', 'Vector Databases', 'Prompt Engineering', 'PyTorch', 'APIs'],
        toolsAndFrameworks: ['FAISS', 'ChromaDB', 'LangChain', 'FastAPI', 'HuggingFace'],
        softSkills: ['Research Synthesis', 'Analytical Rigor', 'Presentation'],
      },
      experience: [],
      education: [
        {
          degree: 'B.Tech — Artificial Intelligence & Machine Learning',
          institution: 'IIIT Hyderabad Affiliate College',
          duration: '2022 - 2026',
          grade: 'CGPA: 9.10 / 10',
        },
      ],
      projects: [
        {
          title: 'Enterprise Policy RAG Copilot',
          techStack: ['Python', 'FAISS', 'LangChain', 'FastAPI'],
          description: 'Semantic retrieval assistant with strict citation grounding and conversational memory.',
          impact: 'Achieved 93% retrieval precision across 400+ policy documents.',
        },
      ],
      certifications: ['DeepLearning.AI Generative AI with LLMs'],
      recommendedRoles: ['Generative AI & LLM Intern', 'AI/ML Research Intern'],
    },
  },
  {
    id: 'tc-03-data-science',
    scenarioName: 'Test Case 3: Data Science & Predictive ML Modeling',
    matchFocus: 'Data Science Internships',
    targetDomain: 'Data Science',
    candidateName: 'Kabir Verma',
    resumeSummary:
      'M.Sc Data Science student experienced in Scikit-Learn, XGBoost, Pandas, NumPy, statistical modeling, and churn prediction.',
    rawResumeText: `KABIR VERMA | Pune, India | kabir.verma.ds@gmail.com
SUMMARY: Data Science postgraduate experienced in supervised ML modeling, feature engineering, statistical hypothesis testing, and SQL data pipelines.
SKILLS: Python, Machine Learning, Scikit-Learn, XGBoost, Pandas, NumPy, SQL, Statistics, Matplotlib, Feature Engineering.
PROJECTS: Customer Churn Prediction Engine (Trained XGBoost & Random Forest classifiers on 120k SaaS records improving F1 to 0.87); Demand Forecasting Time-Series Pipeline.
EDUCATION: M.Sc in Data Science & Statistics, Pune University (2024 - 2026), 8.9 CGPA.`,
    expectedTopCategories: ['Data Science', 'Data Analytics'],
    parsedProfile: {
      candidateName: 'Kabir Verma',
      email: 'kabir.verma.ds@gmail.com',
      phone: '+91 97654 11220',
      location: 'Pune, India',
      atsScore: 86,
      atsSummary: {
        strengths: ['Strong statistical & ML library stack', 'Clear F1 score benchmark'],
        improvements: ['Include production model serving or Docker basics'],
        actionVerbCount: 9,
        quantifiedMetricsCount: 3,
        keywordDensityScore: 87,
      },
      executiveSummary:
        'Data Science postgraduate specializing in predictive machine learning, feature engineering, and statistical modeling with Python, Scikit-Learn, XGBoost, and SQL.',
      skills: {
        technical: ['Python', 'Machine Learning', 'Scikit-Learn', 'Pandas', 'NumPy', 'SQL', 'Statistics'],
        toolsAndFrameworks: ['XGBoost', 'Matplotlib', 'Jupyter', 'Git'],
        softSkills: ['Statistical Reasoning', 'Stakeholder Storytelling'],
      },
      experience: [],
      education: [
        {
          degree: 'M.Sc — Data Science & Statistics',
          institution: 'Savitribai Phule Pune University',
          duration: '2024 - 2026',
          grade: 'CGPA: 8.90 / 10',
        },
      ],
      projects: [
        {
          title: 'Customer Churn Prediction Engine',
          techStack: ['Python', 'XGBoost', 'Scikit-Learn', 'Pandas'],
          description: 'Feature engineering and gradient-boosted classification pipeline for SaaS retention.',
          impact: 'Improved F1 score to 0.87 across 120,000 customer records.',
        },
      ],
      certifications: ['IBM Data Science Professional Certificate'],
      recommendedRoles: ['Data Science & ML Intern', 'Data Analyst Intern'],
    },
  },
  {
    id: 'tc-04-fullstack-mern',
    scenarioName: 'Test Case 4: Full Stack & Frontend Web Engineering',
    matchFocus: 'Multiple-Skill Matching (React + Node.js + SQL)',
    targetDomain: 'Full Stack / Frontend',
    candidateName: 'Ananya Nair',
    resumeSummary:
      'B.Tech IT student building TypeScript, React, Next.js, Tailwind CSS, Node.js, and MongoDB/PostgreSQL web apps.',
    rawResumeText: `ANANYA NAIR | Kochi, India | ananya.nair.dev@gmail.com
SUMMARY: Full-stack web developer skilled in React, TypeScript, Next.js, Node.js, Tailwind CSS, and SQL/NoSQL databases.
SKILLS: JavaScript, TypeScript, React, Next.js, Node.js, HTML/CSS, Tailwind CSS, SQL, PostgreSQL, MongoDB, Git.
EXPERIENCE: Frontend Web Intern, PixelCraft Digital (3 months): Shipped responsive React dashboard components reducing UI render bottlenecks by 25%.
PROJECTS: Collaborative Kanban Workspace (React, TypeScript, Express, PostgreSQL); E-Commerce Storefront with Stripe-ready checkout.`,
    expectedTopCategories: ['Full Stack', 'Frontend'],
    parsedProfile: {
      candidateName: 'Ananya Nair',
      email: 'ananya.nair.dev@gmail.com',
      phone: '+91 98470 55443',
      location: 'Kochi, India',
      atsScore: 87,
      atsSummary: {
        strengths: ['End-to-end TypeScript stack', 'Prior frontend internship experience'],
        improvements: ['Highlight automated E2E testing (Playwright/Jest)'],
        actionVerbCount: 12,
        quantifiedMetricsCount: 2,
        keywordDensityScore: 89,
      },
      executiveSummary:
        'Full-stack software engineering student with internship experience delivering React, TypeScript, Node.js, and PostgreSQL web applications.',
      skills: {
        technical: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'HTML/CSS', 'SQL', 'PostgreSQL'],
        toolsAndFrameworks: ['Next.js', 'Tailwind CSS', 'MongoDB', 'Git'],
        softSkills: ['UI Craftsmanship', 'Cross-Functional Collaboration'],
      },
      experience: [
        {
          role: 'Frontend Web Intern',
          organization: 'PixelCraft Digital',
          duration: 'Dec 2025 - Feb 2026',
          location: 'Remote',
          highlights: ['Shipped accessible React dashboard modules reducing render latency by 25%.'],
        },
      ],
      education: [
        {
          degree: 'B.Tech — Information Technology',
          institution: 'Cochin University of Science & Technology',
          duration: '2022 - 2026',
          grade: 'CGPA: 8.65 / 10',
        },
      ],
      projects: [
        {
          title: 'Collaborative Kanban Workspace',
          techStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
          description: 'Real-time task planning board with role permissions and responsive layouts.',
        },
      ],
      certifications: ['Meta Front-End Developer Specialization'],
      recommendedRoles: ['Full Stack Developer Intern', 'Frontend Developer Intern'],
    },
  },
  {
    id: 'tc-05-education-nlp',
    scenarioName: 'Test Case 5: Education-Based Matching (M.Tech AI & NLP Thesis)',
    matchFocus: 'Education-Based & Deep Learning Research',
    targetDomain: 'Artificial Intelligence',
    candidateName: 'Siddharth Rao',
    resumeSummary:
      'M.Tech AI graduate researcher working on transformer fine-tuning, PyTorch, HuggingFace, and semantic document retrieval.',
    rawResumeText: `SIDDHARTH RAO | Bengaluru, India | siddharth.rao.ml@gmail.com
EDUCATION: M.Tech in Artificial Intelligence, NIT Surathkal (2024 - 2026), CGPA: 9.35/10. Thesis: Domain-Adapted Transformer Embeddings for Legal & Technical Retrieval.
SKILLS: Python, PyTorch, Deep Learning, NLP, Transformers, HuggingFace, Vector Search, CUDA, Research Writing.
PROJECTS: Biomedical Entity Extractor using RoBERTa fine-tuning; Dense Passage Retrieval benchmark suite.`,
    expectedTopCategories: ['Artificial Intelligence', 'Data Science'],
    parsedProfile: {
      candidateName: 'Siddharth Rao',
      email: 'siddharth.rao.ml@gmail.com',
      phone: '+91 99001 33445',
      location: 'Bengaluru, India',
      atsScore: 88,
      atsSummary: {
        strengths: ['M.Tech AI thesis directly aligns with research roles', 'Strong PyTorch & NLP stack'],
        improvements: ['Add API deployment experience if targeting product roles'],
        actionVerbCount: 8,
        quantifiedMetricsCount: 2,
        keywordDensityScore: 90,
      },
      executiveSummary:
        'M.Tech Artificial Intelligence researcher focused on transformer fine-tuning, NLP information extraction, and PyTorch deep learning systems.',
      skills: {
        technical: ['Python', 'PyTorch', 'Deep Learning', 'NLP', 'Transformers', 'Vector Search'],
        toolsAndFrameworks: ['HuggingFace', 'CUDA', 'Weights & Biases'],
        softSkills: ['Academic Research', 'Technical Writing'],
      },
      experience: [],
      education: [
        {
          degree: 'M.Tech — Artificial Intelligence',
          institution: 'NIT Surathkal',
          duration: '2024 - 2026',
          grade: 'CGPA: 9.35 / 10',
        },
      ],
      projects: [
        {
          title: 'Domain-Adapted Transformer Embeddings Thesis',
          techStack: ['PyTorch', 'HuggingFace', 'Transformers'],
          description: 'Fine-tuned bi-encoder retrieval models for technical document search.',
        },
      ],
      certifications: ['Stanford CS224N NLP Coursework'],
      recommendedRoles: ['AI/ML Research Intern', 'Generative AI & LLM Intern'],
    },
  },
  {
    id: 'tc-06-project-devops',
    scenarioName: 'Test Case 6: Project-Based Matching (Cloud & DevOps)',
    matchFocus: 'Project-Based Matching',
    targetDomain: 'Cloud & DevOps',
    candidateName: 'Vikram Patel',
    resumeSummary:
      'Self-taught DevOps builder with Terraform AWS IaC, Docker multi-stage containers, Kubernetes, and GitHub Actions CI/CD projects.',
    rawResumeText: `VIKRAM PATEL | Ahmedabad, India | vikram.cloudops@gmail.com
SUMMARY: Engineering student with extensive hands-on cloud infrastructure projects covering AWS, Docker, Kubernetes, Terraform, Linux, and CI/CD automation.
SKILLS: Docker, Kubernetes, AWS, Terraform, Linux, CI/CD, GitHub Actions, Networking, Bash, Python, Git.
PROJECTS: Zero-Downtime Microservices Cluster (Provisioned AWS EKS + VPC via Terraform, automated Docker builds with GitHub Actions, Prometheus/Grafana monitoring).`,
    expectedTopCategories: ['Cloud & DevOps'],
    parsedProfile: {
      candidateName: 'Vikram Patel',
      email: 'vikram.cloudops@gmail.com',
      phone: '+91 98250 77889',
      location: 'Ahmedabad, India',
      atsScore: 83,
      atsSummary: {
        strengths: ['End-to-end IaC & container tooling', 'Observability stack included'],
        improvements: ['Quantify deployment time savings or uptime metrics'],
        actionVerbCount: 9,
        quantifiedMetricsCount: 2,
        keywordDensityScore: 86,
      },
      executiveSummary:
        'Cloud & DevOps engineering student experienced in provisioning AWS infrastructure with Terraform, Docker, Kubernetes, and automated CI/CD pipelines.',
      skills: {
        technical: ['Docker', 'Linux', 'AWS', 'CI/CD', 'Networking', 'Python', 'Git'],
        toolsAndFrameworks: ['Kubernetes', 'Terraform', 'GitHub Actions', 'Bash', 'Prometheus'],
        softSkills: ['Incident Troubleshooting', 'Automation Mindset'],
      },
      experience: [],
      education: [
        {
          degree: 'B.Tech — Computer Engineering',
          institution: 'Nirma University',
          duration: '2022 - 2026',
          grade: 'CGPA: 8.10 / 10',
        },
      ],
      projects: [
        {
          title: 'Zero-Downtime Microservices Cluster on AWS EKS',
          techStack: ['Terraform', 'AWS', 'Kubernetes', 'Docker', 'GitHub Actions'],
          description: 'Automated multi-environment cloud cluster provisioning and monitoring.',
        },
      ],
      certifications: ['AWS Certified Cloud Practitioner'],
      recommendedRoles: ['Cloud & DevOps Engineer Intern', 'Cloud Solutions & AWS Intern'],
    },
  },
  {
    id: 'tc-07-experience-intern',
    scenarioName: 'Test Case 7: Experience-Based Matching (Prior Startup Intern)',
    matchFocus: 'Experience-Based Matching',
    targetDomain: 'Software Engineering / Backend',
    candidateName: 'Meera Iyer',
    resumeSummary:
      'Two prior software internships shipping production Python/Node APIs, SQL migrations, AWS Lambda, and CI testing.',
    rawResumeText: `MEERA IYER | Chennai, India | meera.iyer.swe@gmail.com
EXPERIENCE:
1) Backend Engineering Intern, FinStack Systems (Jun 2025 - Nov 2025): Designed idempotent payment webhook APIs in Python/FastAPI, PostgreSQL, and Redis; 99.95% SLA.
2) Software Intern, CloudBridge (Dec 2024 - Feb 2025): Built AWS Lambda ETL connectors and automated REST API integration tests.
SKILLS: Python, FastAPI, Node.js, PostgreSQL, SQL, AWS, Docker, Redis, REST APIs, Git.`,
    expectedTopCategories: ['Software Engineering', 'Cloud & DevOps'],
    parsedProfile: {
      candidateName: 'Meera Iyer',
      email: 'meera.iyer.swe@gmail.com',
      phone: '+91 98401 99887',
      location: 'Chennai, India',
      atsScore: 91,
      atsSummary: {
        strengths: ['9 months combined production internship experience', 'High-reliability webhook & API track record'],
        improvements: ['Add leadership or mentoring examples'],
        actionVerbCount: 15,
        quantifiedMetricsCount: 4,
        keywordDensityScore: 91,
      },
      executiveSummary:
        'Experienced software engineering intern with 9 months across two production internships building FastAPI, PostgreSQL, Redis, and AWS microservices.',
      skills: {
        technical: ['Python', 'FastAPI', 'Node.js', 'PostgreSQL', 'SQL', 'REST APIs', 'AWS', 'Docker'],
        toolsAndFrameworks: ['Redis', 'AWS Lambda', 'Git', 'Postman'],
        softSkills: ['Production Ownership', 'Code Review', 'Agile Delivery'],
      },
      experience: [
        {
          role: 'Backend Engineering Intern',
          organization: 'FinStack Systems',
          duration: 'Jun 2025 - Nov 2025',
          location: 'Chennai',
          highlights: ['Designed idempotent payment webhook APIs in Python/FastAPI with 99.95% SLA.'],
        },
        {
          role: 'Software Intern',
          organization: 'CloudBridge',
          duration: 'Dec 2024 - Feb 2025',
          location: 'Remote',
          highlights: ['Built AWS Lambda ETL connectors and automated REST API tests.'],
        },
      ],
      education: [
        {
          degree: 'B.E. — Computer Science & Engineering',
          institution: 'Anna University',
          duration: '2022 - 2026',
          grade: 'CGPA: 8.92 / 10',
        },
      ],
      projects: [],
      certifications: ['AWS Developer Associate (In Progress)'],
      recommendedRoles: ['Backend Developer Intern', 'Cloud Solutions & AWS Intern'],
    },
  },
  {
    id: 'tc-08-data-analytics',
    scenarioName: 'Test Case 8: Multi-Skill Data Analytics & BI Reporting',
    matchFocus: 'Data Analytics & Business Intelligence',
    targetDomain: 'Data Analytics',
    candidateName: 'Neha Kulkarni',
    resumeSummary:
      'Analytics student skilled in advanced SQL, Power BI, Tableau, Python Pandas, Excel modeling, and A/B test analysis.',
    rawResumeText: `NEHA KULKARNI | Pune, India | neha.kulkarni.bi@gmail.com
SUMMARY: Data Analytics graduate skilled in translating raw transactional tables into executive Power BI dashboards and SQL cohort metrics.
SKILLS: SQL, Python, Pandas, Power BI, Tableau, Excel, Data Analysis, Data Visualization, Statistics, A/B Testing.
PROJECTS: SaaS Revenue & Funnel Analytics Dashboard (PostgreSQL CTEs + Power BI tracking MRR, CAC, and 30-day retention); Retail Sales Cohort Explorer.`,
    expectedTopCategories: ['Data Analytics', 'Data Science'],
    parsedProfile: {
      candidateName: 'Neha Kulkarni',
      email: 'neha.kulkarni.bi@gmail.com',
      phone: '+91 98220 44332',
      location: 'Pune, India',
      atsScore: 85,
      atsSummary: {
        strengths: ['Strong SQL + BI visualization pairing', 'Business KPI fluency (MRR, CAC, retention)'],
        improvements: ['Include automated Python ETL scheduling experience'],
        actionVerbCount: 10,
        quantifiedMetricsCount: 3,
        keywordDensityScore: 86,
      },
      executiveSummary:
        'Analytical data graduate specializing in SQL querying, Power BI & Tableau dashboarding, and Python-based product funnel analysis.',
      skills: {
        technical: ['SQL', 'Python', 'Data Analysis', 'Data Visualization', 'Statistics'],
        toolsAndFrameworks: ['Power BI', 'Tableau', 'Excel', 'Pandas'],
        softSkills: ['Business Acumen', 'Executive Reporting'],
      },
      experience: [],
      education: [
        {
          degree: 'B.Sc — Data Science & Business Analytics',
          institution: 'Symbiosis Institute of Computer Studies',
          duration: '2023 - 2026',
          grade: 'CGPA: 8.75 / 10',
        },
      ],
      projects: [
        {
          title: 'SaaS Revenue & Funnel Analytics Dashboard',
          techStack: ['SQL', 'Power BI', 'Python'],
          description: 'Built PostgreSQL cohort views and automated Power BI KPI executive report.',
        },
      ],
      certifications: ['Microsoft Power BI Data Analyst Associate'],
      recommendedRoles: ['Data Analyst Intern', 'Data Science & ML Intern'],
    },
  },
];
