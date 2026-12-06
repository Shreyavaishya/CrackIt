
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import Agent from "@/components/Agent";

import { getInterviewById } from "@/lib/actions/general.action";
import { getCurrentUser } from "@/lib/actions/auth.action";

export default async function InterviewDetails({
  params,
}: RouteParams) {
  const { id } = await params;

  const user = await getCurrentUser();

  if (!user) redirect("/sign-in");

  const interview = await getInterviewById(id);

  if (!interview || interview.userId !== user.id) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">

      <Link
        href="/dashboard"
        className="flex w-fit items-center gap-2 text-sm opacity-60 transition-opacity hover:opacity-100"
      >
        <ArrowLeft className="size-4" />
        Back to dashboard
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider opacity-50">
            Practice session
          </p>

          <h1 className="text-2xl font-semibold">
            {interview.role}
          </h1>

          <p className="text-sm opacity-60">
            {interview.level} Â· {interview.type} interview
          </p>
        </div>

        <span className="rounded-full border border-current/10 px-3 py-1 text-xs">
          {interview.questions.length} questions
        </span>

      </header>

      {interview.techstack.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {interview.techstack.map((technology, index) => (
            <span
              key={`${technology}-${index}`}
              className="rounded-lg border border-current/10 px-3 py-1.5 text-xs opacity-70"
            >
              {technology}
            </span>
          ))}
        </div>
      )}

      <Agent
        interviewId={id}
        userName={user.name}
      />

    </div>
  );
}

