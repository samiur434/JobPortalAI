import express, { Response } from "express";
import axios from "axios";
import Job from "../models/Job";
import Embedding from "../models/Embedding";
import AppliedJob from "../models/AppliedJob";
import { AuthRequest, candidateOnly, employerOnly } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { matchCvToJob } from "../services/matching";
import { buildJobProfile, findOpenJobs, getCvProfile, getCvProfiles, getJobProfiles, openJobsFilter } from "../services/profiles";
import { summarizeMatch } from "../services/llm";
import { searchJobs } from "../services/search";
import { presentJob } from "../utils/presentJob";

const router = express.Router();

const EDITABLE = [
    "title", "category", "deadline", "vacancy", "age", "gender", "location", "salary", "experience",
    "employmentStatus", "jobLocation", "requirements", "responsibilities", "companyInfo",
] as const;
const REQUIRED = [
    "title", "vacancy", "location", "salary", "experience", "employmentStatus", "jobLocation",
    "requirements", "responsibilities", "companyInfo",
] as const;

/** Reads the job form. Returns a message when something required is empty. */
const readJobForm = (body: any): { fields: Record<string, any> } | { error: string } => {
    const fields: Record<string, any> = {};
    for (const key of EDITABLE) if (body?.[key] !== undefined && body[key] !== "") fields[key] = body[key];
    const missing = REQUIRED.filter((key) => !String(fields[key] ?? "").trim());
    if (missing.length) return { error: `Please fill in: ${missing.join(", ")}` };
    return { fields };
};

/** Refreshes matching data. A failure is logged, not fatal: the profile is rebuilt on next use. */
const refreshJobProfile = async (job: any) => {
    try {
        await buildJobProfile(job);
    } catch (err) {
        console.error("[AI] Job saved without matching data:", (err as Error).message);
        await Embedding.deleteMany({ jobId: job._id });
    }
};

// ---------- Public ----------

router.get("/all", async (_req, res) => {
    res.json({ jobs: (await findOpenJobs()).map(presentJob) });
});

router.get("/search", rateLimit(40, 60_000), async (req, res) => {
    const q = String(req.query.q || "").trim().slice(0, 200);
    if (!q) return res.json({ jobs: (await findOpenJobs()).map(presentJob), mode: "keyword" });
    const { results, mode } = await searchJobs(q);
    res.json({ jobs: results.map((r) => presentJob(r.job)), mode });
});

// ---------- Candidate ----------

/** Open jobs ranked against the candidate's CV. */
router.get("/recommended", candidateOnly, async (req: AuthRequest, res: Response) => {
    const cv = await getCvProfile(req.user.userId);
    if (!cv) return res.json({ hasCv: false, jobs: [] });

    const jobs = await findOpenJobs();
    const profiles = await getJobProfiles(jobs);
    const ranked = jobs
        .flatMap((job) => {
            const profile = profiles.get(String(job._id));
            return profile ? [{ ...presentJob(job), matchScore: matchCvToJob(profile, cv).score }] : [];
        })
        .sort((a, b) => b.matchScore - a.matchScore);
    res.json({ hasCv: true, jobs: ranked });
});

router.get("/my-applications", candidateOnly, async (req: AuthRequest, res: Response) => {
    const applications = await AppliedJob.find({ userId: req.user.userId })
        .select("jobId status appliedAt updatedAt")
        .populate({ path: "jobId", populate: { path: "employeeId", select: "companyName" } })
        .sort({ appliedAt: -1 })
        .lean();
    res.json({ applications: applications.map(({ jobId, ...a }) => ({ ...a, job: jobId ? presentJob(jobId) : null })) });
});

router.post("/apply", candidateOnly, async (req: AuthRequest, res: Response) => {
    const jobId = String(req.body?.jobId || "");
    const userId = req.user.userId;
    if (!jobId) return res.status(400).json({ message: "Job ID is required" });

    const job = await Job.findOne({ _id: jobId, ...openJobsFilter() });
    if (!job) return res.status(404).json({ message: "This job is no longer accepting applications" });

    try {
        const application = await AppliedJob.create({ jobId, userId, employeeId: job.employeeId });
        res.status(201).json({ message: "Application submitted successfully", applicationId: application._id });
    } catch (err: any) {
        if (err.code === 11000) return res.status(409).json({ message: "You have already applied for this job" });
        throw err;
    }
});

