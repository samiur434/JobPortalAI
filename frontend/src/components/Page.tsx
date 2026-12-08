"use client";

import { Role, useRequireAuth } from "@/lib/api";
import SiteHeader from "./SiteHeader";
import { Loading } from "./ui";

/** Standard page for signed-in areas: header, login check, title row and content. */
export default function Page({ role, title, intro, action, children, narrow = false }: {
  role: Role; title: string; intro?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; narrow?: boolean;
}) {
  const ready = useRequireAuth(role);
  return (
    <>
      <SiteHeader />
      <main className={`mx-auto min-h-[70vh] px-4 pb-24 pt-8 sm:px-6 sm:pt-10 ${narrow ? "max-w-4xl" : "max-w-7xl"}`}>
        {!ready ? <Loading /> : (
          <>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[1.75rem] font-extrabold tracking-tight sm:text-[2rem]">{title}</h1>
                {intro && <p className="mt-1.5">{intro}</p>}
              </div>
              {action}
            </div>
            {children}
          </>
        )}
      </main>
    </>
  );
}
