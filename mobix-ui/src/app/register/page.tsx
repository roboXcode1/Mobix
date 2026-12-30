import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterView } from "./registerView";

export const metadata: Metadata = { title: "Sign up", description: "Create a Mobix account to order electronics from a branch near you." };

export default function SignUpPage() {
  return <Suspense><RegisterView /></Suspense>;
}
