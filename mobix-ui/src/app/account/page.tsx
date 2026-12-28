"use client";
import { LIMITS } from "@/business/rules";
import { authService } from "@/business/services/authService";
import { Form } from "@/components/form";
import { Gate } from "@/components/gate";
import { useSession } from "@/components/session";
import { Card, PageHeader } from "@/components/ui";

function Account() {
  const { user, refreshUser } = useSession();
  if (!user) return null;
  return (
    <>
      <PageHeader title="Your account" note={user.designation ? `${user.email}, ${user.designation}` : user.email} />
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Profile</h2>
          <Form submit="Save profile" success="Profile saved" fields={[
            { name: "name", label: "Name", value: user.name, maxLength: LIMITS.name, autoComplete: "name" },
            { name: "phone", label: "Phone", type: "tel", value: user.phone, maxLength: LIMITS.phone, optional: true, autoComplete: "tel" },
          ]} onSubmit={async (v) => { await authService.updateProfile(v.text("name"), v.optional("phone")); await refreshUser(); }} />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Password</h2>
          <Form submit="Change password" success="Password changed" resetOnDone fields={[
            { name: "currentPassword", label: "Current password", type: "password", autoComplete: "current-password" },
            { name: "newPassword", label: "New password", type: "password", minLength: 6, hint: "At least 6 characters.", autoComplete: "new-password" },
            { name: "repeatPassword", label: "Repeat new password", type: "password", minLength: 6, autoComplete: "new-password" },
          ]} onSubmit={(v) => authService.changePassword(v.text("currentPassword"), v.text("newPassword"), v.text("repeatPassword"))} />
        </Card>
      </div>
    </>
  );
}
export default function AccountPage() {
  return <Gate allow="any"><Account /></Gate>;
}
