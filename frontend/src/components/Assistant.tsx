"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Send, X } from "lucide-react";
import { api, errorMessage, useToken } from "@/lib/api";
import type { Job } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  content: string;
  jobs?: Pick<Job, "_id" | "title" | "company" | "location">[];
  failed?: boolean;
}

const IDEAS = ["Which jobs suit my CV?", "Remote design jobs", "How should I prepare for an interview?"];

export default function Assistant() {
  const path = usePathname();
  const token = useToken("candidate");
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy]);

  if (path.startsWith("/employee") || /\/(login|register)$/.test(path)) return null;

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    const history = messages.filter((m) => !m.failed).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setBusy(true);
    try {
      const { reply, jobs } = await api<{ reply: string; jobs: Message["jobs"] }>("/ai/chat", { method: "POST", body: { message, history }, role: token ? "candidate" : undefined });
      setMessages((m) => [...m, { role: "assistant", content: reply, jobs }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: errorMessage(err), failed: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <section aria-label="Career assistant" className="fixed inset-x-3 bottom-20 z-40 flex h-[min(560px,calc(100dvh-110px))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_48px_rgba(6,55,42,.22)] sm:left-auto sm:right-6 sm:w-[390px]">
          <div className="flex items-center justify-between bg-forest px-4 py-3 text-white">
            <div>
              <p className="font-bold">Career assistant</p>
              <p className="text-sm text-mint">Suggests jobs open on Talently</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10"><X className="h-5 w-5" aria-hidden /></button>
          </div>
          <div ref={log} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4 text-[.9375rem]">
            {!messages.length && (
              <div>
                <p>Ask about open jobs, your CV or interviews.</p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {IDEAS.map((idea) => <button key={idea} onClick={() => send(idea)} className="rounded-lg border border-line px-3 py-2 text-left font-medium text-brand hover:border-brand">{idea}</button>)}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-10 flex justify-end" : "mr-6"}>
                <div className={`w-fit whitespace-pre-wrap break-words rounded-xl px-3.5 py-2.5 ${m.role === "user" ? "bg-brand text-white" : m.failed ? "bg-bad-soft text-bad" : "bg-canvas text-ink"}`}>{m.content}</div>
                {!!m.jobs?.length && (
                  <ul className="mt-2 space-y-1.5">
                    {m.jobs.map((job) => (
                      <li key={job._id}>
                        <Link href={`/user/available-jobs?job=${job._id}`} onClick={() => setOpen(false)} className="block rounded-lg border border-line px-3 py-2 hover:border-brand">
                          <span className="block font-semibold text-ink">{job.title}</span>
                          <span className="text-sm">{job.company}, {job.location}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {busy && <p className="text-muted">Looking through open jobs…</p>}
          </div>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-line p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} aria-label="Message" placeholder="Type your question" className="field" autoFocus />
            <button className="btn btn-primary px-3.5" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-5 w-5" aria-hidden /></button>
          </form>
        </section>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn fixed bottom-4 right-4 z-40 !rounded-full bg-forest text-white shadow-lg hover:bg-brand-dark sm:right-6">
        <MessageCircle className="h-5 w-5" aria-hidden /> {open ? "Hide" : "Ask"}
      </button>
    </>
  );
}
