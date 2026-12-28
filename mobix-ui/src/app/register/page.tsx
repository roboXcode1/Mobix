"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LIMITS } from "@/business/rules";
import { authService } from "@/business/services/authService";
import { Form } from "@/components/form";
import { useSession } from "@/components/session";
import { Card, PageHeader } from "@/components/ui";

function Register() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { setUser } = useSession();
  return (
    <div className="mx-auto max-w-sm">
      <PageHeader title="Create your account" />
      <Card>
        <Form submit="Create account" success="Welcome to Mobix" fields={[
          { name: "name", label: "Name", maxLength: LIMITS.name, autoComplete: "name" },
          { name: "email", label: "Email", type: "email", maxLength: LIMITS.email, autoComplete: "email" },
          { name: "phone", label: "Phone", type: "tel", maxLength: LIMITS.phone, optional: true, autoComplete: "tel" },
          { name: "password", label: "Password", type: "password", minLength: 6, hint: "At least 6 characters.", autoComplete: "new-password" },
        ]} onSubmit={async (v) => {
          const user = await authService.register({ name: v.text("name"), email: v.text("email"), phone: v.optional("phone"), password: v.text("password") });
          setUser(user);
          router.replace(authService.safeRedirect(next, user));
        }} />
      </Card>
      <p className="mt-4 text-center text-sm">Already have an account? <Link className="text-brand underline" href="/login">Log in</Link></p>
    </div>
  );
}
export default function RegisterPage() {
  return <Suspense><Register /></Suspense>;
}