router.get("/check-applied/:jobId", candidateOnly, async (req: AuthRequest, res: Response) => {
    const application = await AppliedJob.exists({ jobId: req.params.jobId, userId: req.user.userId } as any);
    res.json({ hasApplied: !!application });
});

/** How the candidate's own CV compares with one job. */
router.get("/:id/match", candidateOnly, async (req: AuthRequest, res: Response) => {
    const [job, cv] = await Promise.all([Job.findById(req.params.id).lean(), getCvProfile(req.user.userId)]);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (!cv) return res.json({ hasCv: false, match: null });
    const profile = (await getJobProfiles([job])).get(String(job._id));
    res.json({ hasCv: true, match: profile ? matchCvToJob(profile, cv) : null });
});

// ---------- Employer ----------

router.post("/post", employerOnly, async (req: AuthRequest, res: Response) => {
    const form = readJobForm(req.body);
    if ("error" in form) return res.status(400).json({ message: form.error });
    const published = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const job = await new Job({ ...form.fields, published, employeeId: req.user.employeeId }).save();
    await refreshJobProfile(job);
    res.status(201).json({ message: "Job posted successfully", jobId: job._id });
});

router.get("/my-jobs", employerOnly, async (req: AuthRequest, res: Response) => {
    const jobs = await Job.find({ employeeId: req.user.employeeId }).populate("employeeId", "companyName").sort({ createdAt: -1 }).lean();
    const applications = await AppliedJob.find({ jobId: { $in: jobs.map((j) => j._id) } }).select("jobId").lean();
    const counts = new Map<string, number>();
    for (const a of applications) counts.set(String(a.jobId), (counts.get(String(a.jobId)) || 0) + 1);
    res.json({ jobs: jobs.map((job) => ({ ...presentJob(job), applicationCount: counts.get(String(job._id)) || 0 })) });
});

router.get("/applications", employerOnly, async (req: AuthRequest, res: Response) => {
    const applications = await AppliedJob.find({ employeeId: req.user.employeeId })
        .select("-aiSummary")
        .populate({ path: "jobId", populate: { path: "employeeId", select: "companyName" } })
        .populate("userId", "firstName lastName email")
        .sort({ appliedAt: -1 })
        .lean();

    // Skip applications whose job or candidate was deleted
    const valid = applications.filter((a) => a.jobId && a.userId) as any[];
    const jobs = [...new Map(valid.map((a) => [String(a.jobId._id), a.jobId])).values()];
    const [jobProfiles, cvProfiles] = await Promise.all([getJobProfiles(jobs), getCvProfiles(valid.map((a) => a.userId._id))]);

    res.json({
        applications: valid.map((a) => {
            const job = jobProfiles.get(String(a.jobId._id));
            const cv = cvProfiles.get(String(a.userId._id));
            return { ...a, jobId: presentJob(a.jobId), matchScore: job && cv ? matchCvToJob(job, cv).score : null };
        }),
    });
});

