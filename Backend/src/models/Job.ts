import mongoose from "mongoose";

const text = { type: String, required: true, trim: true };

const JobSchema = new mongoose.Schema(
    {
        employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
        // Not "required": jobs posted before these fields existed must still save
        title: { type: String, trim: true },
        category: { type: String, trim: true },
        deadline: { type: Date },
        isOpen: { type: Boolean, default: true },

        vacancy: { type: Number, required: true, min: 1 },
        age: { type: String, default: "Any" },
        gender: { type: String, default: "any" },
        location: text,
        salary: text,
        experience: text,
        published: text,
        employmentStatus: text,
        jobLocation: text,
        requirements: text,
        responsibilities: text,
        companyInfo: text,
    },
    { timestamps: true }
);

JobSchema.index({ employeeId: 1, createdAt: -1 });

export default mongoose.model("Job", JobSchema);
