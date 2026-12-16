import type { Metadata } from "next";

import InterviewHistory from "@/components/InterviewHistory";
import {
  getHistoryData,
  getPendingHistoryData,
} from "@/lib/history";

export const metadata: Metadata = {
  title: "Interview history",
};

export default async function HistoryPage() {
  const [history, recovery] = await Promise.all([
    getHistoryData(),
    getPendingHistoryData(),
  ]);

  const completedIds = new Set(
    history.attempts.map((attempt) => attempt.id)
  );

  const pendingAttempts = recovery.attempts.filter(
    (attempt) => !completedIds.has(attempt.id)
  );

  return (
    <InterviewHistory
      attempts={history.attempts}
      pendingAttempts={pendingAttempts}
      recoveryUnavailable={recovery.recoveryUnavailable}
      stats={history.stats}
    />
  );
}
