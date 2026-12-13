const STORAGE_PREFIX = "crackit:pending-feedback:v1:";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getStorageKey(
  userId: string,
  interviewId: string
) {
  return `${STORAGE_PREFIX}${userId}:${interviewId}`;
}

export function savePendingFeedback(
  userId: string,
  interviewId: string,
  attemptId: string
): boolean {
  if (!UUID_PATTERN.test(attemptId)) {
    return false;
  }

  try {
    sessionStorage.setItem(
      getStorageKey(userId, interviewId),
      attemptId
    );

    return true;
  } catch {
    return false;
  }
}

export function getPendingFeedback(
  userId: string,
  interviewId: string
): string | null {
  try {
    const value = sessionStorage.getItem(
      getStorageKey(userId, interviewId)
    );

    return value && UUID_PATTERN.test(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

export function clearPendingFeedback(
  userId: string,
  interviewId: string,
  expectedAttemptId: string
): void {
  try {
    const key = getStorageKey(
      userId,
      interviewId
    );

    if (
      sessionStorage.getItem(key) ===
      expectedAttemptId
    ) {
      sessionStorage.removeItem(key);
    }
  } catch {
    // Storage may be unavailable.
  }
}
