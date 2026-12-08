import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import Assistant from "@/components/Assistant";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Talently | Jobs matched to your CV",
  description: "Search jobs, see how your CV matches each requirement, and follow every application.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="antialiased">
        {children}
        <Assistant />
      </body>
    </html>
  );
}
