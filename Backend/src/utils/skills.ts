// Canonical name -> pattern. Words that are also ordinary English (React, Excel, Spring) are case-sensitive.
const SKILLS: [string, RegExp][] = (
    [
        ["JavaScript", "javascript|es6", "i"], ["TypeScript", "typescript", "i"], ["Python", "python", "i"],
        ["Java", "java", "i"], ["C++", "c\\+\\+", "i"], ["C#", "c#", "i"], [".NET", "\\.net|asp\\.net|dotnet", "i"],
        ["PHP", "php", "i"], ["Laravel", "laravel", "i"], ["Ruby", "ruby", "i"], ["Golang", "golang", "i"],
        ["Kotlin", "kotlin", "i"], ["Swift", "Swift", ""], ["Flutter", "flutter", "i"], ["Android", "android", "i"],
        ["iOS", "iOS", ""], ["React", "React(?:\\.?js)?|reactjs|react\\.js|REACT", ""], ["React Native", "react native", "i"],
        ["Next.js", "next\\.?js", "i"], ["Vue", "vue(?:\\.?js)?", "i"], ["Angular", "angular(?:js)?", "i"],
        ["Node.js", "node\\.?\\s?js", "i"], ["Express", "Express(?:\\.?js)?|express\\.?js", ""], ["Django", "django", "i"],
        ["Flask", "Flask", ""], ["Spring Boot", "spring boot", "i"], ["HTML", "html5?", "i"], ["CSS", "css3?", "i"],
        ["Tailwind CSS", "tailwind", "i"], ["Bootstrap", "Bootstrap", ""], ["WordPress", "wordpress", "i"],
        ["SQL", "sql", "i"], ["MySQL", "mysql", "i"], ["PostgreSQL", "postgres(?:ql)?", "i"], ["MongoDB", "mongo\\s?db", "i"],
        ["Redis", "redis", "i"], ["Oracle", "Oracle", ""], ["Firebase", "firebase", "i"], ["GraphQL", "graphql", "i"],
        ["REST APIs", "rest(?:ful)?\\s?apis?", "i"], ["AWS", "AWS|Amazon Web Services", ""], ["Azure", "azure", "i"],
        ["Google Cloud", "gcp|google cloud", "i"], ["Docker", "docker", "i"], ["Kubernetes", "kubernetes|k8s", "i"],
        ["CI/CD", "ci\\s?/\\s?cd", "i"], ["Git", "git|github|gitlab", "i"], ["Linux", "linux|ubuntu", "i"],
        ["Machine Learning", "machine learning", "i"], ["Deep Learning", "deep learning", "i"], ["NLP", "NLP|natural language processing", ""],
        ["TensorFlow", "tensorflow", "i"], ["PyTorch", "pytorch", "i"], ["Data Analysis", "data analysis|data analytics", "i"],
        ["Power BI", "power\\s?bi", "i"], ["Tableau", "tableau", "i"], ["Excel", "Excel|MS[- ]excel", ""],
        ["Figma", "figma", "i"], ["Photoshop", "photoshop", "i"], ["Illustrator", "Illustrator", ""], ["UI/UX", "ui\\s?/\\s?ux|user experience", "i"],
        ["SEO", "SEO|search engine optimi[sz]ation", ""], ["Digital Marketing", "digital marketing", "i"], ["Content Writing", "content writing|copywriting", "i"],
        ["Social Media", "social media", "i"], ["Google Analytics", "google analytics", "i"], ["Accounting", "accounting|accountancy", "i"],
        ["Tally", "Tally", ""], ["QuickBooks", "quickbooks", "i"], ["VAT & Tax", "vat|taxation", "i"], ["Auditing", "audit(?:ing)?", "i"],
        ["Financial Reporting", "financial (?:reporting|statements?)", "i"], ["Payroll", "payroll", "i"], ["Recruitment", "recruitment|talent acquisition", "i"],
        ["Sales", "sales (?:experience|executive|manage(?:r|ment)|representative|officer|targets?|teams?|strategy|skills)|(?:direct|field|retail|corporate|b2b) sales", "i"], ["CRM", "CRM", ""], ["Customer Service", "customer (?:service|support|care)", "i"],
        ["Project Management", "project management", "i"], ["Agile", "agile|scrum", "i"], ["Supply Chain", "supply chain", "i"],
        ["Merchandising", "merchandising", "i"], ["AutoCAD", "autocad", "i"], ["SAP", "SAP", ""],
        ["Software Testing", "software testing|quality assurance|selenium", "i"], ["Cybersecurity", "cyber\\s?security", "i"], ["Networking", "ccna|computer network(?:s|ing)", "i"],
    ] as [string, string, string][]
).map(([name, pattern, flags]) => [name, new RegExp(`(?<![A-Za-z0-9+#])(?:${pattern})(?![A-Za-z0-9+#])`, flags)]);

export const extractSkills = (text: string): string[] =>
    SKILLS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
