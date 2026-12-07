
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  AudioLines,
} from "lucide-react";

import Brand from "@/components/Brand";
import { isAuthenticated } from "@/lib/actions/auth.action";

const features = [
  "Real-time voice interviews",
  "Personalized practice sessions",
  "Detailed, actionable feedback",
];

const waveform = [
  12, 24, 36, 20, 48, 64, 32, 18,
  46, 72, 38, 24, 48, 80, 42, 28,
  54, 88, 48, 32, 60, 44, 22, 36,
  58, 38, 20, 46, 30, 18, 28, 12,
];

export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const authenticated = await isAuthenticated();

  if (authenticated) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">

      {/* Navigation */}
      <header className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-5 sm:px-10">
        <Brand />

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-8 px-5 pb-5 sm:px-10 sm:pb-10 lg:grid-cols-[1fr_1fr]">

        {/* Brand panel */}
        <aside className="relative hidden min-h-[600px] flex-col justify-between overflow-hidden rounded-2xl bg-primary p-10 text-primary-foreground lg:flex xl:p-14">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 -top-40 size-[450px] rounded-full border border-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-[450px] rounded-full border border-white/10"
          />

          <div className="relative flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-white/80">
            <AudioLines className="size-5" />
            Practice with purpose
          </div>

          <div className="relative animate-enter py-12">
            <h2 className="max-w-lg text-4xl font-semibold leading-[1.15] tracking-[-0.045em] xl:text-5xl">
              Preparation changes everything.
            </h2>

            <p className="mt-5 max-w-sm text-base leading-relaxed text-white/80">
              A little practice today.
              More confidence tomorrow.
            </p>

            <div
              aria-hidden="true"
              className="mt-12 flex h-24 items-center gap-1.5"
            >
              {waveform.map((height, index) => (
                <span
                  key={index}
                  className="preview-wave w-1.5 rounded-full bg-white/65"
                  style={{
                    height: `${height}px`,
                    animationDelay: `${index * 55}ms`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="relative space-y-4 border-t border-white/15 pt-7">
            {features.map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3 text-sm text-white/90"
              >
                <CheckCircle2 className="size-4 shrink-0 text-white/70" />
                {feature}
              </div>
            ))}
          </div>
        </aside>

        {/* Authentication form */}
        <section className="flex items-center justify-center py-10 sm:py-14 lg:px-8">
          <div className="w-full max-w-[420px] animate-enter">
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
