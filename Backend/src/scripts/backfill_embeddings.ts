import "../config/env";
import mongoose from "mongoose";
import Job from "../models/Job";
import Embedding from "../models/Embedding";
import { connectDB } from "../config/db";
import { getCvProfiles, getJobProfiles } from "../services/profiles";

/** Optional: upgrades old matching data in one go. The app also does this by itself when data is used. */
const run = async () => {
    await connectDB();
    if (mongoose.connection.readyState !== 1) process.exit(1);
    const jobs = await Job.find().lean();
    console.log(`Jobs ready: ${(await getJobProfiles(jobs)).size}/${jobs.length}`);
    const users = await Embedding.distinct("userId", { type: "cv" });
    console.log(`CVs ready: ${(await getCvProfiles(users)).size}/${users.length}`);
    await mongoose.disconnect();
};

run();
