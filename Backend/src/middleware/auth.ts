import { Request, RequestHandler, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env";

export interface AuthRequest extends Request {
    user?: any;
}

const readToken = (req: Request) => {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    return scheme === "Bearer" ? token : undefined;
};

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
    const token = readToken(req);
    if (!token) return res.status(401).json({ message: "Please log in to continue" });
    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
};

/** Attaches the user when a valid token is sent, and lets anonymous requests through. */
export const optionalAuth = (req: AuthRequest, _res: Response, next: NextFunction) => {
    const token = readToken(req);
    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        } catch {
            /* treat as anonymous */
        }
    }
    next();
};

// Candidate and employer tokens share a secret, so each route must check which kind it got.
export const candidateOnly: RequestHandler[] = [
    authMiddleware,
    (req: AuthRequest, res: Response, next: NextFunction) =>
        req.user?.userId ? next() : res.status(403).json({ message: "This action needs a candidate account" }),
];

export const employerOnly: RequestHandler[] = [
    authMiddleware,
    (req: AuthRequest, res: Response, next: NextFunction) =>
        req.user?.employeeId ? next() : res.status(403).json({ message: "This action needs an employer account" }),
];
