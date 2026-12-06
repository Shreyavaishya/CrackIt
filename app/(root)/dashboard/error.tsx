
"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
          <AlertCircle className="size-6" />
        </div>

        <h2 className="mt-5 text-xl font-semibold">
          Unable to load your dashboard.
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We couldn&apos;t retrieve your interview data.
          Check your connection and try again.
        </p>

        <Button onClick={reset} className="mt-6">
          <RefreshCw className="size-4" />
          Try again
        </Button>
      </div>
    </div>
  );
}
