import { Check } from "lucide-react";
import { Logo } from "./ui";

const POINTS = {
  candidate: ["See every open job ranked against your CV", "Know which requirements you meet before you apply", "Follow each application from sent to decision"],
  employer: ["Applicants ranked by how well their CV supports your requirements", "A quote from the CV behind every rating", "A short summary of each applicant’s strengths and gaps"],
};

export default function AuthShell({ role, title, intro, children, footer }: {
  role: keyof typeof POINTS; title: string; intro: string; children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[2fr_3fr]">
      <aside className="hidden bg-forest p-12 lg:block">
        <div className="sticky top-12">
          <Logo light />
          <ul className="mt-24 space-y-6 text-xl font-medium leading-snug text-white">
            {POINTS[role].map((p) => <li key={p} className="flex gap-3.5"><Check className="mt-1 h-5 w-5 shrink-0 text-mint" strokeWidth={3} aria-hidden />{p}</li>)}
          </ul>
        </div>
      </aside>
      <main className="flex flex-col bg-white px-5 py-8 sm:px-10">
        <div className="lg:hidden"><Logo /></div>
        <div className="m-auto w-full max-w-md py-8">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mb-7 mt-2">{intro}</p>
          {children}
          <div className="mt-7 space-y-2 border-t border-line pt-6">{footer}</div>
        </div>
      </main>
    </div>
  );
}
