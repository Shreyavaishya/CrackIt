import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

import Brand from "@/components/Brand";
import DeleteAccountButton from "@/components/DeleteAccountButton";

export const metadata: Metadata = {
  title: "Resume account deletion",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AccountDeletionPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Brand />

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </header>

      <main className="mx-auto flex max-w-lg flex-col px-5 py-12 sm:py-20">
        <section className="animate-page-enter rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <AlertTriangle className="size-6" />
          </div>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            Resume account deletion
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            If your account deletion was interrupted,
            you can authenticate again and continue
            removing the remaining account data.
          </p>

          <div className="mt-5 rounded-lg border border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
            Use the email address and password associated
            with the account you requested to delete.
            If authentication has already been removed,
            you may no longer be able to sign in.
          </div>

          <div className="mt-6">
            <DeleteAccountButton recovery />
          </div>

          <div className="mt-6 border-t border-border pt-5 text-sm">
            <Link
              href="/sign-in"
              className="font-medium text-primary hover:underline"
            >
              Return to sign in
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
