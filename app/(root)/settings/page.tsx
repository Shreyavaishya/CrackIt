import type { Metadata } from "next";
import Link from "next/link";

import {
  UserRound,
  ShieldCheck,
  Database,
  ArrowUpRight,
  LockKeyhole,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import DeleteHistoryButton from "@/components/DeleteHistoryButton";
import DeleteAccountButton from "@/components/DeleteAccountButton";
import { getWorkspaceUser } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Account settings",
};

export default async function SettingsPage() {
  const user = await getWorkspaceUser();

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <section className="animate-page-enter mx-auto max-w-4xl space-y-7 pb-10">
      <header>
        <p className="mb-2 text-xs text-muted-foreground">
          Workspace / Settings
        </p>

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage your account, privacy and personal data.
        </p>
      </header>

      {/* Profile */}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Your profile
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Your personal account information.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4 rounded-xl bg-background p-4">
          <div
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-lg font-semibold text-primary"
          >
            {initials || "C"}
          </div>

          <div className="min-w-0">
            <p className="break-words font-semibold">
              {user.name}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Personal account
            </p>
          </div>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="mb-2 text-sm font-medium">
              Full name
            </dt>

            <dd className="break-words rounded-lg border border-border bg-background px-4 py-3 text-sm">
              {user.name}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="mb-2 text-sm font-medium">
              Email address
            </dt>

            <dd className="break-all rounded-lg border border-border bg-background px-4 py-3 text-sm">
              {user.email || "Not available"}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-xs text-muted-foreground">
          Profile information is currently read-only.
        </p>
      </section>

      {/* Privacy and security */}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Privacy and security
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Understand how your account and data are handled.
            </p>
          </div>
        </div>

        <div className="mt-6 divide-y divide-border">
          <div className="flex items-start gap-3 pb-5">
            <LockKeyhole
              className="mt-1 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />

            <div>
              <h3 className="text-sm font-medium">
                Account authentication
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Your account uses Firebase Authentication
                and protected server sessions.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-5">
            <Database
              className="mt-1 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />

            <div>
              <h3 className="text-sm font-medium">
                Private interview data
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Your personal interviews, transcripts and
                performance reports are restricted to your
                account within CrackIt. Interview information
                is processed by Google Gemini to provide
                AI-powered practice and feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Data management */}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
        <h2 className="text-lg font-semibold">
          Manage your data
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Review and manage your saved interview records.
        </p>

        <div className="mt-5 divide-y divide-border">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">
                Saved interviews
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Manage interview configurations and associated reports.
              </p>
            </div>

            <Button variant="outline" asChild>
              <Link href="/dashboard">
                View interviews
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">
                Interview history
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Review or delete individual completed attempts.
              </p>
            </div>

            <Button variant="outline" asChild>
              <Link href="/history">
                View history
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Account deletion will be connected in Phase 7B.4 */}

      <section className="rounded-xl border border-red-200 bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-red-700">
              Danger zone
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Permanent changes to your account and data.
            </p>
          </div>
        </div>

        <div className="mt-6 divide-y divide-border">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">
                Delete all interview history
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Permanently remove saved interviews,
                transcripts and feedback while keeping
                your account.
              </p>
            </div>

            <DeleteHistoryButton />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">
                Delete your account
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Permanently remove your account and
                associated interview data.
                Password confirmation is required.
              </p>
            </div>

            <DeleteAccountButton email={user.email} />
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
        <span>
          CrackIt is an AI-powered interview practice platform.
        </span>

        <Link
          href="/privacy"
          className="font-medium text-primary hover:underline"
        >
          Privacy policy
        </Link>
      </footer>
    </section>
  );
}



