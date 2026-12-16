import "server-only";

import { db } from "@/firebase/admin";
import { getWorkspaceUser } from "@/lib/dashboard";
import { feedbackCategories } from "@/lib/schemas/feedback";
import {
  discoverPendingFeedbackForInterviews,
  type PendingFeedbackAttempt,
} from "@/lib/feedback-discovery";

export type SkillName = (typeof feedbackCategories)[number];

export interface HistorySkillScore {
  name: SkillName;
  score: number;
}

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
  categoryScores?: HistorySkillScore[];
}

export interface HistoryPendingAttempt extends HistoryAttempt {
  recoveryAttemptId: string;
  recoveryStatus: PendingFeedbackAttempt["status"];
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
    const converted = value.toDate();

    if (!(converted instanceof Date)) {
      return null;
    }

    date = converted;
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

function normalizeCategoryScores(
  value: unknown
): HistorySkillScore[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const scores: HistorySkillScore[] = [];
  const seen = new Set<SkillName>();

  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.name !== "string"
    ) {
      continue;
    }

    const name = feedbackCategories.find(
      (category) => category === item.name
    );

    const score = normalizeScore(item.score);

    if (!name || score === null || seen.has(name)) {
      continue;
    }

    seen.add(name);
    scores.push({ name, score });
  }

  return scores;
}

export async function getHistoryAttempts(
  options: { includeSkills?: boolean } = {}
) {
  const user = await getWorkspaceUser();

  const feedbackFields = [
    "interviewId",
    "totalScore",
    "durationSeconds",
    "createdAt",
  ];

  if (options.includeSkills) {
    feedbackFields.push("categoryScores");
  }

  const [interviewSnapshot, feedbackSnapshot] =
    await Promise.all([
      db
        .collection("interviews")
        .where("userId", "==", user.id)
        .select(
          "userId",
          "role",
          "level",
          "type",
          "techstack"
        )
        .get(),

      db
        .collection("feedback")
        .where("userId", "==", user.id)
        .select(...feedbackFields)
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

      ...(options.includeSkills
        ? {
            categoryScores: normalizeCategoryScores(
              feedback.categoryScores
            ),
          }
        : {}),
    });
  }

  return attempts;
}

export async function getHistoryData(
  options: { includeSkills?: boolean } = {}
) {
  const attempts = await getHistoryAttempts(options);

  attempts.sort((a, b) => {
    if (!a.createdAt && b.createdAt) return 1;
    if (!b.createdAt && a.createdAt) return -1;

    const first = a.createdAt
      ? Date.parse(a.createdAt)
      : 0;

    const second = b.createdAt
      ? Date.parse(b.createdAt)
      : 0;

    return second - first || a.id.localeCompare(b.id);
  });

  let scoredAttempts = 0;
  let scoreSum = 0;
  let bestScore: number | null = null;
  let practiceSeconds = 0;
  let hasPracticeTime = false;

  for (const attempt of attempts) {
    if (attempt.totalScore !== null) {
      scoredAttempts += 1;
      scoreSum += attempt.totalScore;

      bestScore =
        bestScore === null
          ? attempt.totalScore
          : Math.max(bestScore, attempt.totalScore);
    }

    if (attempt.durationSeconds !== null) {
      practiceSeconds += attempt.durationSeconds;
      hasPracticeTime = true;
    }
  }

  const averageScore =
    scoredAttempts > 0
      ? Math.round(scoreSum / scoredAttempts)
      : null;
  return {
    attempts,

    stats: {
      totalAttempts: attempts.length,
      scoredAttempts,
      averageScore,
      bestScore,
      practiceSeconds,
      hasPracticeTime,
    },
  };
}

export async function getPendingHistoryData(): Promise<{
  attempts: HistoryPendingAttempt[];
  recoveryUnavailable: boolean;
}> {
  const user = await getWorkspaceUser();

  try {
    const snapshot = await db
      .collection("interviews")
      .where("userId", "==", user.id)
      .select(
        "userId",
        "role",
        "level",
        "type",
        "techstack"
      )
      .get();

    const interviews = new Map(
      snapshot.docs
        .filter(
          (document) =>
            document.data().userId === user.id
        )
        .map((document) => [
          document.id,
          document.data(),
        ])
    );

    const recovery =
      await discoverPendingFeedbackForInterviews(
        Array.from(interviews.keys())
      );

    if (!recovery.success) {
      return {
        attempts: [],
        recoveryUnavailable: true,
      };
    }

    const attempts: HistoryPendingAttempt[] = [];

    for (const pending of recovery.allAttempts) {
      const interview = interviews.get(
        pending.interviewId
      );

      if (!interview || interview.userId !== user.id) {
        continue;
      }

      attempts.push({
        id: `${user.id}_${pending.attemptId}`,
        interviewId: pending.interviewId,

        recoveryAttemptId: pending.attemptId,
        recoveryStatus: pending.status,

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

        totalScore: null,
        durationSeconds: normalizeDuration(
          pending.durationSeconds
        ),
        createdAt: normalizeDate(pending.updatedAt),
      });
    }

    return {
      attempts,
      recoveryUnavailable: false,
    };
  } catch {
    console.error("Pending history lookup failed.");

    return {
      attempts: [],
      recoveryUnavailable: true,
    };
  }
}
