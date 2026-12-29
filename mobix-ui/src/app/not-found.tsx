"use client";
import { SearchX } from "lucide-react";
import { ErrorState } from "@/components/errorState";

export default function NotFound() {
  return <ErrorState code="Error 404" icon={SearchX} title="Page not found" message="The page you're looking for doesn't exist or has moved." />;
}
