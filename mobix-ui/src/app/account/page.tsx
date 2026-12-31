"use client";
import { UserRound } from "lucide-react";
import { Suspense } from "react";
import { LIMITS } from "@/business/rules";
import { authService } from "@/business/services/authService";
import { Form } from "@/components/form";
import { Gate } from "@/components/gate";
import { useSession } from "@/components/session";
import { Card, CardTitle } from "@/components/ui";
import { SignIn } from "./signInMethods";

function Account() {
  const { user, refreshUser } = useSession();
  if (!user) return null;
  return (
    <>
      <div className="hero-surface mb-7 flex flex-wrap items-center gap-5 rounded-3xl p-6 text-white sm:p-8">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white text-2xl font-bold text-navy uppercase" aria-hidden="true">{user.name.charAt(0)}</span>
        <div className="min-w-0"><h1 className="text-2xl font-bold break-words">Your account</h1><p className="break-words text-white/75">{user.designation ? `${user.email}, ${user.designation}` : user.email}</p></div>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <Card>
          <CardTitle icon={UserRound}>Profile</CardTitle>
          <Form submit="Save profile" success="Profile saved" fields={[
            { name: "name", label: "Name", value: user.name, maxLength: LIMITS.name, autoComplete: "name" },
            { name: "phone", label: "Phone", type: "tel", value: user.phone, maxLength: LIMITS.phone, optional: true, autoComplete: "tel" },
          ]} onSubmit={async (v) => { await authService.updateProfile(v.text("name"), v.optional("phone")); await refreshUser(); }} />
        </Card>
        <SignIn />
      </div>
    </>
  );
}
export default function AccountPage() {
  return <Suspense><Gate allow="any"><Account /></Gate></Suspense>;
}
