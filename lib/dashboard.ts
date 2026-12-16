
import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { db } from "@/firebase/admin";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { discoverPendingFeedbackForInterviews } from "@/lib/feedback-discovery";

type DashboardInterview = Pick<
  Interview,
  | "id"
  | "role"
  | "level"
  | "type"
  | "techstack"
  | "duration"
  | "createdAt"
>;

type DashboardFeedback = Pick<
  Feedback,
  | "id"
  | "interviewId"
  | "totalScore"
  | "durationSeconds"
  | "createdAt"
>;

export const getWorkspaceUser = cache(async () => {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return user;
});

function getDateValue(value: unknown): number {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    const date = value.toDate();

    return date instanceof Date
      ? date.getTime() || 0
      : 0;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    value instanceof Date
  ) {
    return new Date(value).getTime() || 0;
  }

  return 0;
}

export async function getDashboardData() {
  const user = await getWorkspaceUser();

  const [interviewSnapshot, feedbackSnapshot] =
    await Promise.all([
      db
        .collection("interviews")
        .where("userId", "==", user.id)
        .select(
          "role",
          "level",
          "type",
          "techstack",
          "duration",
          "createdAt"
        )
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

  const interviews = interviewSnapshot.docs.map(
    (doc) =>
      ({
        ...doc.data(),
        id: doc.id,
      }) as DashboardInterview
  );

  const reports = feedbackSnapshot.docs.map(
    (doc) =>
      ({
        ...doc.data(),
        id: doc.id,
      }) as DashboardFeedback
  );

  interviews.sort(
    (a, b) =>
      getDateValue(b.createdAt) -
      getDateValue(a.createdAt)
  );

  reports.sort(
    (a, b) =>
      getDateValue(b.createdAt) -
      getDateValue(a.createdAt)
  );

  const interviewIds = new Set(
    interviews.map((interview) => interview.id)
  );

  const ownedReports = reports.filter((report) =>
    interviewIds.has(report.interviewId)
  );

  const latestFeedback = new Map<string, DashboardFeedback>();

  for (const report of ownedReports) {
    if (!latestFeedback.has(report.interviewId)) {
      latestFeedback.set(report.interviewId, report);
    }
  }

  const scoredReports = ownedReports.filter(
    (report) =>
      typeof report.totalScore === "number" &&
      Number.isFinite(report.totalScore) &&
      report.totalScore >= 0 &&
      report.totalScore <= 100
  );

  const averageScore = scoredReports.length
    ? Math.round(
        scoredReports.reduce(
          (sum, report) => sum + report.totalScore,
          0
        ) / scoredReports.length
      )
    : null;

  const timedReports = ownedReports.filter(
    (report) =>
      typeof report.durationSeconds === "number" &&
      Number.isFinite(report.durationSeconds) &&
      report.durationSeconds >= 0
  );

  const practiceSeconds = timedReports.reduce(
    (sum, report) =>
      sum + (report.durationSeconds ?? 0),
    0
  );

  const recovery = await discoverPendingFeedbackForInterviews(
    interviews.map((interview) => interview.id)
  );

  return {
    user,

    recoveryUnavailable: !recovery.success,

    interviews: interviews.map((interview) => ({
      interview,
      feedback:
        latestFeedback.get(interview.id) ?? null,
      pendingFeedback: recovery.success
        ? recovery.attempts.get(interview.id) ?? null
        : null,
    })),

    stats: {
      totalInterviews: interviews.length,
      completedAttempts: ownedReports.length,
      averageScore,
      practiceSeconds,
      hasPracticeTime: timedReports.length > 0,
    },
  };
}
