import express, { Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/Users";
import { JWT_SECRET } from "../config/env";
import { AuthRequest, candidateOnly } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";

const router = express.Router();
const FIELDS = ["firstName", "lastName", "email", "password", "gender", "countryCode", "phoneNumber"] as const;

router.post("/register", rateLimit(20, 60_000), async (req, res) => {
    const body = req.body || {};
    // Must be strings: an object here could act as a MongoDB query operator
    if (FIELDS.some((f) => typeof body[f] !== "string" || !body[f].trim())) {
        return res.status(400).json({ message: "All fields are required" });
    }
    if (body.password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });

    const email = body.email.trim().toLowerCase();
    if (await User.exists({ email })) return res.status(409).json({ message: "An account with this email already exists" });

    const { firstName, lastName, gender, countryCode, phoneNumber } = body;
    await User.create({
        firstName, lastName, email, gender, countryCode, phoneNumber,
        passwordHash: await bcrypt.hash(body.password, 10),
    });
    res.status(201).json({ message: "User registered successfully" });
});

router.post("/login", rateLimit(20, 60_000), async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Email and password required" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    // Same answer for both cases, so this cannot be used to find out who has an account
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ message: "Incorrect email or password" });
    }
    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, userId: user._id, name: user.firstName });
});

router.get("/me", candidateOnly, async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user.userId).select("firstName lastName email");
    if (!user) return res.status(401).json({ message: "Account not found" });
    res.json({ user });
});

export default router;
