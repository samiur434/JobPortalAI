import "dotenv/config";

/** One secret for signing and verifying. No fallback: a guessable default would let anyone forge a login. */
export const JWT_SECRET: string = (() => {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is missing. Copy .env.example to .env and set it.");
    return secret;
})();

export const HF_TOKEN = process.env.HUGGINGFACE_API_KEY?.trim() || "";

/** "auto" = Hugging Face API, then the same model locally. "local" = never call the API. */
export const EMBEDDING_PROVIDER = process.env.EMBEDDING_PROVIDER === "local" ? "local" : "auto";

/** Tried in order until one answers. */
export const CHAT_MODELS = (
    process.env.HF_CHAT_MODELS ||
    "meta-llama/Llama-3.1-8B-Instruct,openai/gpt-oss-20b,meta-llama/Llama-3.3-70B-Instruct"
)
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
