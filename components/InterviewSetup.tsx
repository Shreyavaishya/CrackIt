
"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BriefcaseBusiness,
  Check,
  Clock3,
  Code2,
  Layers3,
  Loader2,
  LockKeyhole,
  MessageSquare,
  Plus,
  X,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import InterviewPersonalization from "@/components/InterviewPersonalization";
import { generateInterview } from "@/lib/actions/interview.action";
import { serializeGenerationConfig } from "@/lib/interview-generation";
import { withRequestTimeout, RequestTimeoutError } from "@/lib/request-timeout";
import {
  interviewConfigSchema,
  type InterviewConfig,
} from "@/lib/schemas/interview";

const levels = [
  { value: "Fresher", description: "Starting your career" },
  { value: "Junior", description: "Early-career professional" },
  { value: "Mid-level", description: "Experienced professional" },
  { value: "Senior", description: "Advanced responsibilities" },
] as const;

const interviewTypes = [
  {
    value: "Technical",
    description: "Technical knowledge and problem solving.",
    icon: Code2,
  },
  {
    value: "Behavioral",
    description: "Experience, decisions and communication.",
    icon: MessageSquare,
  },
  {
    value: "Mixed",
    description: "A balance of technical and behavioral questions.",
    icon: Layers3,
  },
] as const;

const durations = [
  { value: 10, questions: 4 },
  { value: 15, questions: 6 },
  { value: 30, questions: 10 },
  { value: 45, questions: 15 },
] as const;

const suggestedRoles = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Product Manager",
];

const suggestedTopics = [
  "React",
  "JavaScript",
  "TypeScript",
  "Python",
  "SQL",
  "System Design",
];

const cardClass =
  "rounded-2xl border border-border bg-card p-5 sm:p-6";

