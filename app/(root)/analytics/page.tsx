import type { Metadata } from "next";

import PerformanceAnalytics from "@/components/PerformanceAnalytics";
import {
  getAnalyticsData,
  normalizeAnalyticsPeriod,
} from "@/lib/analytics";

export const metadata: Metadata = {
  title: "Performance analytics",
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    period?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const period = normalizeAnalyticsPeriod(params.period);
  const data = await getAnalyticsData(period);

  return <PerformanceAnalytics data={data} />;
}
