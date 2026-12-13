"use server";

import { cookies } from "next/headers";
import { auth, db } from "@/firebase/admin";
import { getAccountDeletionRef } from "@/lib/account-deletion";

const OWNED_COLLECTIONS = [
  "feedback",
  "interviewAttempts",
  "interviews",
  "liveUsage",
  "feedbackUsage",
  "interviewGenerationUsage",
  "interviewGenerationRequests",
] as const;

const BATCH_SIZE = 100;
const MAX_BATCHES_PER_REQUEST = 10;

export async function deleteAccount(
  confirmation: string,
  idToken: string
) {
  return processAccountDeletion(
    confirmation,
    idToken,
    false
  );
}

export async function resumeAccountDeletion(
  confirmation: string,
  idToken: string
) {
  return processAccountDeletion(
    confirmation,
    idToken,
    true
  );
}

async function processAccountDeletion(
  confirmation: string,
  idToken: string,
  recoveryOnly: boolean
) {
  try {
    if (
      confirmation !== "DELETE ACCOUNT" ||
      typeof idToken !== "string" ||
      !idToken ||
      idToken.length > 10000
    ) {
      return {
        success: false,
        error: "Invalid deletion confirmation.",
      } as const;
    }

    const claims = await auth.verifyIdToken(idToken, true);
    const now = Math.floor(Date.now() / 1000);

    if (
      !Number.isFinite(claims.auth_time) ||
      claims.auth_time > now + 30 ||
      now - claims.auth_time > 5 * 60
    ) {
      return {
        success: false,
        error: "Please authenticate again before deleting your account.",
      } as const;
    }

    const userId = claims.uid;
    const userRef = db.collection("users").doc(userId);
    const deletionRef = getAccountDeletionRef(userId);

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;

    let sessionUserId: string | null = null;

    if (sessionCookie) {
      try {
        const sessionClaims = await auth.verifySessionCookie(
          sessionCookie,
          true
        );

        sessionUserId = sessionClaims.uid;
      } catch {
        sessionUserId = null;
      }
    }

    if (sessionUserId && sessionUserId !== userId) {
      return {
        success: false,
        error: "Account authentication does not match.",
      } as const;
    }

    // Lock the account before deleting any records.
    const authorized = await db.runTransaction(async (tx) => {
      const deletion = await tx.get(deletionRef);
      const user = await tx.get(userRef);

      if (deletion.exists) {
        return deletion.data()?.status === "deleting";
      }

      if (
        recoveryOnly ||
        !user.exists ||
        sessionUserId !== userId
      ) {
        return false;
      }

      tx.set(deletionRef, {
        status: "deleting",
        startedAt: new Date().toISOString(),
      });

      tx.update(userRef, {
        deletionStatus: "deleting",
      });

      return true;
    });

    if (!authorized) {
      return {
        success: false,
        error: recoveryOnly
          ? "No interrupted account deletion was found."
          : "Unable to authorize account deletion.",
      } as const;
    }

    let batchesProcessed = 0;

    for (const collectionName of OWNED_COLLECTIONS) {
      while (true) {
        const snapshot = await db
          .collection(collectionName)
          .where("userId", "==", userId)
          .limit(BATCH_SIZE)
          .get();

        if (snapshot.empty) {
          break;
        }

        if (batchesProcessed >= MAX_BATCHES_PER_REQUEST) {
          return {
            success: false,
            pending: true,
            error: "Deletion is in progress. Continue to finish removing your data.",
          } as const;
        }

        const batch = db.batch();

        for (const document of snapshot.docs) {
          batch.delete(document.ref);
        }

        await batch.commit();

        batchesProcessed++;
      }
    }

    // Remove the profile only after its related data is gone.
    // The independent deletion marker continues blocking writes.
    await userRef.delete();

    try {
      await auth.deleteUser(userId);
    } catch (error) {
      const code =
        typeof error === "object" &&
        error !== null &&
        "code" in error
          ? error.code
          : null;

      if (code !== "auth/user-not-found") {
        throw error;
      }
    }

    // Authentication has been removed. Keep a minimal marker
    // to prevent older requests from recreating the profile.
    await deletionRef.set({
      status: "deleted",
      completedAt: new Date().toISOString(),
    }).catch(() => {
      console.error("Account deletion marker finalization failed.");
    });

    cookieStore.delete("session");

    return {
      success: true,
    } as const;
  } catch (error) {
    console.error(
      "Account deletion failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to complete account deletion. Please authenticate again and retry.",
    } as const;
  }
}
