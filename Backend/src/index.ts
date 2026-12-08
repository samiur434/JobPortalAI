import "./config/env"; // first: loads .env before anything reads it
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { embed } from "./services/embeddings";
import authRoutes from "./routes/auth";
import cvRoutes from "./routes/cv";
import jobsRoutes from "./routes/jobs";
import aiRoutes from "./routes/ai";
import employeeRegisterRouter from "./routes/employee/register";
import employeeLoginRouter from "./routes/employee/login";

const app = express();
// Render puts one proxy in front of the app; without this every visitor shares one rate limit
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
    res.send("Server is running");
});

// The server starts even without MongoDB, so answer clearly instead of hanging until a timeout
app.use("/api", (_req, res, next) => {
    if (mongoose.connection.readyState === 1) return next();
    res.status(503).json({ message: "The database is not connected. Please try again shortly." });
});

app.use("/api/auth", authRoutes);
app.use("/api/cv", cvRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/employee/register", employeeRegisterRouter);
app.use("/api/employee/login", employeeLoginRouter);

// Express 5 sends rejected async handlers here
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err.name === "CastError") return res.status(400).json({ message: "Invalid ID" });
    if (err.name === "ValidationError") return res.status(400).json({ message: "Please check the form and try again" });
    if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "The file is larger than 5 MB" });
    if (err.name === "MulterError") return res.status(400).json({ message: "Upload one PDF file" });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ message: "Invalid request" });
    console.error("[Server]", err);
    res.status(500).json({ message: "Something went wrong on our side. Please try again." });
});

connectDB();
// Load the model now so the first visitor does not wait for it
embed(["warm up"]).catch((err) => console.error("[AI] Embeddings are unavailable:", err.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
