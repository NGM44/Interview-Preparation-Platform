/**
 * Degree courses from futurense.com and their subjects, for the Curriculum page and the enrolled banner.
 * Names and subjects were copied from each course's page (`url`) on 27 December 2026.
 * To add a course, add an entry here. Its slug is saved in the browser of everyone who picks it, so don't rename one.
 */
export type Course = {
  slug: string;
  level: "Engineering and B.Sc" | "M.Tech";
  name: string;
  institute: string;
  duration: string;
  mode: string;
  url: string;
  /** Semesters or years, titled "Semester 1" or "Year 1: ...". The Curriculum page finds Year 1 by these titles. A course whose page has one plain list has one part without a title. */
  parts: { title?: string; subjects: string[] }[];
  note?: string;
};

export const courses: Course[] = [
  {
    slug: "btech-ai",
    level: "Engineering and B.Sc",
    name: "AI-Native B.Tech",
    institute: "Futurense School of AI, at LPU and S-VYASA",
    duration: "4 years",
    mode: "On campus",
    url: "https://www.futurense.com/futurense-school-of-ai",
    parts: [
      { title: "Year 1: AI Foundations & Core Tech", subjects: ["Python", "Git", "APIs", "Data Structure", "SQL", "HTML", "CSS", "AWS"] },
      { title: "Year 2: AI Engineering in Action", subjects: ["LangChain", "GenAI", "Prompt Engineering", "React", "Flask", "Firebase", "GitHub"] },
      { title: "Year 3: Agentic AI & Systems Thinking", subjects: ["RAG", "Vector DBs", "Agents", "Python", "Docker", "LLM Ops", "API Deployment"] },
      { title: "Year 4: Capstones, Careers & Global Pathways", subjects: ["Capstone", "Internships", "Research Collabs", "Career Readiness"] },
    ],
    note: "Futurense lists what each year covers, not the university's full subject list.",
  },
  {
    slug: "bsc-applied-ai-data-science",
    level: "Engineering and B.Sc",
    name: "B.S/B.Sc in Applied AI & Data Science",
    institute: "IIT Jodhpur",
    duration: "1 to 4 years",
    mode: "Online",
    url: "https://www.futurense.com/iit-jodhpur/bachelor-of-science",
    parts: [
      { title: "Semester 1", subjects: ["Linear Algebra and Numerical Analysis", "Foundations of Statistics and Probability", "Algorithmic Thinking and Its Applications", "Basics of Data Analytics"] },
      { title: "Semester 2", subjects: ["Numerical Optimization", "Foundations of AI", "Visualization and Storytelling with Data", "Pattern Recognition Principles"] },
      // The page prints the second one as "Foundations of Machine LearningStatistics and Probability".
      { title: "Semester 3", subjects: ["Generative AI Tools", "Foundations of Machine Learning", "AI Programming", "Generative AI"] },
      { title: "Semester 4", subjects: ["Machine Learning Applications", "Basics of Data Mining", "Foundations of Data Engineering", "Tools for Data Science"] },
      { title: "Semester 5", subjects: ["Machine Learning 2 (Deep Learning)", "Foundations of NLP", "Computer Vision", "Data Security and Ethics"] },
      { title: "Semester 6", subjects: ["Machine Learning Applications (Domain based use cases)", "LLM and Prompt Engineering", "Reinforcement Learning", "Conversational AI"] },
      { title: "Semester 7, Applied AI track", subjects: ["Project Management Principles", "Software Engineering", "Design Thinking and Complex Problem Solving", "Live Project - Initiation"] },
      { title: "Semester 8, Applied AI track", subjects: ["Live Project - Applied AI Capstone Work Product"] },
      { title: "Semester 7, Research track", subjects: ["Probability and Statistics", "Linear Algebra", "Calculus and Optimization", "Programming, Data Structures and Algorithms"] },
      { title: "Semester 8, Research track", subjects: ["Database Management and Warehousing", "Machine Learning", "Artificial Intelligence (AI)", "Thesis"] },
    ],
    note: "You get a certificate after year 1, a diploma after year 2, the B.Sc after year 3 and the B.S after year 4.",
  },
  {
    slug: "mtech-ai",
    level: "M.Tech",
    name: "PG Diploma and Executive M.Tech in Artificial Intelligence (AI)",
    institute: "IIT Jodhpur",
    duration: "12 months, and 1 more year for the M.Tech",
    mode: "Weekends, online",
    url: "https://www.futurense.com/iit-jodhpur/mtech-ai",
    parts: [
      {
        subjects: [
          "Machine Learning", "Artificial Intelligence", "Optimization for Data Science", "Advanced Data Structures and Algorithms", "MLOps", "Deep Learning", "DLOps",
          "Program Elective 1", "Intellectual Property", "Technical Communication", "Advanced Artificial Intelligence / Autonomous Systems", "Program Elective 2", "Program Elective 3",
          "Ethics and Professional Life", "Foundations of Computer Vision and NLP", "Innovation and IP Management", "GPU Programming", "Digital Image Analysis", "Data Analytics",
          "Foundation Models and Generative AI", "Natural Language Understanding",
        ],
      },
    ],
    note: "The M.Tech year is not automatic. IIT Jodhpur decides who moves on to it after the PG Diploma.",
  },
  {
    slug: "mtech-data-engineering",
    level: "M.Tech",
    name: "PG Diploma and Executive M.Tech in Data Engineering & Agentic AI",
    institute: "IIT Jodhpur",
    duration: "12 months, and 1 more year for the M.Tech",
    mode: "Weekends, online",
    url: "https://www.futurense.com/iit-jodhpur/pg-diploma-mtech-data-engineering",
    parts: [
      {
        subjects: [
          "Algorithms for Big Data", "Prompt Engineering", "Software and Data Engineering", "Social Network Analytics", "Applied Mathematics and Statistics", "Machine Learning", "Artificial Intelligence",
          "Foundation Models and Generative AI", "Distributed Databases", "Machine Learning with Big Data", "ML-DL-Ops", "Databases and SQL Programming", "Virtualization and Cloud Computing",
          "Financial Engineering", "Introduction to Blockchain", "Computer Vision", "Advanced Artificial Intelligence", "Operations Management", "Advanced Machine Learning",
          "Learning on Graphs and its Applications", "Autonomous Systems", "Advanced Data Engineering with Cloud", "Natural Language Understanding", "Graph Theory and Applications", "Data Mining and Warehousing",
        ],
      },
    ],
    note: "The M.Tech year is not automatic. IIT Jodhpur decides who moves on to it after the PG Diploma.",
  },
  {
    slug: "mtech-generative-ai-data-science",
    level: "M.Tech",
    name: "M.Tech in Generative AI & Data Science (Executive)",
    institute: "IIT Jammu",
    duration: "24 months",
    mode: "Weekends, online",
    url: "https://www.futurense.com/iit-jammu/mtech-in-generative-ai-data-science-executive",
    parts: [
      { title: "Semester 1", subjects: ["Programming for AI and Data Science", "Data Analytics for AI", "Foundation for ML and Deep Learning", "AI and Computational Intelligence"] },
      { title: "Semester 2", subjects: ["Pattern Recognition and Fuzzy Logic", "NLP for Deep Learning", "Computer Vision for Deep Learning", "Elective 1"] },
      { title: "Semester 3", subjects: ["Electives 2, 3 and 4", "Project or Dissertation I"] },
      { title: "Semester 4", subjects: ["Project or Dissertation II", "SWAYAM elective", "Electives 5 and 6 (Project mode)"] },
    ],
    note: "Electives come from five tracks: Production AI, Data Engineering, Specialized AI, Theory & Optimization, and Emerging Tech.",
  },
  {
    slug: "mtech-vlsi-design",
    level: "M.Tech",
    name: "M.Tech in VLSI Design (Executive)",
    institute: "IIT Jammu",
    duration: "24 months",
    mode: "Weekends, online",
    url: "https://www.futurense.com/iit-jammu/mtech-in-vlsi-design",
    parts: [
      { title: "Semester 1", subjects: ["CMOS Digital Integrated Circuits", "Advanced Digital System Design", "Solid State Devices", "VLSI Technology", "Software Tools", "Digital System Design Lab", "Microelectronics Simulation Lab"] },
      { title: "Semester 2", subjects: ["Analog Integrated Circuit Design", "ASIC Design Flow", "Minor Project", "Elective I", "VLSI Circuit Design Lab", "Technical Writing and Communication Skills"] },
      { title: "Semester 3", subjects: ["Elective II", "Elective III", "Dissertation I"] },
      { title: "Semester 4", subjects: ["Elective IV", "Dissertation II"] },
    ],
    note: "Electives are chosen from a list of 17 on the course page. Time on campus is mandatory in year 1.",
  },
];

export const courseLevels = [...new Set(courses.map((c) => c.level))];
export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);
