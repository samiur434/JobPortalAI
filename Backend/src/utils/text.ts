const BULLET = /^[\s•●▪◦‣·*–—-]+|^\(?\d{1,2}[.)]\s+/;

const CV_HEADING =
    /^\s*(?:(?:work|professional|technical|key|core|academic|personal)\s+)?(?:experience|employment|education|qualifications?|skills?|projects?|summary|profile|objective|certifications?|training|languages?|references?|achievements|history|interests)\s*:?\s*$/i;

const clean = (s: string) => s.replace(BULLET, "").replace(/\s+/g, " ").trim();

const sentences = (s: string) => s.split(/(?<=[.;!?])\s+(?=[A-Z0-9])/);

/** Splits a requirements field into single requirements: one per line or bullet, or per sentence for a paragraph. */
export function splitRequirements(text: string, max = 20): string[] {
    const parts = text
        .split(/\r?\n|[•●▪◦‣]/)
        .flatMap((line) => (line.length > 160 ? sentences(line) : [line]))
        .map(clean)
        .filter((s) => s.length > 2 && !/^[^:]{1,40}:$/.test(s)); // drop headings such as "Education:"
    return [...new Set(parts)].slice(0, max);
}

/**
 * Splits a CV into short passages. MiniLM only reads about 256 tokens, so embedding a whole CV at once
 * would silently ignore most of it.
 */
export function splitPassages(text: string, target = 180, max = 100): string[] {
    const out: string[] = [];
    let current = "";
    const flush = () => {
        if (current.length > 2) out.push(current);
        current = "";
    };
    for (const raw of text.split(/\r?\n/)) {
        const startsItem = /^\s*(?:[•●▪◦‣*–-]|$)/.test(raw) || CV_HEADING.test(raw); // bullet, blank line or heading
        if (startsItem) flush();
        for (const part of raw.length > 300 ? sentences(raw) : [raw]) {
            const line = clean(part);
            if (!line) continue;
            if (current.length + line.length > target) flush();
            current = current ? `${current} ${line}` : line;
        }
    }
    flush();
    return out.slice(0, max).map((s) => s.slice(0, 600));
}

/** Removes contact details before text leaves for a third-party model. */
export const redactContacts = (s: string) =>
    s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]").replace(/\+?\d[\d\s()-]{8,}\d/g, (run) =>
        // Ten or more digits is a phone number; fewer is usually a date range such as "2019 - 2021"
        run.replace(/\D/g, "").length >= 10 ? "[phone]" : run
    );
