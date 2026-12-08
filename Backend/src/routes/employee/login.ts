import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Employee from "../../models/Employee";
import { JWT_SECRET } from "../../config/env";
import { rateLimit } from "../../middleware/rateLimit";

const router = express.Router();

// POST /api/employee/login
router.post("/", rateLimit(20, 60_000), async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Email and password required" });
    }
    // Older accounts were stored with the email exactly as typed
    const employee = await Employee.findOne({ email: { $in: [email.trim(), email.trim().toLowerCase()] } });
    if (!employee || !(await bcrypt.compare(password, employee.password))) {
        return res.status(401).json({ message: "Incorrect email or password" });
    }
    const token = jwt.sign({ employeeId: employee._id, companyName: employee.companyName }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ message: "Login successful", token, name: employee.name, companyName: employee.companyName });
});

export default router;
