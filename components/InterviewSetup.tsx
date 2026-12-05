
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { generateInterview } from "@/lib/actions/interview.action";

import type {
  InterviewConfig,
} from "@/lib/schemas/interview";

const levels = [
  "Fresher",
  "Junior",
  "Mid-level",
  "Senior",
] as const;

const interviewTypes = [
  "Technical",
  "Behavioral",
  "Mixed",
] as const;

const durations = [10, 15, 30, 45] as const;

const fieldClass =
  "w-full rounded-xl border border-white/15 " +
  "bg-transparent px-4 py-3 outline-none " +
  "focus:border-primary-200 disabled:opacity-50";

export default function InterviewSetup() {
  const router = useRouter();

  const [role, setRole] = useState("");
  const [level, setLevel] =
    useState<InterviewConfig["level"]>("Junior");

  const [type, setType] =
    useState<InterviewConfig["type"]>("Mixed");

  const [duration, setDuration] =
    useState<InterviewConfig["duration"]>(15);

  const [techstack, setTechstack] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isGenerating) return;

    setError("");
    setIsGenerating(true);

    try {
      const result = await generateInterview({
        role,
        level,
        type,
        duration,
        techstack: [
          ...new Set(
            techstack
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          ),
        ],
      });

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Your interview is ready.");

      router.push(`/interview/${result.interviewId}`);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-2xl py-6">
      <div className="mb-8 space-y-2">
        <p className="text-sm opacity-60">
          Practice / New interview
        </p>

        <h1 className="text-3xl font-semibold">
          Create your interview
        </h1>

        <p className="text-sm opacity-70">
          Customize your practice session and generate
          questions tailored to your goals.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6"
      >
        <fieldset
          disabled={isGenerating}
          className="flex flex-col gap-6"
        >
          <div className="space-y-2">
            <label
              htmlFor="role"
              className="text-sm font-medium"
            >
              Target role
            </label>

            <input
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Frontend Developer"
              required
              minLength={2}
              maxLength={100}
              className={fieldClass}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="level"
              className="text-sm font-medium"
            >
              Experience level
            </label>

            <select
              id="level"
              value={level}
              onChange={(e) =>
                setLevel(
                  e.target.value as InterviewConfig["level"]
                )
              }
              className={fieldClass}
            >
              {levels.map((item) => (
                <option
                  key={item}
                  value={item}
                  className="bg-neutral-900 text-white"
                >
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Interview type
            </p>

            <div className="grid grid-cols-3 gap-3">
              {interviewTypes.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={type === item}
                  onClick={() => setType(item)}
                  className={`rounded-xl border px-3 py-4
                    text-sm transition-colors ${
                    type === item
                      ? "border-primary-200 bg-primary-200/10"
                      : "border-white/15 hover:bg-white/5"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="techstack"
              className="text-sm font-medium"
            >
              Technologies or topics (optional)
            </label>

            <input
              id="techstack"
              value={techstack}
              onChange={(e) => setTechstack(e.target.value)}
              placeholder="React, TypeScript, CSS"
              maxLength={500}
              className={fieldClass}
            />

            <p className="text-xs opacity-60">
              Separate each technology with a comma.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Target duration
            </p>

            <div className="grid grid-cols-4 gap-2">
              {durations.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={duration === item}
                  onClick={() => setDuration(item)}
                  className={`rounded-xl border px-2 py-3
                    text-sm transition-colors ${
                    duration === item
                      ? "border-primary-200 bg-primary-200/10"
                      : "border-white/15 hover:bg-white/5"
                  }`}
                >
                  {item} min
                </button>
              ))}
            </div>
          </div>
        </fieldset>

        <div className="rounded-xl border border-white/10 p-5">
          <p className="mb-2 text-xs uppercase tracking-wider opacity-60">
            Interview summary
          </p>

          <h3 className="text-lg font-medium">
            {role.trim() || "Your target role"}
          </h3>

          <p className="mt-2 text-sm opacity-70">
            {level} · {type} · {duration} minutes
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30
              bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={isGenerating || role.trim().length < 2}
          className="btn-primary flex min-h-12 w-full
            items-center justify-center gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Preparing your interview...
            </>
          ) : (
            <>
              Generate interview
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        {isGenerating && (
          <p
            role="status"
            className="text-center text-sm opacity-60"
          >
            AI is preparing questions based on your
            selected role and experience.
          </p>
        )}
      </form>
    </section>
  );
}