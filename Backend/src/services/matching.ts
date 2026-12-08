import { cosineSimilarity } from "../utils/similarity";
import { extractSkills } from "../utils/skills";

export interface Profile {
    text: string;
    embedding: number[];
    chunks: { text: string; vector: number[] }[];
    skills: string[];
}

export interface RequirementMatch {
    text: string;
    status: "met" | "partial" | "gap";
    evidence: string | null;
}

export interface MatchResult {
    score: number; // 0-100
    requirements: RequirementMatch[];
    matchedSkills: string[];
    missingSkills: string[];
}

// Raw MiniLM cosine is not a percentage: unrelated text sits near 0.1 and a clear match near 0.55.
// These ranges stretch the useful part of the scale to 0-1.
const scale = (value: number, low: number, high: number) => Math.min(1, Math.max(0, (value - low) / (high - low)));
const MET = 0.65;
const PARTIAL = 0.3;

/**
 * Compares a CV with a job, requirement by requirement.
 * Meaning comes from embeddings. Named skills are also checked literally, because embeddings
 * treat "MySQL" and "PostgreSQL" as nearly the same thing.
 */
export function matchCvToJob(job: Profile, cv: Profile): MatchResult {
    const cvSkills = new Set(cv.skills);

    const scored = job.chunks.map(({ text, vector }) => {
        let best = { similarity: 0, text: "" };
        for (const chunk of cv.chunks) {
            const similarity = cosineSimilarity(vector, chunk.vector);
            if (similarity > best.similarity) best = { similarity, text: chunk.text };
        }
        let strength = scale(best.similarity, 0.15, 0.55);
        let evidence = best.text;

        const named = extractSkills(text);
        if (named.length) {
            const found = named.filter((skill) => cvSkills.has(skill));
            if (found.length) {
                // "PyTorch or TensorFlow" is satisfied by either one
                const share = /\bor\b/i.test(text) ? 1 : found.length / named.length;
                // A keyword alone earns at most 0.8; the rest takes a passage that really describes the work
                strength = Math.max(strength * (0.5 + 0.5 * share), 0.4 + 0.4 * share);
                // Quote a passage that names the skill, if the closest one does not
                if (!extractSkills(evidence).some((s) => found.includes(s))) {
                    evidence = cv.chunks.find((c) => extractSkills(c.text).some((s) => found.includes(s)))?.text ?? evidence;
                }
            } else {
                strength = Math.min(strength, 0.45); // related, but the named skill is absent
            }
        }
        const status: RequirementMatch["status"] = strength >= MET ? "met" : strength >= PARTIAL ? "partial" : "gap";
        return { text, status, strength, evidence: status === "gap" ? null : evidence };
    });

    const overall = scale(cosineSimilarity(job.embedding, cv.embedding), 0.1, 0.7);
    const coverage = scored.length ? scored.reduce((sum, r) => sum + r.strength, 0) / scored.length : overall;

    return {
        score: Math.round((coverage * 0.65 + overall * 0.35) * 100),
        requirements: scored.map(({ text, status, evidence }) => ({ text, status, evidence })),
        matchedSkills: job.skills.filter((s) => cvSkills.has(s)),
        missingSkills: job.skills.filter((s) => !cvSkills.has(s)),
    };
}
