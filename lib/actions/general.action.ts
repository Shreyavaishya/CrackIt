
"use server";

import { db } from "@/firebase/admin";
import { getCurrentUser } from "@/lib/actions/auth.action";

export async function getInterviewById(
  id: string
): Promise<Interview | null> {
  try {
    const user = await getCurrentUser();

    if (!user) return null;

    const interview = await db
      .collection("interviews")
      .doc(id)
      .get();

    if (!interview.exists) return null;

    const data = interview.data();

    if (!data) return null;

    if (
      data.userId !== user.id &&
      data.visibility !== "public"
    ) {
      return null;
    }

    return {
      ...data,
      id: interview.id,
    } as Interview;
  } catch {
    console.error("Unable to retrieve interview.");
    return null;
  }
}

export async function getFeedbackByInterviewId(
  params: GetFeedbackByInterviewIdParams
): Promise<Feedback | null> {
  try {
    const user = await getCurrentUser();

    if (!user || user.id !== params.userId) {
      return null;
    }

    const { interviewId } = params;

    const feedback = await db
      .collection("feedback")
      .where("interviewId", "==", interviewId)
      .where("userId", "==", user.id)
      .get();

    if (feedback.empty) return null;

    const reports = feedback.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    })) as Feedback[];

    reports.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return reports[0] ?? null;
  } catch {
    console.error("Unable to retrieve feedback.");
    return null;
  }
}

export async function getFeedbackById(
  feedbackId: string,
  interviewId: string
): Promise<Feedback | null> {
  try {
    const user = await getCurrentUser();

    if (!user) return null;

    if (!/^[a-zA-Z0-9_-]{1,256}$/.test(feedbackId)) {
      return null;
    }

    const snapshot = await db
      .collection("feedback")
      .doc(feedbackId)
      .get();

    const data = snapshot.data();

    if (
      !snapshot.exists ||
      !data ||
      data.userId !== user.id ||
      data.interviewId !== interviewId
    ) {
      return null;
    }

    return {
      ...data,
      id: snapshot.id,
    } as Feedback;
  } catch {
    console.error("Unable to retrieve feedback report.");
    return null;
  }
}

export async function getLatestInterviews(
  params: GetLatestInterviewsParams
): Promise<Interview[] | null> {
  try {
    const user = await getCurrentUser();

    if (!user) return [];

    const limit = Math.min(
      Math.max(params.limit || 20, 1),
      50
    );

    const interviews = await db
      .collection("interviews")
      .where("visibility", "==", "public")
      .limit(limit)
      .get();

    return interviews.docs
      .map(
        (doc) =>
          ({
            ...doc.data(),
            id: doc.id,
          }) as Interview
      )
      .filter(
        (interview) => interview.userId !== user.id
      );
  } catch {
    console.error("Unable to retrieve public interviews.");
    return [];
  }
}

export async function getInterviewsByUserId(
  userId: string
): Promise<Interview[] | null> {
  if (!userId) return [];

  try {
    const user = await getCurrentUser();

    if (!user || user.id !== userId) {
      return [];
    }

    const interviews = await db
      .collection("interviews")
      .where("userId", "==", userId)
      .get();

    const result = interviews.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    })) as Interview[];

    return result.sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      return dateB - dateA;
    });
  } catch {
    console.error("Unable to retrieve user interviews.");
    return [];
  }
}