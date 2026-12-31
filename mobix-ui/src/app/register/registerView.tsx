"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LIMITS } from "@/business/rules";
import { authService } from "@/business/services/authService";
import { AuthShell } from "@/components/authShell";
import { Form } from "@/components/form";
import { useSession } from "@/components/session";
import { SocialLogin } from "@/components/socialLogin";
import { SectionHeader } from "@/components/ui";

export function RegisterView() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { setUser } = useSession();
  return (
    <AuthShell>
      <SectionHeader as="h1" title="Create your account" note="Order electronics from a branch near you." />
      <Form inlineErrors submit="Create account" success="Welcome to Mobix" fields={[
          { name: "name", label: "Name", maxLength: LIMITS.name, autoComplete: "name" },
          { name: "email", label: "Email", type: "email", maxLength: LIMITS.email, autoComplete: "email" },
          { name: "phone", label: "Phone number", type: "tel", maxLength: LIMITS.phone, optional: true, autoComplete: "tel" },
          { name: "password", label: "Password", type: "password", minLength: 6, hint: "At least 6 characters.", autoComplete: "new-password" },
        ]} onSubmit={async (v) => {
          const user = await authService.register({ name: v.text("name"), email: v.text("email"), phone: v.optional("phone"), password: v.text("password") });
          setUser(user);
          router.replace(authService.safeRedirect(next, user));
        }} />
      <SocialLogin next={next} />
      <p className="mt-6 text-center text-sm">Already have an account? <Link className="font-semibold text-brand hover:underline" href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Log in</Link></p>
    </AuthShell>
  );
}
