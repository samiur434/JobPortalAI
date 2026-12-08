import Link from "next/link";
import { Logo } from "./ui";

const COLUMNS: [string, [string, string][]][] = [
  ["For candidates", [["Find jobs", "/user/available-jobs"], ["Create account", "/user/register"], ["Upload your CV", "/dashboard/upload"], ["My applications", "/dashboard/applications"]]],
  ["For employers", [["Post a job", "/employee/postjob"], ["Employer login", "/employee/login"], ["Create employer account", "/employee/register"]]],
];

export default function Footer() {
  return (
    <footer className="bg-forest text-[#c4d9cf]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-24 pt-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-3 max-w-sm">Jobs matched to your CV, with the reasons shown.</p>
        </div>
        {COLUMNS.map(([title, links]) => (
          <div key={title}>
            <h2 className="font-bold text-white">{title}</h2>
            <ul className="mt-3 space-y-2.5">
              {links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-white hover:underline">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
