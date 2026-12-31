"use client";
import { ArrowLeft, Home, type LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { FadeIn } from "./motion";
import { Button, LinkButton } from "./ui";

export function ErrorState({ code, icon: Icon, title, message, children }: {
  code: string; icon: LucideIcon; title: string; message: React.ReactNode; children?: React.ReactNode;
}) {
  const router = useRouter();
  // In the staff area the top bar has the page title.
  const Heading = usePathname().startsWith("/staff") ? "h2" : "h1";
  return (
    <FadeIn className="mx-auto max-w-lg py-12 text-center">
      <p className="text-8xl font-extrabold tracking-tighter text-brand/15" aria-hidden="true">{code.replace(/\D/g, "")}</p>
      <div className="mx-auto -mt-10 flex size-24 items-center justify-center rounded-3xl bg-tint text-brand shadow-lift"><Icon className="size-11" strokeWidth={1.5} aria-hidden="true" /></div>
      <p className="mt-6 text-sm font-semibold tracking-widest text-brand uppercase">{code}</p>
      <Heading className="mt-2 text-3xl font-bold tracking-tight text-navy">{title}</Heading>
      <div className="mt-3 text-muted">{message}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {children}
        <Button variant="secondary" onClick={() => router.back()}><ArrowLeft className="size-4" aria-hidden="true" />Go back</Button>
        <LinkButton href="/"><Home className="size-4" aria-hidden="true" />Return home</LinkButton>
      </div>
    </FadeIn>
  );
}
