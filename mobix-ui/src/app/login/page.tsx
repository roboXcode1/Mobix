"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { authService } from "@/business/services/authService";
import { AuthShell } from "@/components/authShell";
import { Form } from "@/components/form";
import { useSession } from "@/components/session";
import { PageHeader } from "@/components/ui";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { setUser } = useSession();
  return (
    <AuthShell>
      <PageHeader title="Log in" note="Welcome back to Mobix." />
        <Form submit="Log in" success="Login successful" fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]} onSubmit={async (v) => {
          const user = await authService.login(v.text("email"), v.text("password"));
          setUser(user);
          router.replace(authService.safeRedirect(next, user));
        }} />
      <p className="mt-6 text-center text-sm">New to Mobix? <Link className="font-semibold text-brand hover:underline" href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>Create an account</Link></p>
    </AuthShell>
  );
}
export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}
