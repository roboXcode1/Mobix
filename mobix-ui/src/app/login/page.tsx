"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { authService } from "@/business/services/authService";
import { Form } from "@/components/form";
import { useSession } from "@/components/session";
import { Card, PageHeader } from "@/components/ui";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { setUser } = useSession();
  return (
    <div className="mx-auto max-w-sm">
      <PageHeader title="Log in" />
      <Card>
        <Form submit="Log in" fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]} onSubmit={async (v) => {
          const user = await authService.login(v.text("email"), v.text("password"));
          setUser(user);
          router.replace(authService.safeRedirect(next, user));
        }} />
      </Card>
      <p className="mt-4 text-center text-sm">New to Mobix? <Link className="text-brand underline" href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>Create an account</Link></p>
    </div>
  );
}
export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}
