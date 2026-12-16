export const FEEDBACK_PROCESSING_LEASE_MS = 180_000;

export type FeedbackAttemptStatus =
  | "not-found"
  | "processing"
  | "retryable"
  | "completed"
  | "deleted";

export function isFeedbackProcessingLeaseActive(
  updatedAt: unknown,
  now = Date.now()
): boolean {
  if (typeof updatedAt !== "string") {
    return false;
  }

  const timestamp = Date.parse(updatedAt);

  return (
    Number.isFinite(timestamp) &&
    Number.isFinite(now) &&
    timestamp <= now &&
    now - timestamp < FEEDBACK_PROCESSING_LEASE_MS
  );
}
