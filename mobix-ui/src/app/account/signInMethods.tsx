"use client";
import { KeyRound, Link2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { authService } from "@/business/services/authService";
import { canUnlink, PROVIDER_NAMES, readProvider } from "@/business/socialLogin";
import { Form } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { ProviderIcon, SocialLoginError } from "@/components/socialLogin";
import { Badge, Button, Card, CardTitle, ConfirmButton, Load } from "@/components/ui";

const NEW_PASSWORD = [
  { name: "newPassword", label: "New password", type: "password", minLength: 6, hint: "At least 6 characters.", autoComplete: "new-password" },
  { name: "repeatPassword", label: "Repeat new password", type: "password", minLength: 6, autoComplete: "new-password" },
] as const;

function ChangePassword() {
  return (
    <Card>
      <CardTitle icon={KeyRound}>Password</CardTitle>
      <Form submit="Change password" success="Password changed" resetOnDone fields={[
        { name: "currentPassword", label: "Current password", type: "password", autoComplete: "current-password" }, ...NEW_PASSWORD,
      ]} onSubmit={(v) => authService.changePassword(v.text("currentPassword"), v.text("newPassword"), v.text("repeatPassword"))} />
    </Card>
  );
}

function SignInMethods() {
  const methods = useLoad(() => authService.signInMethods());
  const linked = readProvider(useSearchParams().get("linked"));
  return (
    <Load from={methods}>
      {(data) => (
        <>
          {data.hasPassword ? <ChangePassword /> : (
            <Card>
              <CardTitle icon={KeyRound}>Set a password</CardTitle>
              <p className="mb-4 text-sm text-muted">You sign in with Google or GitHub. Add a password to log in with your email too.</p>
              <Form submit="Set password" success="Password set" fields={[...NEW_PASSWORD]} onSubmit={async (v) => {
                await authService.setPassword(v.text("newPassword"), v.text("repeatPassword"));
                methods.reload();
              }} />
            </Card>
          )}
          <Card className="md:col-span-2">
            <CardTitle icon={Link2}>Sign-in methods</CardTitle>
            <SocialLoginError />
            {data.providers.some((p) => p.provider === linked && p.linked) && linked &&
              <p role="status" className="mb-5 rounded-xl bg-success-tint px-3.5 py-2.5 text-sm font-medium text-success">{PROVIDER_NAMES[linked]} is linked. You can log in with it from now on.</p>}
            <ul className="divide-y divide-line">
              {data.providers.map(({ provider, configured, linked }) => {
                const name = PROVIDER_NAMES[provider];
                const removable = canUnlink(data, provider);
                return (
                  <li key={provider} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                    <ProviderIcon provider={provider} />
                    <span className="font-medium">{name}</span>
                    {linked && <Badge tone="success">Linked</Badge>}
                    <span className="ml-auto">
                      {!linked ? (configured
                        ? <Button variant="secondary" aria-label={`Link ${name}`} onClick={() => window.location.assign(authService.socialLinkUrl(provider))}>Link</Button>
                        : <span className="text-sm text-muted">Not available yet</span>)
                      : removable ? <ConfirmButton label="Unlink" title={`Unlink ${name}?`} message={`You won't be able to log in with ${name} until you link it again.`} confirm="Unlink" danger
                          action={() => authService.unlink(provider)} success={`${name} unlinked`} onDone={methods.reload} />
                      : <span className="text-sm text-muted">Your only way to log in. Set a password to unlink it.</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      )}
    </Load>
  );
}

/** The password, and on sites that offer them, the Google and GitHub logins. */
export function SignIn() {
  return authService.socialLoginAvailable ? <SignInMethods /> : <ChangePassword />;
}
