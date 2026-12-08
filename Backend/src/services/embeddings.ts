import { InferenceClient } from "@huggingface/inference";
import { EMBEDDING_PROVIDER, HF_TOKEN } from "../config/env";

const API_MODEL = "sentence-transformers/all-MiniLM-L6-v2";
// The same model exported to ONNX, so vectors from either source can be compared
const LOCAL_MODEL = "Xenova/all-MiniLM-L6-v2";
const RETRY_API_AFTER_MS = 10 * 60 * 1000;

let apiBlockedUntil = EMBEDDING_PROVIDER === "local" || !HF_TOKEN ? Infinity : 0;

const normalize = (v: number[]) => {
    const length = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)) || 1;
    return v.map((x) => x / length);
};

async function embedWithApi(texts: string[]): Promise<number[][]> {
    const result = await new InferenceClient(HF_TOKEN).featureExtraction(
        { model: API_MODEL, inputs: texts, provider: "hf-inference" },
        { signal: AbortSignal.timeout(15_000) }
    );
    const rows = result as number[][];
    if (!Array.isArray(rows) || rows.length !== texts.length || typeof rows[0]?.[0] !== "number") {
        throw new Error("Unexpected embedding response format");
    }
    return rows;
}

let localModel: Promise<any> | undefined;

async function embedLocally(texts: string[]): Promise<number[][]> {
    localModel ??= import("@huggingface/transformers").then(({ pipeline }) =>
        pipeline("feature-extraction", LOCAL_MODEL, { dtype: "q8" })
    );
    try {
        const model = await localModel;
        const out: number[][] = [];
        for (let i = 0; i < texts.length; i += 16) {
            const batch = await model(texts.slice(i, i + 16), { pooling: "mean", normalize: true });
            out.push(...batch.tolist());
        }
        return out;
    } catch (err) {
        localModel = undefined; // e.g. the download failed: let the next call try again
        throw err;
    }
}

/** Returns one unit-length vector per text. Throws only if both the API and the local model fail. */
export async function embed(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];
    if (Date.now() >= apiBlockedUntil) {
        try {
            return (await embedWithApi(texts)).map(normalize);
        } catch (err) {
            apiBlockedUntil = Date.now() + RETRY_API_AFTER_MS;
            console.warn("[AI] Hugging Face embeddings unavailable, using the local model:", (err as Error).message);
        }
    }
    return (await embedLocally(texts)).map(normalize);
}

export const average = (vectors: number[][]): number[] =>
    normalize(vectors[0].map((_, i) => vectors.reduce((sum, v) => sum + v[i], 0)));
