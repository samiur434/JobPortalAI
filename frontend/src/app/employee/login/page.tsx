import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";

export default function EmployeeLogin() {
  return (
    <AuthShell role="employer" title="Employer login" intro="Manage your jobs and review applicants."
      footer={<><p>New employer? <Link href="/employee/register" className="link">Create an employer account</Link></p><p>Looking for a job? <Link href="/user/login" className="link">Candidate login</Link></p></>}>
      <LoginForm role="employer" />
    </AuthShell>
  );
}
