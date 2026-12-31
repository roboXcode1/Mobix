import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "./loginView";

export const metadata: Metadata = { title: "Log in", description: "Log in to Mobix to order electronics and follow your orders." };

export default function LogInPage() {
  return <Suspense><LoginView /></Suspense>;
}
