// ============================================================================
// ALL TEXT LIVES HERE. Edit this file; you rarely need to touch the rest.
// Tip: keep phone number and home address OUT of a public portfolio.
// ============================================================================
export const profile = {
  name: "Gerald Darwin Lariosa",
  role: "Full Stack Developer",
  eyebrow: "Hi, I'm",
  tagline: "I build web apps, APIs, and data pipelines. I enjoy untangling deep workflows, spotting what's missing before it breaks, and weighing trade-offs to find the cleanest fix.",
  location: "Metro Manila, Philippines",
  email: "geralddarwindagatan11@gmail.com",
  github: "Darwin575",
  resume: "Resume.html",            // e.g. "resume.pdf" (put the PDF next to index.html). Leave "" to hide the button.
  terminal: [            // [command, output] lines typed in the hero
    ["whoami", "gerald-darwin-lariosa"],
    ["stack", "Python · Rust · TypeScript · Elasticsearch · Docker"],
    ["status", "open to work"],
  ],
};

export const skills = [
  { group: "Languages", items: ["Python", "Rust", "TypeScript", "JavaScript", "PHP", "SQL", "C#"] },
  { group: "Web", items: ["React", "Next.js", "FastAPI", "Django REST", "Rocket", "NestJS", "Tailwind CSS", "jQuery", "Bootstrap", "LESS"] },
  { group: "Desktop", items: ["Electron", "Windows Form"] },
  { group: "Data", items: ["PostgreSQL", "MySQL", "MongoDB", "Elasticsearch", "Pandas"] },
  { group: "AI & Vision", items: ["Gemini API", "Pydantic", "YOLO (Ultralytics)", "OpenCV", "Playwright"] },
  { group: "Cloud & Hosting", items: ["Cloudflare Pages", "Vercel", "Render", "Supabase", "Firebase"] },
  { group: "Tools", items: ["Docker", "Git", "Linux", "Postman", "Celery"] },
];

export const projects = [
  {
    title: "AI-Powered Intelligence Scraper", tag: "LLM · automation", category: "AI",
    desc: "A web scraper that extracts remote job listings with Playwright and uses Google Gemini to transform unstructured page content into structured job data.",
    stack: ["Python", "Playwright", "Chromium", "Google Gemini", "Pydantic", "Markdownify", "asyncio"],
    links: [{ label: "Notebook", url: "https://github.com/Darwin575/data_engineering_projects/blob/main/scraper.ipynb" }],
  },
  {
    title: "Motorcycle Rider, Helmet, and License Plate Detection with YOLO", tag: "computer vision", category: "AI",
    desc: "An end-to-end computer vision pipeline using YOLO11 to detect riders, license plates, and helmet compliance, enhanced with custom Albumentations preprocessing to improve generalization.",
    stack: ["YOLO11", "PyTorch", "Roboflow", "Albumentations", "OpenCV"],
    links: [{ label: "Notebook", url: "https://github.com/Darwin575/CV_projects/blob/main/Helmet_Detection.ipynb" }],
  },  
  {
    title: "Ambagan — GCash / Maya / Bank Split Calculator",
    tag: "fintech tool",
    category: "Full stack",
    desc: "Bill splitter for Filipino group chats: upload your QR once and it generates a personal QR Ph code per person with their exact amount pre-filled, plus a live paid checklist on one short link. Payers enter their ref no. and mark themselves paid, with ₱10 InstaPay fee warnings for GCash/Maya senders. Built and deployed entirely from a mobile phone.",
    stack: ["JavaScript", "Cloudflare Pages", "Pages Functions", "Cloudflare D1", "QR Ph / EMVCo", "jsQR"],
    links: [
      {
        label: "Live Demo",
        url: "https://ambagan.pages.dev",
      },
      {
        label: "GitHub",
        url: "https://github.com/Darwin575/ambagan",
      },
    ],
  },
  {
    title: "Dental Lab Intake & Case Tracking Demo",
    tag: "B2B prototype",
    category: "Full stack",
    desc: "Mobile-first B2B web prototype for dental laboratory case submission, guest reference tracking, and role-gated Firestore review flows with a phased roadmap for clinic accounts and digital Rx.",
    stack: ["JavaScript", "Firebase Auth", "Firestore", "HTML", "CSS", "GitHub Pages"],
    links: [
      {
        label: "Live Demo",
        url: "https://darwin575.github.io/dental-lab-landing-demo/index.html",
      },
      {
        label: "GitHub",
        url: "https://github.com/Darwin575/dental-lab-landing-demo",
      },
    ],
  },
  {
    title: "Document Tracking System", tag: "undergraduate thesis", category: "Full stack",
    desc: "Secure document tracking and routing system with PDF annotation, digital signatures, QR-based tracking, and OTP authentication.",
    stack: ["PHP", "MySQL", "JavaScript", "jQuery", "Bootstrap", "LESS", "PDF.js", "TCPDF", "PHPMailer"],
    links: [{ label: "GitHub", url: "https://github.com/Darwin575/DTS" }],
  },
  {
    title: "Expense Tracker EMC", tag: "full stack", category: "Full stack",
    desc: "Full-stack expense tracker for managing expenses, budgets, recurring payments, and spending insights.",
    stack: ["Next.js", "Django REST Framework", "PostgreSQL", "TypeScript", "TanStack Query", "Tailwind CSS", "Docker"],
    links: [
      { label: "Live Demo", url: "https://expense-tracker-emc.vercel.app" },
      { label: "GitHub", url: "https://github.com/Darwin575/expense-tracker-emc" },
    ],
  },
  {
    title: "Chatsky", tag: "real time", category: "Full stack",
    desc: "Anonymous real-time chat with live messaging, reply context, and image sharing.",
    stack: ["Next.js", "NestJS", "Socket.IO", "PostgreSQL", "TypeORM", "Tailwind CSS", "Framer Motion"],
    links: [{ label: "GitHub", url: "https://github.com/Darwin575/chatsky" }],
  },
];

export const experience = [
  {
    title: "Web Developer", org: "CyTech International", orgUrl: "https://www.cytechint.com/", meta: "Sept 2025 – Apr 2026",
    bullets: [
       "Owned full stack features from API to screen on weekly releases, solo or paired with one other developer: Python and Rust APIs plus the React and Next.js interfaces, with manager code review before each merge.",
       "Replaced 7 separate API calls on every page load of a live view with a consolidated endpoint, so it stayed fast and fully live without relying on caching. Flagged missing API contracts early or built the endpoint myself.",
       "Built Elasticsearch 8 queries and scheduled jobs that compare our records with external provider data, close stale entries, and backfill missing history.",
       "Traced a silent data loss, some customers' records missing from reports, to inconsistent naming patterns across sources and fixed it at the root. Tested edge cases before merging and watched each release after deploy.",
    ],
  },
  {
    title: "Computer Science Intern", org: "BJMP Region 10", meta: "",
    bullets: ["Improved an internal Learning Management System with Google Apps Script."],
  },
  {
    title: "B.S. Computer Science", org: "University of Science and Technology of Southern Philippines, Alubijid", orgUrl: "https://www.ustp.edu.ph/alubijid/", meta: "2025",
    bullets: ["Scholar / Dean's List, 5 terms."],
  },
];
