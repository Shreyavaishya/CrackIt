import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import Brand from "@/components/Brand";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how CrackIt collects, processes and manages your personal information.",
};

const sections = [
  {
    title: "1. Information we collect",
    paragraphs: [
      "When you create an account, CrackIt collects your name, email address and authentication identifier.",
      "When you use interview practice features, we may store interview configurations, generated questions, transcripts, feedback reports, session durations and usage records.",
      "If you choose to personalize an interview, you may provide resume text and job descriptions.",
    ],
  },
  {
    title: "2. How we use your information",
    paragraphs: [
      "We use your information to authenticate your account, generate personalized interviews, provide real-time interview practice, produce feedback and display your performance history.",
      "Usage records help us enforce service limits and protect the platform against abuse.",
    ],
  },
  {
    title: "3. Artificial intelligence processing",
    paragraphs: [
      "CrackIt uses Google Gemini to generate interview questions, conduct voice interviews and produce performance feedback.",
      "Depending on the features you use, interview configurations, resume text, job descriptions, microphone audio and interview transcripts may be processed by Google Gemini.",
      "Avoid submitting confidential documents, passwords, financial information or unnecessary sensitive personal information.",
      "AI-generated questions, scores and recommendations may contain inaccuracies. They are intended for educational practice and are not professional hiring decisions.",
    ],
  },
  {
    title: "4. Resume and job description processing",
    paragraphs: [
      "Supported PDF resumes are processed in your browser to extract text.",
      "When you generate a personalized interview, the extracted text and job description may be sent to Gemini.",
      "CrackIt does not intentionally store the original PDF or full resume text in its interview database. Generated questions and professional context summaries may be retained and may contain information derived from your resume.",
    ],
  },
  {
    title: "5. Microphone and voice interviews",
    paragraphs: [
      "Live voice interviews require microphone permission. Audio is transmitted to Google Gemini during an active voice session.",
      "Interview transcripts may be stored to generate feedback and maintain your practice history.",
      "CrackIt does not intentionally store raw microphone recordings in its application database.",
      "You can stop the interview or revoke microphone access through your browser.",
    ],
  },
  {
    title: "6. Authentication and service providers",
    paragraphs: [
      "CrackIt uses Firebase Authentication and Firestore for account authentication and application data storage.",
      "Google Gemini processes information required for AI-powered features.",
      "These providers may process or retain information according to their applicable terms, privacy policies and service configurations.",
    ],
  },
  {
    title: "7. Cookies and browser storage",
    paragraphs: [
      "CrackIt uses authentication cookies and browser storage to maintain account sessions and support application functionality.",
      "During voice interviews, temporary transcript checkpoints may be stored in your browser session storage to help recover conversations after an accidental refresh or interruption.",
      "These checkpoints are intended for recovery within the same browser tab and expire for recovery purposes after two hours without an update. Expired checkpoints are removed when checked by the application.",
      "Temporary checkpoints contain transcript text, an interview attempt identifier and elapsed duration. They do not contain raw microphone recordings or Gemini access credentials.",
      "Disabling essential authentication storage may prevent certain features from working correctly.",
    ],
  },
  {
    title: "8. Data retention and deletion",
    paragraphs: [
      "Saved interview records are retained to provide your practice history and performance reports until they are deleted or otherwise removed.",
      "Account settings provide controls for managing interview history and requesting account deletion.",
      "Account deletion is designed to remove associated records from CrackIt's active application database and authentication system.",
      "Minimal deletion records may be retained to prevent deleted accounts from being recreated by older requests.",
      "Deletion from CrackIt's active systems does not necessarily remove information retained in provider systems, backups or legally required records.",
    ],
  },
  {
    title: "9. Data security",
    paragraphs: [
      "CrackIt uses authenticated server sessions, server-side ownership checks and restricted database access to help protect personal information.",
      "No internet-based service can guarantee absolute security.",
    ],
  },
  {
    title: "10. Changes to this policy",
    paragraphs: [
      "This policy may be updated as CrackIt's features, service providers and data handling practices change.",
      "The latest version will be available on this page.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Brand />

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        <div className="animate-page-enter">
          <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
            <ShieldCheck
              className="size-6"
              aria-hidden="true"
            />
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
            Your data matters
          </p>

          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Privacy policy
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Understand what information CrackIt collects,
            how it is used and how you can manage your data.
          </p>

          <p className="mt-4 text-xs text-muted-foreground">
            Last updated: December 13, 2026
          </p>
        </div>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {sections.map((section) => (
            <section
              key={section.title}
              className="py-7"
            >
              <h2 className="text-lg font-semibold tracking-tight">
                {section.title}
              </h2>

              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-7 text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-semibold">
            Manage your information
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Sign in to your account to review your saved
            interview records and available privacy controls.
          </p>

          <Link
            href="/settings"
            className="mt-4 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Open account settings
          </Link>
        </section>

        <footer className="mt-10 text-xs text-muted-foreground">
          CrackIt - AI-powered interview practice.
        </footer>
      </main>
    </div>
  );
}
