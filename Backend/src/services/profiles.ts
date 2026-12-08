import Embedding from "../models/Embedding";
import Job from "../models/Job";
import "../models/Employee"; // registers the model that populate("employeeId") needs
import { average, embed } from "./embeddings";
import { Profile } from "./matching";
import { extractSkills } from "../utils/skills";
import { splitPassages, splitRequirements } from "../utils/text";

/** Raise this when the way text is split or embedded changes. Old records are then rebuilt when used. */
const VERSION = 4;

export type StoredProfile = Profile & { updatedAt: Date; fileName?: string | null };

async function save(owner: { jobId: unknown } | { userId: unknown }, type: "job" | "cv", fields: object): Promise<StoredProfile> {
    const doc = await Embedding.findOneAndUpdate(
        { ...owner, type } as any,
        { $set: { ...fields, version: VERSION } },
        { upsert: true, returnDocument: "after", sort: { updatedAt: -1 } }
    ).lean();
    // Earlier versions stored a new record on every upload
    await Embedding.deleteMany({ ...owner, type, _id: { $ne: doc!._id } } as any);
    return doc as unknown as StoredProfile;
}

/** Age, gender and salary are left out on purpose: they must not influence how candidates are scored. */
export async function buildJobProfile(job: any): Promise<StoredProfile> {
    const requirements = splitRequirements(job.requirements);
    const heading = [job.title, job.category, job.experience && `Experience: ${job.experience}`].filter(Boolean).join(". ");
    const sections = [heading, ...splitPassages(job.requirements, 600, 6), ...splitPassages(job.responsibilities, 600, 6)].filter(Boolean);
    const vectors = await embed([...requirements, ...sections]);

    return save({ jobId: job._id }, "job", {
        text: `${heading}\n\nRequirements:\n${job.requirements}\n\nResponsibilities:\n${job.responsibilities}`,
        embedding: average(vectors.slice(requirements.length)),
        chunks: requirements.map((text, i) => ({ text, vector: vectors[i] })),
        skills: extractSkills(`${job.title || ""}\n${job.requirements}`),
    });
}

export async function buildCvProfile(userId: unknown, text: string, fileName?: string | null): Promise<StoredProfile> {
    const passages = splitPassages(text);
    const vectors = await embed(passages);
    return save({ userId }, "cv", {
        text,
        embedding: average(vectors),
        chunks: passages.map((t, i) => ({ text: t, vector: vectors[i] })),
        skills: extractSkills(text),
        ...(fileName ? { fileName } : {}),
    });
}

/** Loads job profiles by job id, building any that are missing or outdated. Jobs that cannot be embedded are omitted. */
export async function getJobProfiles(jobs: any[]): Promise<Map<string, StoredProfile>> {
    const docs = await Embedding.find({ jobId: { $in: jobs.map((j) => j._id) }, type: "job", version: VERSION } as any).lean();
    const profiles = new Map(docs.map((d) => [String(d.jobId), d as unknown as StoredProfile]));
    for (const job of jobs) {
        if (profiles.has(String(job._id))) continue;
        try {
            profiles.set(String(job._id), await buildJobProfile(job));
        } catch (err) {
            console.error("[AI] Could not embed job", String(job._id), (err as Error).message);
            break; // the embedding service is down; do not repeat the failure for every job
        }
    }
    return profiles;
}

/** Newest CV per user id, rebuilt from its stored text if outdated. */
export async function getCvProfiles(userIds: unknown[]): Promise<Map<string, StoredProfile>> {
    const docs = await Embedding.find({ userId: { $in: userIds }, type: "cv" } as any).sort({ updatedAt: 1 }).lean();
    const newest = new Map(docs.map((d) => [String(d.userId), d]));
    const profiles = new Map<string, StoredProfile>();
    for (const [userId, doc] of newest) {
        try {
            profiles.set(
                userId,
                doc.version === VERSION ? (doc as unknown as StoredProfile) : await buildCvProfile(doc.userId, doc.text, doc.fileName)
            );
        } catch (err) {
            console.error("[AI] Could not refresh CV of user", userId, (err as Error).message);
        }
    }
    return profiles;
}

export const getCvProfile = async (userId: unknown) => (await getCvProfiles([userId])).get(String(userId));

export const openJobsFilter = () => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return { isOpen: { $ne: false }, $or: [{ deadline: null }, { deadline: { $gte: today } }] };
};

export const findOpenJobs = () =>
    Job.find(openJobsFilter()).populate("employeeId", "companyName").sort({ createdAt: -1 }).lean();
