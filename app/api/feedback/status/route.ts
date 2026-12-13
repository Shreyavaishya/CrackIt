import { NextRequest, NextResponse } from "next/server";

import {
  getFeedbackAttemptStatus,
} from "@/lib/actions/feedback-recovery.action";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const interviewId =
    request.nextUrl.searchParams.get("interviewId") ?? "";

  const attemptId =
    request.nextUrl.searchParams.get("attemptId") ?? "";

  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
  };

  try {
    const result = await getFeedbackAttemptStatus({
      interviewId,
      attemptId,
    });

    return NextResponse.json(result, {
      headers,
      status: result.success ? 200 : 400,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to check feedback status.",
      },
      {
        headers,
        status: 500,
      }
    );
  }
}
