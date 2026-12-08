import { JOB_TYPES } from "./types";

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Deadlines are whole days stored as midnight UTC, so they must not shift with the reader's timezone. */
export const formatDay = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  return days < 30 ? `${days} days ago` : formatDate(date);
}

export const jobType = (value: string) => JOB_TYPES.find((t) => t.value === value)?.label ?? value;

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Turns a free-text field into list items. */
export const toLines = (text: string) =>
  text.split(/\r?\n/).map((l) => l.replace(/^[\s•●▪◦‣*–-]+/, "").trim()).filter(Boolean);

export const matchLabel = (score: number) =>
  score >= 75 ? "Strong match" : score >= 50 ? "Good match" : score >= 30 ? "Partial match" : "Low match";
