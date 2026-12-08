import express, { Response } from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import { AuthRequest, candidateOnly } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { buildCvProfile, getCvProfile, StoredProfile } from "../services/profiles";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const present = (cv: StoredProfile) => ({
    fileName: cv.fileName || "CV.pdf",
    skills: cv.skills,
    text: cv.text,
    updatedAt: cv.updatedAt,
});

router.get("/me", candidateOnly, async (req: AuthRequest, res: Response) => {
    const cv = await getCvProfile(req.user.userId);
    res.json({ cv: cv ? present(cv) : null });
});

router.post("/upload", candidateOnly, rateLimit(10, 60_000), upload.single("cv"), async (req: AuthRequest, res: Response) => {
    if (!req.file) return res.status(400).json({ message: "Please choose a PDF file" });
    if (req.file.buffer.subarray(0, 1024).indexOf("%PDF-") === -1) {
        return res.status(400).json({ message: "That file is not a PDF" });
    }

    let text: string;
    const parser = new PDFParse({ data: req.file.buffer });
    try {
        text = (await parser.getText({ pageJoiner: "\n" })).text.trim();
    } catch (err) {
        console.error("[CV] Could not read PDF:", (err as Error).message);
        return res.status(400).json({ message: "We could not read that PDF. It may be damaged or password-protected." });
    } finally {
        await parser.destroy();
    }
    if (text.length < 50) {
        return res.status(400).json({ message: "We found no text in that PDF. If it is a scan, export your CV as a text PDF instead." });
    }

    const cv = await buildCvProfile(req.user.userId, text.slice(0, 50_000), req.file.originalname.slice(0, 120));
    res.json({ message: "CV processed successfully", cv: present(cv) });
});

export default router;
