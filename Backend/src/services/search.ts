import { cosineSimilarity } from "../utils/similarity";
import { embed } from "./embeddings";
import { findOpenJobs, getJobProfiles } from "./profiles";

const STOP = new Set("a an and any are for from give how i in is jobs job looking me my of on or please role roles show some the there to want what which with work you".split(" "));

/** Ranks open jobs by meaning and by shared words. Falls back to words alone if embeddings are down. */
export async function searchJobs(query: string) {
    const jobs = await findOpenJobs();
    const words = query.toLowerCase().split(/[^\p{L}\p{M}\p{N}+#.]+/u).filter((w) => w.length > 1 && !STOP.has(w));

    let queryVector: number[] | null = null;
    let profiles: Awaited<ReturnType<typeof getJobProfiles>> = new Map();
    try {
        [queryVector] = await embed([query]);
        profiles = await getJobProfiles(jobs);
    } catch (err) {
        console.error("[AI] Semantic search unavailable:", (err as Error).message);
    }

    const scored = jobs
        .map((job: any) => {
            const haystack = [job.title, job.category, job.employeeId?.companyName, job.location, job.jobLocation, job.employmentStatus, job.requirements, job.responsibilities]
                .join(" ")
                .toLowerCase();
            const keyword = words.length ? words.filter((w) => haystack.includes(w)).length / words.length : 0;
            const profile = profiles.get(String(job._id));
            const semantic = queryVector && profile
                ? Math.max(cosineSimilarity(queryVector, profile.embedding), ...profile.chunks.map((c) => cosineSimilarity(queryVector!, c.vector) * 0.9))
                : 0;
            return { job, keyword, semantic, relevance: semantic + keyword * 0.4 };
        });

    // Vague queries score low everywhere, so also judge each job against the best one
    const best = Math.max(0, ...scored.map((r) => r.semantic));
    const cutoff = Math.max(0.24, best - 0.14);
    const results = scored
        .filter((r) => r.keyword >= 0.6 || r.semantic >= cutoff)
        .sort((a, b) => b.relevance - a.relevance);

    return { results, mode: queryVector ? ("semantic" as const) : ("keyword" as const) };
}
