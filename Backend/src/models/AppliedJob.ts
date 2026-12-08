import mongoose from "mongoose";

const AppliedJobSchema = new mongoose.Schema(
    {
        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true,
        },
        status: {
            type: String,
            enum: ["pending", "reviewed", "accepted", "rejected"],
            default: "pending",
        },
        appliedAt: {
            type: Date,
            default: Date.now,
        },
        // Last AI-written summary. "key" identifies the CV and job versions it was written for.
        aiSummary: {
            text: String,
            model: { type: String },
            key: String,
        },
    },
    { timestamps: true }
);

// Prevent duplicate applications
AppliedJobSchema.index({ jobId: 1, userId: 1 }, { unique: true });

export default mongoose.model("AppliedJob", AppliedJobSchema);
