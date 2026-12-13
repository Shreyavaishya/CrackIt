export type TranscriptRole = "user" | "assistant";

export interface TranscriptMessage {
  role: TranscriptRole;
  content: string;
}

export const TRANSCRIPT_LIMITS = {
  minMessages: 2,
  maxMessages: 300,
  maxMessageLength: 30000,
  maxBytes: 150000,
  minAnswerLength: 20,
} as const;

export function appendTranscriptFragment(
  messages: readonly TranscriptMessage[],
  role: TranscriptRole,
  fragment: string,
  forceNewTurn = false
): TranscriptMessage[] {
  if (
    (role !== "user" && role !== "assistant") ||
    typeof fragment !== "string" ||
    fragment.length === 0
  ) {
    return [...messages];
  }

  const updated = [...messages];
  const last = updated[updated.length - 1];

  if (!forceNewTurn && last?.role === role) {
    updated[updated.length - 1] = {
      role,
      content: last.content + fragment,
    };
  } else {
    updated.push({
      role,
      content: fragment,
    });
  }

  return updated;
}

export function prepareTranscript(
  messages: readonly TranscriptMessage[]
): TranscriptMessage[] {
  return messages
    .map((message) => ({
      role: message.role,
      content: message.content.trim(),
    }))
    .filter((message) => message.content.length > 0);
}

export function getTranscriptStats(
  messages: readonly TranscriptMessage[]
) {
  const transcript = prepareTranscript(messages);

  const candidateMessages = transcript.filter(
    (message) => message.role === "user"
  );

  const interviewerMessages = transcript.filter(
    (message) => message.role === "assistant"
  );

  const answerLength = candidateMessages.reduce(
    (total, message) => total + message.content.length,
    0
  );

  const bytes = new TextEncoder().encode(
    JSON.stringify(transcript)
  ).length;

  return {
    messageCount: transcript.length,
    candidateMessageCount: candidateMessages.length,
    interviewerMessageCount: interviewerMessages.length,
    answerLength,
    bytes,
    hasCandidateAnswers: candidateMessages.length > 0,
    hasInterviewerMessages: interviewerMessages.length > 0,
    exceedsMessageLimit:
      transcript.length > TRANSCRIPT_LIMITS.maxMessages,
    exceedsMessageLength: transcript.some(
      (message) =>
        message.content.length >
        TRANSCRIPT_LIMITS.maxMessageLength
    ),
    exceedsByteLimit:
      bytes > TRANSCRIPT_LIMITS.maxBytes,
  };
}

export function validateTranscript(
  messages: readonly TranscriptMessage[]
): {
  valid: boolean;
  error: string | null;
} {
  const stats = getTranscriptStats(messages);

  if (
    messages.some(
      (message) =>
        message.role !== "user" &&
        message.role !== "assistant"
    )
  ) {
    return {
      valid: false,
      error: "The transcript contains an invalid speaker.",
    };
  }

  if (
    stats.exceedsMessageLimit ||
    stats.exceedsMessageLength ||
    stats.exceedsByteLimit
  ) {
    return {
      valid: false,
      error: "The interview transcript exceeds the supported size.",
    };
  }

  if (
    stats.messageCount < TRANSCRIPT_LIMITS.minMessages ||
    !stats.hasCandidateAnswers ||
    !stats.hasInterviewerMessages
  ) {
    return {
      valid: false,
      error: "The transcript must contain both the interviewer and candidate.",
    };
  }

  if (
    stats.answerLength < TRANSCRIPT_LIMITS.minAnswerLength
  ) {
    return {
      valid: false,
      error: "Please answer at least one interview question before requesting feedback.",
    };
  }

  return {
    valid: true,
    error: null,
  };
}
