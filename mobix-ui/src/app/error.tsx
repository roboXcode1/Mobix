"use client";
import { RotateCcw, ServerCrash } from "lucide-react";
import { useEffect } from "react";
import { ErrorState } from "@/components/errorState";
import { Button } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <ErrorState code="Error 500" icon={ServerCrash} title="Something went wrong" message="This page hit an unexpected problem. Try again, or head back.">
      <Button onClick={() => retry()}><RotateCcw className="size-4" aria-hidden="true" />Try again</Button>
    </ErrorState>
  );
}
