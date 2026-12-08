import mongoose from "mongoose";

const EmbeddingSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
        type: { type: String, enum: ["cv", "job"], required: true },
        text: { type: String, required: true },
        // One vector for the whole document
        embedding: { type: [Number], required: true },
        // Job: one entry per requirement. CV: one entry per passage.
        chunks: {
            type: [{ _id: false, text: { type: String, required: true }, vector: { type: [Number], required: true } }],
            default: [],
        },
        skills: { type: [String], default: [] },
        fileName: { type: String },
        // Records from an older version are rebuilt from their source text when next used
        version: { type: Number, default: 1 },
    },
    { timestamps: true }
);

EmbeddingSchema.index({ userId: 1, type: 1 });
EmbeddingSchema.index({ jobId: 1, type: 1 });

export default mongoose.model("Embedding", EmbeddingSchema);
