import "server-only";

import type { Transaction } from "firebase-admin/firestore";

import { db } from "@/firebase/admin";
import { getAccountDeletionRef } from "@/lib/account-deletion";

export async function assertAccountWritable(
  transaction: Transaction,
  userId: string,
  expectedHistoryVersion?: number
): Promise<number> {
  const userRef = db.collection("users").doc(userId);

  const [snapshot, deletionRecord] = await Promise.all([
    transaction.get(userRef),
    transaction.get(getAccountDeletionRef(userId)),
  ]);

  if (!snapshot.exists || deletionRecord.exists) {
    throw new Error("Account is no longer available.");
  }

  const data = snapshot.data();

  if (
    data?.deletionStatus === "deleting" ||
    data?.deletionStatus === "deleted" ||
    data?.historyDeletionStatus === "deleting"
  ) {
    throw new Error("Account data is currently being deleted.");
  }

  const historyVersion = data?.historyVersion ?? 0;

  if (
    !Number.isSafeInteger(historyVersion) ||
    historyVersion < 0
  ) {
    throw new Error("Invalid account history version.");
  }

  if (
    expectedHistoryVersion !== undefined &&
    expectedHistoryVersion !== historyVersion
  ) {
    throw new Error("Interview history has changed.");
  }

  return historyVersion;
}
