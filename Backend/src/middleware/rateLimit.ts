import { Request, Response, NextFunction } from "express";

/** Small in-memory limiter, per IP and per process. Enough for one instance; use Redis if you scale out. */
export const rateLimit = (max: number, windowMs: number) => {
    const hits = new Map<string, { count: number; resetAt: number }>();

    setInterval(() => {
        const now = Date.now();
        for (const [key, hit] of hits) if (hit.resetAt <= now) hits.delete(key);
    }, windowMs).unref();

    return (req: Request, res: Response, next: NextFunction) => {
        const key = req.ip || "unknown";
        const now = Date.now();
        let hit = hits.get(key);
        if (!hit || hit.resetAt <= now) {
            hit = { count: 0, resetAt: now + windowMs };
            hits.set(key, hit);
        }
        if (++hit.count > max) {
            res.setHeader("Retry-After", Math.ceil((hit.resetAt - now) / 1000));
            return res.status(429).json({ message: "Too many requests. Please wait a moment and try again." });
        }
        next();
    };
};
