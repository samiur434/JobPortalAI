import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";

export default function UserLogin() {
  return (
    <AuthShell role="candidate" title="Log in" intro="Continue your job search."
      footer={<><p>New to Talently? <Link href="/user/register" className="link">Create an account</Link></p><p>Hiring? <Link href="/employee/login" className="link">Employer login</Link></p></>}>
      <LoginForm role="candidate" />
    </AuthShell>
  );
}