function optionClass(selected: boolean) {
  return [
    "relative rounded-xl border p-3.5 text-left",
    "transition-colors duration-200",
    "focus-visible:outline-none focus-visible:ring-2",
    "focus-visible:ring-ring focus-visible:ring-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-60",
    selected
      ? "border-primary bg-primary/5"
      : "border-border bg-card hover:border-primary/40 hover:bg-muted/40",
  ].join(" ");
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
        {number}
      </span>

      <div>
        <h2 className="text-base font-semibold text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function InterviewSetup() {
  const router = useRouter();
  const submitting = useRef(false);

  const [role, setRole] = useState("");

  const [level, setLevel] =
    useState<InterviewConfig["level"]>("Junior");

  const [type, setType] =
    useState<InterviewConfig["type"]>("Mixed");

  const [duration, setDuration] =
    useState<InterviewConfig["duration"]>(15);

  const [topics, setTopics] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState("");
  const [topicError, setTopicError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [aiProcessingConsent, setAiProcessingConsent] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);

  const hasPersonalization = Boolean(
    resumeText.trim() || jobDescription.trim()
  );

  const questionCount =
    durations.find((item) => item.value === duration)
      ?.questions ?? 6;

  function mergeTopics(value: string): string[] | null {
    const incoming = value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (incoming.some((item) => item.length > 50)) {
      setTopicError("Each topic must be 50 characters or fewer.");
      return null;
    }

    const combined = [...topics];

    for (const item of incoming) {
      const exists = combined.some(
        (topic) => topic.toLowerCase() === item.toLowerCase()
      );

      if (!exists) {
        combined.push(item);
      }
    }

    if (combined.length > 15) {
      setTopicError("You can add up to 15 topics.");
      return null;
    }

    setTopicError("");
    return combined;
  }

  function addTopics(value: string) {
    const combined = mergeTopics(value);

    if (combined === null) return;

    setTopics(combined);
    setTopicInput("");
  }

  function removeTopic(topic: string) {
    setTopics((current) =>
      current.filter((item) => item !== topic)
    );
    setTopicError("");
  }

  const generationRequestRef = useRef<{
    requestId: string;
    configuration: string;
  } | null>(null);

  const generationCompletedRef = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submitting.current ||
      generationCompletedRef.current ||
      isExtracting
    ) {
      return;
    }

    if (!aiProcessingConsent) {
      setError("Please agree to AI data processing before continuing.");
      return;
    }

    setError("");

    const finalTopics = mergeTopics(topicInput);

    if (finalTopics === null) return;

    const parsed = interviewConfigSchema.safeParse({
      aiProcessingConsent,
      role,
      level,
      type,
      duration,
      techstack: finalTopics,
      resumeText: resumeText.trim() || undefined,
      jobDescription: jobDescription.trim() || undefined,
    });

    if (!parsed.success) {
      setError("Please check your interview configuration.");
      return;
    }

    setTopics(finalTopics);
    setTopicInput("");
    submitting.current = true;
    setIsGenerating(true);

    try {
      const configuration = serializeGenerationConfig(parsed.data);

      if (
        !generationRequestRef.current ||
        generationRequestRef.current.configuration !== configuration
      ) {
        generationRequestRef.current = {
          requestId: crypto.randomUUID(),
          configuration,
        };
      }

      const result = await withRequestTimeout(
        generateInterview({
          requestId: generationRequestRef.current.requestId,
          config: parsed.data,
        }),
        120_000
      );

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      generationCompletedRef.current = true;
      generationRequestRef.current = null;

      toast.success("Your interview is ready.");

      router.push(`/interview/${result.interviewId}`);
      router.refresh();
    } catch (cause) {
      const message =
        cause instanceof RequestTimeoutError
          ? "Interview generation is taking longer than expected. Try again with the same configuration to recover your request."
          : "Something went wrong. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      submitting.current = false;
      setIsGenerating(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl animate-page-enter">
      <header className="mb-7">
        <Link
          href="/dashboard"
          className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Create your interview
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Build a practice session around your next career
          opportunity. We&apos;ll prepare questions tailored
          to your goals.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={isGenerating}
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        <fieldset
          disabled={isGenerating}
          className="min-w-0 space-y-5"
        >
          {/* Target role */}

          <section className={cardClass}>
            <SectionHeading
              number="01"
              title="Target role"
              description="Tell us what position you are preparing for."
            />

            <label
              htmlFor="role"
              className="mb-2 block text-sm font-medium"
            >
              Job title
            </label>

            <div className="relative">
              <BriefcaseBusiness className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="role"
                value={role}
                onChange={(event) =>
                  setRole(event.target.value)
                }
                placeholder="e.g. Frontend Developer"
                required
                minLength={2}
                maxLength={100}
                autoComplete="off"
                className="h-12 pl-10"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {suggestedRoles.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={role === item}
                  onClick={() => setRole(item)}
                  className={[
                    "rounded-md border px-2.5 py-1.5 text-xs",
                    "transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    role === item
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  ].join(" ")}
                >
                  {item}
                </button>
              ))}
            </div>

            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-medium">
                Experience level
              </legend>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {levels.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={level === item.value}
                    onClick={() => setLevel(item.value)}
                    className={optionClass(
                      level === item.value
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        {item.value}
                      </span>

                      {level === item.value && (
                        <Check className="size-4 shrink-0 text-primary" />
                      )}
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          {/* Interview format */}

          <section className={cardClass}>
            <SectionHeading
              number="02"
              title="Interview format"
              description="Choose the kind of questions you want to practice."
            />

            <fieldset className="space-y-2.5">
              <legend className="sr-only">
                Interview type
              </legend>

              {interviewTypes.map((item) => {
                const Icon = item.icon;
                const selected = type === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setType(item.value)}
                    className={`${optionClass(selected)} flex w-full items-center gap-3`}
                  >
                    <span
                      className={[
                        "flex size-10 shrink-0 items-center justify-center rounded-lg",
                        selected
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      ].join(" ")}
                    >
                      <Icon className="size-5" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">
                        {item.value}
                      </span>

                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {item.description}
                      </span>
                    </span>

                    <span
                      className={[
                        "flex size-5 shrink-0 items-center justify-center rounded-full border",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      ].join(" ")}
                    >
                      {selected && (
                        <Check className="size-3" />
                      )}
                    </span>
                  </button>
                );
              })}
            </fieldset>
          </section>

          {/* Optional personalization */}

          <InterviewPersonalization
            resumeText={resumeText}
            jobDescription={jobDescription}
            onResumeChange={setResumeText}
            onJobDescriptionChange={setJobDescription}
            onExtractingChange={setIsExtracting}
            disabled={isGenerating}
          />

          {/* Session preferences */}

          <section className={cardClass}>
            <SectionHeading
              number="04"
              title="Session preferences"
              description="Personalize the topics and length of your practice."
            />

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="topics"
                  className="text-sm font-medium"
                >
                  Technologies or topics
                </label>

                <span className="text-xs text-muted-foreground">
                  Optional
                </span>
              </div>

              <div className="flex gap-2">
                <Input
                  id="topics"
                  value={topicInput}
                  onChange={(event) => {
                    setTopicInput(event.target.value);
                    setTopicError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) {
                      return;
                    }

                    if (
                      event.key === "Enter" ||
                      event.key === ","
                    ) {
                      event.preventDefault();
                      addTopics(topicInput);
                    }
                  }}
                  placeholder="e.g. React, SQL"
                  maxLength={500}
                  autoComplete="off"
                  aria-invalid={Boolean(topicError)}
                  aria-describedby={
                    topicError
                      ? "topic-error"
                      : "topic-help"
                  }
                  className="min-w-0 flex-1"
                />

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addTopics(topicInput)}
                  disabled={!topicInput.trim()}
                  className="h-12 shrink-0"
                >
                  <Plus className="size-4" />
                  Add
                </Button>
              </div>

              <div
                id="topic-help"
                className="mt-2 flex justify-between gap-2 text-xs text-muted-foreground"
              >
                <span>Press Enter or separate with commas.</span>
                <span>{topics.length}/15</span>
              </div>

              {topicError && (
                <p
                  id="topic-error"
                  role="alert"
                  className="mt-2 text-xs text-destructive"
                >
                  {topicError}
                </p>
              )}

              {topics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-flex max-w-full items-center gap-2 rounded-lg border border-primary/15 bg-primary/5 px-2.5 py-1.5 text-xs font-medium text-primary"
                    >
                      <span className="break-all">
                        {topic}
                      </span>

                      <button
                        type="button"
                        aria-label={`Remove ${topic}`}
                        onClick={() => removeTopic(topic)}
                        className="shrink-0 rounded-sm p-0.5 hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <p className="mb-2 text-xs text-muted-foreground">
                  Suggested topics
                </p>

                <div className="flex flex-wrap gap-2">
                  {suggestedTopics
                    .filter(
                      (item) =>
                        !topics.some(
                          (topic) =>
                            topic.toLowerCase() ===
                            item.toLowerCase()
                        )
                    )
                    .map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          const combined = mergeTopics(
                            [topicInput, item].join(",")
                          );

                          if (combined !== null) {
                            setTopics(combined);
                            setTopicInput("");
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Plus className="size-3" />
                        {item}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <fieldset className="mt-6 border-t border-border pt-5">
              <legend className="sr-only">
                Target duration
              </legend>

              <p className="mb-3 text-sm font-medium">
                Target duration
              </p>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {durations.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={duration === item.value}
                    onClick={() => setDuration(item.value)}
                    className={optionClass(
                      duration === item.value
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Clock3 className="size-4 text-muted-foreground" />

                      {duration === item.value && (
                        <Check className="size-4 text-primary" />
                      )}
                    </div>

                    <p className="mt-3 text-lg font-semibold">
                      {item.value}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        min
                      </span>
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.questions} questions
                    </p>
                  </button>
                ))}
              </div>
            </fieldset>
          </section>
        </fieldset>

        {/* Live configuration summary */}

        <aside className="min-w-0 xl:sticky xl:top-8">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="relative overflow-hidden rounded-xl bg-primary p-4 text-primary-foreground">
              <div
                aria-hidden="true"
                className="absolute -right-10 -top-10 size-36 rounded-full border border-white/10"
              />

              <div
                aria-hidden="true"
                className="absolute -bottom-16 -right-6 size-40 rounded-full border border-white/10"
              />

              <div className="relative">
                <span className="mb-4 flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <AudioLines className="size-5" />
                </span>

                <h2 className="text-lg font-semibold">
                  Your practice session
                </h2>

                <p className="mt-1.5 text-xs leading-relaxed opacity-80">
                  A personalized interview built around
                  your configuration.
                </p>
              </div>
            </div>

            <div className="px-1 pb-1 pt-5">
              <p className="text-xs font-medium text-muted-foreground">
                Target role
              </p>

              <h3 className="mt-1 break-words text-lg font-semibold tracking-tight">
                {role.trim() || "Your target role"}
              </h3>

              <dl className="mt-5 space-y-3.5 border-y border-border py-4 text-sm">
                {[
                  ["Experience", level],
                  ["Interview type", type],
                  ["Duration", `${duration} minutes`],
                  ["Questions", String(questionCount)],
                  ["Resume", resumeText.trim() ? "Added" : "Not added"],
                  ["Job description", jobDescription.trim() ? "Added" : "Not added"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3"
                  >
                    <dt className="text-muted-foreground">
                      {label}
                    </dt>

                    <dd className="text-right font-medium">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Selected topics
                </p>

                {topics.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {topics.map((topic) => (
                      <span
                        key={topic}
                        className="max-w-full break-all rounded-md bg-muted px-2 py-1 text-xs"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Questions will be based on your role
                    and experience.
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 rounded-xl border border-border bg-background p-3">
                <p className="text-xs font-semibold">
                  AI data processing
                </p>

                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Your interview configuration and any resume or
                  job description you provide will be processed
                  by Google Gemini to generate interview questions.
                  Avoid including unnecessary personal information.
                </p>

                <label className="mt-3 flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={aiProcessingConsent}
                    disabled={isGenerating}
                    onChange={(event) =>
                      setAiProcessingConsent(event.target.checked)
                    }
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />

                  <span className="text-xs leading-relaxed">
                    I agree to the AI processing described above.
                  </span>
                </label>

                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs font-medium text-primary underline underline-offset-4"
                >
                  Privacy policy
                </Link>
              </div>

              <Button
                type="submit"
                disabled={
                  isGenerating ||
                  isExtracting ||
                  !aiProcessingConsent ||
                  role.trim().length < 2
                }
                className="mt-5 h-12 w-full gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="size-4 motion-safe:animate-spin" />
                    Preparing interview...
                  </>
                ) : (
                  <>
                    {hasPersonalization
                      ? "Generate personalized interview"
                      : "Generate interview"}
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>

              {isGenerating && (
                <div
                  role="status"
                  className="mt-3 rounded-lg bg-muted p-3"
                >
                  <div className="h-1 overflow-hidden rounded-full bg-primary/10">
                    <div className="h-full w-full rounded-full bg-primary/60 motion-safe:animate-pulse" />
                  </div>

                  <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">
                    Preparing questions tailored to your
                    role. This may take a moment.
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <LockKeyhole className="size-3.5 shrink-0" />
                Private interview session
              </div>
            </div>
          </div>

          <p className="mt-4 px-2 text-center text-xs leading-relaxed text-muted-foreground">
            You&apos;ll be able to start your live voice
            interview once your questions are ready.
          </p>
        </aside>
      </form>
    </section>
  );
}
