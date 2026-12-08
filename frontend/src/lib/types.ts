export interface Job {
  _id: string;
  title: string;
  company: string;
  category?: string;
  deadline?: string;
  isOpen: boolean;
  vacancy: number;
  age: string;
  gender: string;
  location: string;
  jobLocation: string;
  salary: string;
  experience: string;
  employmentStatus: string;
  requirements: string;
  responsibilities: string;
  companyInfo: string;
  createdAt: string;
  applicationCount?: number;
  matchScore?: number;
}

export type Status = "pending" | "reviewed" | "accepted" | "rejected";

export interface Match {
  score: number;
  requirements: { text: string; status: "met" | "partial" | "gap"; evidence: string | null }[];
  matchedSkills: string[];
  missingSkills: string[];
}

export interface MyApplication {
  _id: string;
  status: Status;
  appliedAt: string;
  job: Job | null;
}

export interface Application {
  _id: string;
  status: Status;
  appliedAt: string;
  matchScore: number | null;
  jobId: Job;
  userId: { _id: string; firstName: string; lastName: string; email: string };
}

export interface Cv {
  fileName: string;
  skills: string[];
  text: string;
  updatedAt: string;
}

export const CATEGORIES = [
  "IT & Software", "Data & Analytics", "Design & Creative", "Marketing & Sales", "Accounting & Finance",
  "Customer Service", "HR & Administration", "Garments & Textile", "Engineering", "Education & Training",
  "Healthcare", "Other",
];

export const JOB_TYPES = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
];
