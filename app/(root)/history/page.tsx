import type { Metadata } from "next";

import InterviewHistory from "@/components/InterviewHistory";
import { getHistoryData } from "@/lib/history";

export const metadata: Metadata = {
  title: "Interview history",
};

export default async function HistoryPage() {
  const { attempts, stats } = await getHistoryData();

  return (
    <InterviewHistory
      attempts={attempts}
      stats={stats}
    />
  );
}