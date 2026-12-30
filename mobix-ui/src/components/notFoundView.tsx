"use client";
import { SearchX } from "lucide-react";
import { ErrorState } from "./errorState";

export function NotFoundView() {
  return <ErrorState code="Error 404" icon={SearchX} title="Page not found" message="The page you're looking for doesn't exist or has moved." />;
}
