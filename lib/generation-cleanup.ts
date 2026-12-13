import "server-only";

import { db } from "@/firebase/admin";
import { assertAccountWritable } from "@/lib/account-guard";

export async function markGenerationFailed(
  userId: string,
  requestId: string,
  claimId: string,
  historyVersion: number
): Promise<void> {
  try {
    const requestRef = db
      .collection("interviewGenerationRequests")
      .doc(`${userId}_${requestId}`);

    await db.runTransaction(async (tx) => {
      await assertAccountWritable(
        tx,
        userId,
        historyVersion
      );

      const snapshot = await tx.get(requestRef);
      const data = snapshot.data();

      if (
        !snapshot.exists ||
        !data ||
        data.userId !== userId ||
        data.claimId !== claimId ||
        data.historyVersion !== historyVersion ||
        data.status !== "processing"
      ) {
        return;
      }

      tx.update(requestRef, {
        status: "failed",
        updatedAt: new Date().toISOString(),
      });
    });
  } catch (error) {
    console.error(
      "Generation cleanup failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
  }
}
