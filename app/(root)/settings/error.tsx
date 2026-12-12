"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SettingsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto max-w-4xl py-12">
      <div
        role="alert"
        className="rounded-xl border border-border bg-card p-8 text-center"
      >
        <AlertCircle
          className="mx-auto size-8 text-muted-foreground"
          aria-hidden="true"
        />

        <h1 className="mt-4 text-xl font-semibold">
          Unable to load settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong while loading your account.
          Please try again.
        </p>

        <Button
          type="button"
          className="mt-6"
          onClick={reset}
        >
          Try again
        </Button>
      </div>
    </section>
  );
}
