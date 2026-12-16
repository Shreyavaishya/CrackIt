import type { Metadata } from "next";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Mic,
  PhoneOff,
  SlidersHorizontal,
  ClipboardCheck,
  Check,
  Clock3,
  MessageSquare,
  Target,
  ChevronRight,
} from "lucide-react";

import Brand from "@/components/Brand";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const features = [
  {
    icon: AudioLines,
    title: "Practice out loud.",
    description:
      "Have natural, real-time conversations with an AI interviewer that listens and responds to your answers.",
  },
  {
    icon: SlidersHorizontal,
    title: "Make it relevant.",
    description:
      "Customize your role, experience level and technologies. Optionally add your resume or job description for more relevant questions.",
  },
  {
    icon: ClipboardCheck,
    title: "Know what to improve.",
    description:
      "Get detailed feedback, suggested answers and practical next steps after your interview.",
  },
];

const steps = [
  {
    number: "01",
    title: "Set your goal",
    description:
      "Choose the role you want to prepare for and customize your interview.",
  },
  {
    number: "02",
    title: "Have a conversation",
    description:
      "Allow microphone access when you're ready, answer questions naturally, and practice handling follow-ups.",
  },
  {
    number: "03",
    title: "Review and improve",
    description:
      "Understand your strengths, identify gaps and practice again.",
  },
];

const waveform = [
  12, 20, 34, 18, 42, 58, 32, 18,
  46, 64, 38, 24, 48, 70, 42, 28,
  54, 76, 48, 32, 60, 44, 22, 36,
  58, 38, 20, 46, 30, 18, 28, 12,
];

function InterviewPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_20px_60px_-35px_rgba(25,36,30,0.3)]">

        {/* Preview header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <AudioLines className="size-5" />
            </div>

            <div>
              <p className="text-sm font-semibold">
                Frontend Developer
              </p>
              <p className="text-xs text-muted-foreground">
                Technical interview
              </p>
            </div>
          </div>

          <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-primary">
            Preview
          </span>
        </div>

        {/* Voice visual */}
        <div className="p-5 sm:p-6">
          <div className="rounded-xl border border-border bg-background px-4 py-5">
            <div className="mb-5 flex items-center justify-center gap-2">
              <span className="size-2 rounded-full bg-primary" />

              <span className="text-xs font-medium text-muted-foreground">
                AI interviewer
              </span>
            </div>

            <div
              aria-hidden="true"
              className="flex h-16 items-center justify-center gap-[3px] sm:gap-1"
            >
              {waveform.map((height, index) => (
                <span
                  key={index}
                  className="preview-wave w-[3px] rounded-full bg-primary sm:w-1"
                  style={{
                    height: `${height}px`,
                    animationDelay: `${index * 45}ms`,
                  }}
                />
              ))}
            </div>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Listening. Thinking. Responding.
            </p>
          </div>

          {/* Example transcript */}
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <MessageSquare className="size-3.5" />
              Example conversation
            </div>

            <div className="rounded-xl bg-secondary/70 p-4">
              <p className="mb-1.5 text-xs font-semibold text-primary">
                Interviewer
              </p>

              <p className="text-sm leading-relaxed">
                Can you explain how React handles state
                updates?
              </p>
            </div>

            <div className="ml-5 rounded-xl border border-border p-4">
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                You
              </p>

              <p className="text-sm leading-relaxed">
                React schedules a re-render when a
                component&apos;s state changes...
              </p>
            </div>
          </div>
        </div>

        {/* Decorative preview controls */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between border-t border-border px-5 py-4 sm:px-6"
        >
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock3 className="size-4" />
            04:32
          </div>

          <div className="flex gap-2">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
              <Mic className="size-4" />
            </span>

            <span className="flex size-10 items-center justify-center rounded-full bg-danger-surface text-destructive">
              <PhoneOff className="size-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-lg shadow-black/5 xl:flex">
        <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-primary">
          <Check className="size-4" />
        </span>

        <div>
          <p className="text-xs font-semibold">
            Practice with purpose
          </p>
          <p className="text-[11px] text-muted-foreground">
            Improve with every attempt
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">

      {/* Navigation */}
      <header className="border-b border-border">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12"
        >
          <Brand />

          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>

            <a
              href="#how-it-works"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" asChild>
              <Link href="/sign-in">Sign in</Link>
            </Button>

            <Button asChild className="hidden sm:inline-flex">
              <Link href="/sign-up">
                Get started
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_1fr] lg:px-12 lg:py-14">

          <div className="animate-enter">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
              <span className="size-1.5 rounded-full bg-primary" />

              <span className="text-xs font-medium text-primary">
                Live AI mock interviews
              </span>
            </div>

            <h1 className="max-w-xl text-[clamp(2.8rem,5vw,4.8rem)] font-semibold leading-[1.08] tracking-[-0.055em]">
              Your next interview
              <span className="block text-primary">
                starts here.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Practice realistic voice interviews with AI,
              get personalized feedback on your answers,
              and prepare for your next opportunity.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link href="/sign-up">
                  Start practicing
                  <ArrowRight />
                </Link>
              </Button>

              <Button variant="outline" size="lg" asChild>
                <a href="#how-it-works">
                  How it works
                </a>
              </Button>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" />
                Real-time voice
              </span>

              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" />
                Personalized feedback
              </span>
            </div>
          </div>

          <div className="animate-enter [animation-delay:120ms]">
            <InterviewPreview />
          </div>
        </section>

        {/* Feature section */}
        <section
          id="features"
          className="scroll-mt-8 border-y border-border bg-card"
        >
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
            <div className="max-w-2xl">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
                Built for better practice
              </p>

              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                More than a list of questions.
              </h2>

              <p className="mt-4 text-base text-muted-foreground">
                A focused space to practice, reflect,
                and prepare for the conversations
                that matter.
              </p>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {features.map((feature) => (
                <article
                  key={feature.title}
                  className="rounded-2xl border border-border bg-background p-7 transition-colors duration-200 hover:border-primary/40"
                >
                  <div className="mb-7 flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                    <feature.icon
                      className="size-6"
                      strokeWidth={1.7}
                    />
                  </div>

                  <h3 className="text-xl font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl scroll-mt-8 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
        >
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1fr]">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
                How it works
              </p>

              <h2 className="max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">
                Small steps.
                <br />
                Meaningful progress.
              </h2>

              <p className="mt-4 max-w-sm text-base text-muted-foreground">
                From your first practice session to
                your next opportunity.
              </p>
            </div>

            <div>
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="flex gap-5 border-b border-border py-6 first:pt-0 last:border-b-0"
                >
                  <span className="pt-1 text-sm font-semibold text-primary">
                    {step.number}
                  </span>

                  <div className="flex-1">
                    <h3 className="text-xl font-semibold">
                      {step.title}
                    </h3>

                    <p className="mt-2 leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>

                  <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
<section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-12">
  <div className="flex flex-col gap-8 rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 lg:flex-row lg:items-center lg:justify-between">

    <div>
      <div className="mb-4 flex items-center gap-2 text-sm text-white/80">
        <Target className="size-4" />
        Your next step
      </div>

      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Confidence comes with practice.
      </h2>

      <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
        Take the first step toward feeling more
        prepared for your next interview.
      </p>
    </div>

    <Button
      size="lg"
      asChild
      className="w-fit shrink-0 bg-white text-primary hover:bg-white/90"
    >
      <Link href="/sign-up">
        Start your first interview
        <ArrowUpRight />
      </Link>
    </Button>

  </div>
</section>

      </main>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Brand />

          <p className="text-xs text-muted-foreground">
            Practice with purpose.
          </p>

          <div className="flex flex-wrap gap-5 text-xs text-muted-foreground">
            <Link href="/privacy" className="hover:text-primary">
              Privacy policy
            </Link>

            <Link href="/account-deletion" className="hover:text-primary">
              Account deletion
            </Link>

            <Link href="/sign-in" className="hover:text-primary">
              Sign in
            </Link>

            <Link href="/sign-up" className="hover:text-primary">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