router.put("/application/:applicationId/status", employerOnly, async (req: AuthRequest, res: Response) => {
    const { status } = req.body || {};
    if (!["pending", "reviewed", "accepted", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
    }
    const application = await AppliedJob.findById(req.params.applicationId).select("-aiSummary");
    if (!application) return res.status(404).json({ message: "Application not found" });
    if (String(application.employeeId) !== req.user.employeeId) return res.status(403).json({ message: "Unauthorized" });

    const changed = application.status !== status;
    application.status = status;
    await application.save();

    // Only on a real change, so a repeated click does not email the candidate twice
    if (changed && ["accepted", "rejected"].includes(status)) void notifyCandidate(application._id, status);

    res.json({ message: "Application status updated", application });
});

/** Tells n8n about a decision so it can email the candidate. */
async function notifyCandidate(applicationId: unknown, status: string) {
    const url = process.env.N8N_WEBHOOK_URL;
    if (!url) return;
    try {
        const application: any = await AppliedJob.findById(applicationId).populate("jobId").populate("userId").lean();
        const { jobId: job, userId: user } = application || {};
        if (!job || !user) return;
        await axios.post(
            url,
            {
                applicationId,
                status,
                candidateName: `${user.firstName} ${user.lastName}`,
                candidateEmail: user.email,
                jobTitle: job.title,
                jobDetails: job.requirements.substring(0, 100),
                location: job.location,
                salary: job.salary,
            },
            { timeout: 10_000 }
        );
    } catch (err) {
        console.error("[Notification] n8n webhook failed:", (err as Error).message);
    }
}

/** Match score, evidence for each requirement, and an AI summary for one application. */
router.get("/application/:applicationId/analysis", employerOnly, async (req: AuthRequest, res: Response) => {
    const application: any = await AppliedJob.findById(req.params.applicationId)
        .populate({ path: "jobId", populate: { path: "employeeId", select: "companyName" } })
        .populate("userId", "firstName lastName email countryCode phoneNumber")
        .lean();
    if (!application) return res.status(404).json({ message: "Application not found" });
    if (String(application.employeeId) !== req.user.employeeId) return res.status(403).json({ message: "Unauthorized" });
    const { jobId: job, userId: user } = application;
    if (!job || !user) return res.status(404).json({ message: "The job or candidate no longer exists" });

    const [jobProfile, cv] = await Promise.all([
        getJobProfiles([job]).then((m) => m.get(String(job._id))),
        getCvProfile(user._id),
    ]);
    const match = jobProfile && cv ? matchCvToJob(jobProfile, cv) : null;

    let summary: { text: string; model: string | null } | null = null;
    if (match && jobProfile && cv) {
        // Reuse the stored summary until the CV or the job changes
        const key = `${+new Date(jobProfile.updatedAt)}-${+new Date(cv.updatedAt)}`;
        if (application.aiSummary?.key === key) {
            summary = { text: application.aiSummary.text, model: application.aiSummary.model };
        } else {
            summary = await summarizeMatch(job.title || "this role", match);
            if (summary.model) await AppliedJob.updateOne({ _id: application._id }, { $set: { aiSummary: { ...summary, key } } });
        }
    }

    res.json({
        applicationId: application._id,
        status: application.status,
        appliedAt: application.appliedAt,
        job: presentJob(job),
        applicant: {
            name: `${user.firstName} ${user.lastName}`,
            email: user.email,
            phone: [user.countryCode, user.phoneNumber].filter(Boolean).join(" "),
        },
        cvText: cv?.text ?? null,
        match,
        summary,
    });
});

const findOwnJob = (req: AuthRequest) => Job.findOne({ _id: req.params.id, employeeId: req.user.employeeId } as any);

router.put("/:id", employerOnly, async (req: AuthRequest, res: Response) => {
    const job = await findOwnJob(req);
    if (!job) return res.status(404).json({ message: "Job not found" });
    const form = readJobForm(req.body);
    if ("error" in form) return res.status(400).json({ message: form.error });
    job.set(form.fields);
    if (!form.fields.deadline) job.set("deadline", undefined);
    await job.save();
    await refreshJobProfile(job);
    res.json({ message: "Job updated", job: presentJob(job.toObject()) });
});

router.patch("/:id/open", employerOnly, async (req: AuthRequest, res: Response) => {
    const job = await findOwnJob(req);
    if (!job) return res.status(404).json({ message: "Job not found" });
    job.isOpen = req.body?.isOpen === true;
    await job.save();
    res.json({ message: job.isOpen ? "Job reopened" : "Job closed", isOpen: job.isOpen });
});

router.delete("/:id", employerOnly, async (req: AuthRequest, res: Response) => {
    const job = await findOwnJob(req);
    if (!job) return res.status(404).json({ message: "Job not found" });
    // Deleting would erase the role from candidates' application history
    if (await AppliedJob.exists({ jobId: job._id })) {
        return res.status(409).json({ message: "This job has applications. Close it instead of deleting it." });
    }
    await job.deleteOne();
    await Embedding.deleteMany({ jobId: job._id });
    res.json({ message: "Job deleted" });
});

// Last, so it does not capture the named routes above
router.get("/:id", async (req, res) => {
    const job = await Job.findById(req.params.id).populate("employeeId", "companyName").lean();
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json({ job: presentJob(job) });
});

export default router;
