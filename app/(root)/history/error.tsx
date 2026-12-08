"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HistoryError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-xl bg-danger-surface text-destructive">
        <AlertCircle className="size-6" />
      </div>

      <h1 className="mt-5 text-xl font-semibold">
        Unable to load your history
      </h1>

      <p className="mt-3 text-sm text-muted-foreground">
        We could not retrieve your previous interviews.
        Please try again.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={reset}>
          <RefreshCw className="size-4" />
          Try again
        </Button>

        <Button asChild variant="outline">
          <Link href="/dashboard">
            Back to dashboard
          </Link>
        </Button>
      </div>
    </section>
  );
}
