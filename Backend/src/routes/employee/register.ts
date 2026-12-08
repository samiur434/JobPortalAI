import express from "express";
import bcrypt from "bcrypt";
import Employee from "../../models/Employee";
import { rateLimit } from "../../middleware/rateLimit";

const router = express.Router();

// POST /api/employee/register
router.post("/", rateLimit(20, 60_000), async (req, res) => {
    const { name, companyName, email, phone, role, password } = req.body || {};
    if ([name, companyName, email, password].some((v) => typeof v !== "string" || !v.trim())) {
        return res.status(400).json({ message: "Please fill in all required fields" });
    }
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });

    const company = companyName.trim();
    const address = email.trim().toLowerCase();
    if (await Employee.exists({ $or: [{ companyName: company }, { email: address }] })) {
        return res.status(409).json({ message: "Company name or email already exists" });
    }
    const employee = await Employee.create({
        name: name.trim(),
        companyName: company,
        email: address,
        phone: typeof phone === "string" ? phone : undefined,
        role: typeof role === "string" ? role : undefined,
        password: await bcrypt.hash(password, 10),
    });
    res.status(201).json({ message: "Employee registered successfully", employeeId: employee._id });
});

export default router;
