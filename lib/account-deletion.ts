import "server-only";

import { db } from "@/firebase/admin";

export function getAccountDeletionRef(userId: string) {
  return db.collection("accountDeletions").doc(userId);
}

export async function isAccountDeletionStarted(
  userId: string
): Promise<boolean> {
  const snapshot = await getAccountDeletionRef(userId).get();

  return snapshot.exists;
}
