
import "server-only";

import { db } from "@/firebase/admin";
import { getWorkspaceUser } from "@/lib/dashboard";

export interface HistoryAttempt {
  id: string;
  interviewId: string;
  role: string;
  level: string;
  type: string;
  techstack: string[];
  totalScore: number | null;
  durationSeconds: number | null;
  createdAt: string | null;
}

function normalizeDate(value: unknown): string | null {
  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    date = value.toDate();
  } else if (
    typeof value === "string" ||
    typeof value === "number"
  ) {
    date = new Date(value);
  } else {
    return null;
  }

  return Number.isFinite(date.getTime())
    ? date.toISOString()
    : null;
}

function normalizeScore(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    return null;
  }

  return value;
}

function normalizeDuration(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return null;
  }

  return Math.floor(value);
}

function normalizeText(
  value: unknown,
  fallback: string
): string {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : fallback;
}

export async function getHistoryData() {
  const user = await getWorkspaceUser();

  const [interviewSnapshot, feedbackSnapshot] =
    await Promise.all([
      db
        .collection("interviews")
        .where("userId", "==", user.id)
        .get(),

      db
        .collection("feedback")
        .where("userId", "==", user.id)
        .select(
          "interviewId",
          "totalScore",
          "durationSeconds",
          "createdAt"
        )
        .get(),
    ]);

  const interviews = new Map(
    interviewSnapshot.docs.map((document) => [
      document.id,
      document.data(),
    ])
  );

  const attempts: HistoryAttempt[] = [];

  for (const document of feedbackSnapshot.docs) {
    const feedback = document.data();

    if (typeof feedback.interviewId !== "string") {
      continue;
    }

    const interview = interviews.get(
      feedback.interviewId
    );

    if (!interview || interview.userId !== user.id) {
      continue;
    }

    attempts.push({
      id: document.id,

      interviewId: feedback.interviewId,

      role: normalizeText(
        interview.role,
        "Practice interview"
      ),

      level: normalizeText(
        interview.level,
        "Not specified"
      ),

      type: normalizeText(
        interview.type,
        "Not specified"
      ),

      techstack: Array.isArray(interview.techstack)
        ? interview.techstack.filter(
            (item: unknown): item is string =>
              typeof item === "string"
          )
        : [],

      totalScore: normalizeScore(
        feedback.totalScore
      ),

      durationSeconds: normalizeDuration(
        feedback.durationSeconds
      ),

      createdAt: normalizeDate(
        feedback.createdAt
      ),
    });
  }

  attempts.sort((a, b) => {
    const first = a.createdAt
      ? Date.parse(a.createdAt)
      : 0;

    const second = b.createdAt
      ? Date.parse(b.createdAt)
      : 0;

    return (
      second - first ||
      a.id.localeCompare(b.id)
    );
  });

  const scores = attempts
    .map((attempt) => attempt.totalScore)
    .filter(
      (score): score is number => score !== null
    );

  const durations = attempts
    .map((attempt) => attempt.durationSeconds)
    .filter(
      (duration): duration is number =>
        duration !== null
    );

  const averageScore =
    scores.length > 0
      ? Math.round(
          scores.reduce(
            (sum, score) => sum + score,
            0
          ) / scores.length
        )
      : null;

  const bestScore =
    scores.length > 0
      ? scores.reduce(
          (best, score) => Math.max(best, score),
          0
        )
      : null;

  return {
    attempts,

    stats: {
      totalAttempts: attempts.length,

      scoredAttempts: scores.length,

      averageScore,

      bestScore,

      practiceSeconds: durations.reduce(
        (sum, duration) => sum + duration,
        0
      ),

      hasPracticeTime: durations.length > 0,
    },
  };
}
