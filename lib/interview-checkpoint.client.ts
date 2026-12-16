import {
  TRANSCRIPT_LIMITS,
  type TranscriptMessage,
} from "./transcript.ts";

const STORAGE_PREFIX = "crackit:interview-checkpoint:v1:";

export const CHECKPOINT_TTL_MS = 2 * 60 * 60 * 1000;
export const CHECKPOINT_INTERVAL_MS = 3000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface InterviewCheckpoint {
  attemptId: string;
  transcript: TranscriptMessage[];
  durationSeconds: number;
  updatedAt: number;
}

function getStorageKey(
  userId: string,
  interviewId: string
): string {
  return `${STORAGE_PREFIX}${encodeURIComponent(userId)}:${encodeURIComponent(interviewId)}`;
}

export function isValidCheckpoint(
  value: unknown,
  now = Date.now()
): value is InterviewCheckpoint {
  if (!value || typeof value !== "object") {
    return false;
  }

  const checkpoint = value as Partial<InterviewCheckpoint>;

  if (
    typeof checkpoint.attemptId !== "string" ||
    !UUID_PATTERN.test(checkpoint.attemptId)
  ) {
    return false;
  }

  if (
    typeof checkpoint.updatedAt !== "number" ||
    !Number.isFinite(checkpoint.updatedAt) ||
    checkpoint.updatedAt > now ||
    now - checkpoint.updatedAt >= CHECKPOINT_TTL_MS
  ) {
    return false;
  }

  if (
    typeof checkpoint.durationSeconds !== "number" ||
    !Number.isSafeInteger(checkpoint.durationSeconds) ||
    checkpoint.durationSeconds < 0 ||
    checkpoint.durationSeconds > 3600
  ) {
    return false;
  }

  if (
    !Array.isArray(checkpoint.transcript) ||
    checkpoint.transcript.length === 0 ||
    checkpoint.transcript.length > TRANSCRIPT_LIMITS.maxMessages
  ) {
    return false;
  }

  for (const message of checkpoint.transcript) {
    if (
      !message ||
      typeof message !== "object" ||
      (message.role !== "user" &&
        message.role !== "assistant") ||
      typeof message.content !== "string" ||
      message.content.length >
        TRANSCRIPT_LIMITS.maxMessageLength
    ) {
      return false;
    }
  }

  const bytes = new TextEncoder().encode(
    JSON.stringify(checkpoint.transcript)
  ).length;

  return bytes <= TRANSCRIPT_LIMITS.maxBytes;
}

export function saveInterviewCheckpoint(
  userId: string,
  interviewId: string,
  input: Omit<InterviewCheckpoint, "updatedAt">
): boolean {
  try {
    const checkpoint: InterviewCheckpoint = {
      attemptId: input.attemptId,
      transcript: input.transcript.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      durationSeconds: input.durationSeconds,
      updatedAt: Date.now(),
    };

    if (!isValidCheckpoint(checkpoint)) {
      return false;
    }

    sessionStorage.setItem(
      getStorageKey(userId, interviewId),
      JSON.stringify(checkpoint)
    );

    return true;
  } catch {
    return false;
  }
}

export function getInterviewCheckpoint(
  userId: string,
  interviewId: string
): InterviewCheckpoint | null {
  try {
    const key = getStorageKey(userId, interviewId);
    const raw = sessionStorage.getItem(key);

    if (!raw) {
      return null;
    }

    let checkpoint: unknown;

    try {
      checkpoint = JSON.parse(raw);
    } catch {
      sessionStorage.removeItem(key);
      return null;
    }

    if (!isValidCheckpoint(checkpoint)) {
      sessionStorage.removeItem(key);
      return null;
    }

    return {
      attemptId: checkpoint.attemptId,
      transcript: checkpoint.transcript.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      durationSeconds: checkpoint.durationSeconds,
      updatedAt: checkpoint.updatedAt,
    };
  } catch {
    return null;
  }
}

export function clearInterviewCheckpoint(
  userId: string,
  interviewId: string,
  expectedAttemptId: string
): boolean {
  try {
    const key = getStorageKey(userId, interviewId);
    const raw = sessionStorage.getItem(key);

    if (raw !== null) {
      const checkpoint: unknown = JSON.parse(raw);

      if (
        !checkpoint ||
        typeof checkpoint !== "object" ||
        !("attemptId" in checkpoint) ||
        checkpoint.attemptId !== expectedAttemptId
      ) {
        return false;
      }
    }

    invalidateCheckpointWriters();

    sessionStorage.removeItem(key);

    return sessionStorage.getItem(key) === null;
  } catch {
    return false;
  }
}

export function clearAllInterviewCheckpoints(): void {
  invalidateCheckpointWriters();
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);

      if (key?.startsWith(STORAGE_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Browser storage may be unavailable.
  }
}

export function pruneExpiredInterviewCheckpoints(): void {
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);

      if (!key?.startsWith(STORAGE_PREFIX)) {
        continue;
      }

      const raw = sessionStorage.getItem(key);

      try {
        const checkpoint = raw ? JSON.parse(raw) : null;

        if (!isValidCheckpoint(checkpoint)) {
          sessionStorage.removeItem(key);
        }
      } catch {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Browser storage may be unavailable.
  }
}

export function clearCheckpointForDeletedRecord(
  id: string,
  isInterview: boolean
): void {
  invalidateCheckpointWriters();
  try {
    pruneExpiredInterviewCheckpoints();

    for (
      let index = sessionStorage.length - 1;
      index >= 0;
      index--
    ) {
      const key = sessionStorage.key(index);

      if (!key?.startsWith(STORAGE_PREFIX)) {
        continue;
      }

      const raw = sessionStorage.getItem(key);

      if (!raw) {
        continue;
      }

      const checkpoint: unknown = JSON.parse(raw);

      if (!isValidCheckpoint(checkpoint)) {
        continue;
      }

      const parts = key
        .slice(STORAGE_PREFIX.length)
        .split(":");

      if (parts.length !== 2) {
        sessionStorage.removeItem(key);
        continue;
      }

      let userId: string;
      let interviewId: string;

      try {
        userId = decodeURIComponent(parts[0]);
        interviewId = decodeURIComponent(parts[1]);
      } catch {
        sessionStorage.removeItem(key);
        continue;
      }

      if (!userId || !interviewId) {
        sessionStorage.removeItem(key);
        continue;
      }

      const matches = isInterview
        ? interviewId === id
        : `${userId}_${checkpoint.attemptId}` === id;

      if (matches) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Browser storage may be unavailable.
  }
}


let checkpointRevision = 0;

export function getCheckpointRevision(): number {
  return checkpointRevision;
}

export function invalidateCheckpointWriters(): void {
  checkpointRevision += 1;
}

