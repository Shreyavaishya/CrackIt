import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ArrowLeft,
  Clock3,
  ListChecks,
} from "lucide-react";

import Agent from "@/components/Agent";

import { getInterviewById } from "@/lib/actions/general.action";
import { getWorkspaceUser } from "@/lib/dashboard";

export default async function InterviewDetails({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    recover?: string | string[];
    fresh?: string | string[];
  }>;
}) {
  const [{ id }, query] = await Promise.all([
    params,
    searchParams,
  ]);

  const user = await getWorkspaceUser();
  const interview = await getInterviewById(id);

  if (!interview || interview.userId !== user.id) {
    redirect("/dashboard");
  }

  const requestedRecovery = query.recover;
  const requestedFresh = query.fresh;

  if (
    (requestedFresh !== undefined &&
      requestedFresh !== "1") ||
    (requestedFresh !== undefined &&
      requestedRecovery !== undefined)
  ) {
    redirect("/history");
  }

  const freshPractice = requestedFresh === "1";

  const parsedRecovery =
    z.uuid().safeParse(requestedRecovery);

  if (
    requestedRecovery !== undefined &&
    !parsedRecovery.success
  ) {
    redirect("/history");
  }

  const recoveryAttemptId = parsedRecovery.success
    ? parsedRecovery.data
    : null;

  const duration = interview.duration ?? 15;

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to dashboard
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Practice session
          </p>

          <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">
            {interview.role}
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {interview.level} &middot; {interview.type} interview
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
            <Clock3 className="size-4 text-muted-foreground" />
            {duration} minutes
          </span>

          <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
            <ListChecks className="size-4 text-muted-foreground" />
            {interview.questions.length} questions
          </span>
        </div>
      </header>

      {interview.techstack.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {interview.techstack.map((technology, index) => (
            <span
              key={`${technology}-${index}`}
              className="max-w-full break-all rounded-md border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground"
            >
              {technology}
            </span>
          ))}
        </div>
      )}

      <Agent
        key={`${user.id}:${id}:${freshPractice ? "fresh" : recoveryAttemptId ?? "default"}`}
        recoveryAttemptId={recoveryAttemptId}
        freshPractice={freshPractice}
        interviewId={id}
        userId={user.id}
        userName={user.name}
        initialDuration={duration}
      />
    </section>
  );
}
