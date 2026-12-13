import test from "node:test";
import assert from "node:assert/strict";

import {
  TRANSCRIPT_LIMITS,
  appendTranscriptFragment,
  prepareTranscript,
  getTranscriptStats,
  validateTranscript,
} from "../lib/transcript.ts";

const assistant = (content) => ({
  role: "assistant",
  content,
});

const user = (content) => ({
  role: "user",
  content,
});

const validTranscript = () => [
  assistant("Explain the difference between let and const."),
  user("Let allows reassignment while const does not."),
];

// Fragment processing

test("creates the first transcript message", () => {
  assert.deepEqual(
    appendTranscriptFragment([], "assistant", "Hello"),
    [assistant("Hello")]
  );
});

test("merges consecutive fragments from the same speaker", () => {
  const result = appendTranscriptFragment(
    [assistant("Hello")],
    "assistant",
    " there."
  );

  assert.deepEqual(result, [
    assistant("Hello there."),
  ]);
});

test("preserves spaces between incoming fragments", () => {
  const result = appendTranscriptFragment(
    [user("JavaScript ")],
    "user",
    "supports closures."
  );

  assert.equal(
    result[0].content,
    "JavaScript supports closures."
  );
});

test("creates a new message when the speaker changes", () => {
  const result = appendTranscriptFragment(
    [assistant("Explain closures.")],
    "user",
    "A closure retains lexical scope."
  );

  assert.equal(result.length, 2);
  assert.equal(result[1].role, "user");
});

test("supports forced turn boundaries for the same speaker", () => {
  const result = appendTranscriptFragment(
    [assistant("First question.")],
    "assistant",
    "Second question.",
    true
  );

  assert.deepEqual(result, [
    assistant("First question."),
    assistant("Second question."),
  ]);
});

test("ignores empty fragments", () => {
  const original = validTranscript();

  assert.deepEqual(
    appendTranscriptFragment(original, "user", ""),
    original
  );
});

test("ignores invalid speaker roles", () => {
  const original = validTranscript();

  assert.deepEqual(
    appendTranscriptFragment(original, "system", "Invalid"),
    original
  );
});

test("ignores non-string fragments", () => {
  const original = validTranscript();

  assert.deepEqual(
    appendTranscriptFragment(original, "user", null),
    original
  );
});

test("does not mutate the original transcript", () => {
  const original = Object.freeze([
    Object.freeze(user("Original")),
  ]);

  const result = appendTranscriptFragment(
    original,
    "user",
    " answer."
  );

  assert.equal(original[0].content, "Original");
  assert.equal(result[0].content, "Original answer.");
  assert.notEqual(result, original);
});

// Transcript normalization

test("trims leading and trailing whitespace", () => {
  assert.deepEqual(
    prepareTranscript([
      assistant("  Question?  "),
      user("  My answer.  "),
    ]),
    [
      assistant("Question?"),
      user("My answer."),
    ]
  );
});

test("removes empty and whitespace-only messages", () => {
  assert.deepEqual(
    prepareTranscript([
      assistant(""),
      user("   "),
      assistant("Question?"),
      user("Answer."),
    ]),
    [
      assistant("Question?"),
      user("Answer."),
    ]
  );
});

test("preserves internal whitespace and punctuation", () => {
  assert.deepEqual(
    prepareTranscript([
      user("  First sentence.  Second sentence!  "),
    ]),
    [
      user("First sentence.  Second sentence!"),
    ]
  );
});

test("normalization does not mutate source messages", () => {
  const original = Object.freeze([
    Object.freeze(user("  Answer  ")),
  ]);

  const result = prepareTranscript(original);

  assert.equal(original[0].content, "  Answer  ");
  assert.equal(result[0].content, "Answer");
});

test("preserves speaker order during normalization", () => {
  const original = [
    assistant("Question one"),
    user("Answer one"),
    assistant("Question two"),
    user("Answer two"),
  ];

  assert.deepEqual(
    prepareTranscript(original),
    original
  );
});

// Transcript statistics

test("calculates speaker counts and answer length", () => {
  const stats = getTranscriptStats([
    assistant("Question?"),
    user("1234567890"),
    user("1234567890"),
    assistant("   "),
  ]);

  assert.equal(stats.messageCount, 3);
  assert.equal(stats.candidateMessageCount, 2);
  assert.equal(stats.interviewerMessageCount, 1);
  assert.equal(stats.answerLength, 20);
  assert.equal(stats.hasCandidateAnswers, true);
  assert.equal(stats.hasInterviewerMessages, true);
});

test("calculates UTF-8 byte size correctly", () => {
  const transcript = [
    assistant("Question?"),
    user("Hello 😀 नमस्ते"),
  ];

  const stats = getTranscriptStats(transcript);

  assert.equal(
    stats.bytes,
    Buffer.byteLength(
      JSON.stringify(transcript),
      "utf8"
    )
  );
});

// Transcript validation

test("accepts a valid interview transcript", () => {
  assert.deepEqual(
    validateTranscript(validTranscript()),
    {
      valid: true,
      error: null,
    }
  );
});

test("rejects an empty transcript", () => {
  assert.equal(validateTranscript([]).valid, false);
});

test("rejects interviewer-only conversations", () => {
  assert.equal(
    validateTranscript([
      assistant("First question"),
      assistant("Second question"),
    ]).valid,
    false
  );
});

test("rejects candidate-only conversations", () => {
  assert.equal(
    validateTranscript([
      user("This is a sufficiently long answer."),
      user("Another candidate answer."),
    ]).valid,
    false
  );
});

test("rejects whitespace-only candidate answers", () => {
  assert.equal(
    validateTranscript([
      assistant("Question?"),
      user("     "),
    ]).valid,
    false
  );
});

test("rejects invalid speaker roles", () => {
  const result = validateTranscript([
    ...validTranscript(),
    { role: "system", content: "Invalid message" },
  ]);

  assert.equal(result.valid, false);
  assert.match(result.error, /invalid speaker/i);
});

test("rejects answers below the minimum length", () => {
  const result = validateTranscript([
    assistant("Question?"),
    user("a".repeat(
      TRANSCRIPT_LIMITS.minAnswerLength - 1
    )),
  ]);

  assert.equal(result.valid, false);
});

test("accepts the exact minimum answer length", () => {
  const result = validateTranscript([
    assistant("Question?"),
    user("a".repeat(
      TRANSCRIPT_LIMITS.minAnswerLength
    )),
  ]);

  assert.equal(result.valid, true);
});

test("combines answer length across candidate messages", () => {
  const result = validateTranscript([
    assistant("Question one?"),
    user("1234567890"),
    assistant("Question two?"),
    user("1234567890"),
  ]);

  assert.equal(result.valid, true);
});

// Transcript size boundaries

test("accepts the maximum allowed message count", () => {
  const transcript = Array.from(
    { length: TRANSCRIPT_LIMITS.maxMessages },
    (_, index) =>
      index % 2 === 0
        ? assistant("Question?")
        : user("A sufficiently long answer.")
  );

  assert.equal(
    validateTranscript(transcript).valid,
    true
  );
});

test("rejects message counts above the limit", () => {
  const transcript = Array.from(
    { length: TRANSCRIPT_LIMITS.maxMessages + 1 },
    (_, index) =>
      index % 2 === 0
        ? assistant("Question?")
        : user("A sufficiently long answer.")
  );

  assert.equal(
    getTranscriptStats(transcript).exceedsMessageLimit,
    true
  );

  assert.equal(
    validateTranscript(transcript).valid,
    false
  );
});

test("accepts the maximum allowed message length", () => {
  const transcript = [
    assistant("Question?"),
    user("a".repeat(
      TRANSCRIPT_LIMITS.maxMessageLength
    )),
  ];

  assert.equal(
    validateTranscript(transcript).valid,
    true
  );
});

test("rejects messages above the length limit", () => {
  const transcript = [
    assistant("Question?"),
    user("a".repeat(
      TRANSCRIPT_LIMITS.maxMessageLength + 1
    )),
  ];

  assert.equal(
    getTranscriptStats(transcript).exceedsMessageLength,
    true
  );

  assert.equal(
    validateTranscript(transcript).valid,
    false
  );
});

test("rejects transcripts above the UTF-8 byte limit", () => {
  const transcript = Array.from(
    { length: 6 },
    (_, index) =>
      index % 2 === 0
        ? assistant("界".repeat(10000))
        : user("界".repeat(10000))
  );

  const stats = getTranscriptStats(transcript);

  assert.equal(stats.exceedsMessageLength, false);
  assert.equal(stats.exceedsMessageLimit, false);
  assert.equal(stats.exceedsByteLimit, true);

  assert.equal(
    validateTranscript(transcript).valid,
    false
  );
});

test("accepts the exact transcript byte limit", () => {
  const transcript = [
    assistant("a".repeat(25000)),
    user("a".repeat(25000)),
    assistant("a".repeat(25000)),
    user("a".repeat(25000)),
    assistant("a".repeat(25000)),
    user("a"),
  ];

  const remaining =
    TRANSCRIPT_LIMITS.maxBytes -
    getTranscriptStats(transcript).bytes;

  transcript[5].content += "a".repeat(remaining);

  assert.equal(
    getTranscriptStats(transcript).bytes,
    TRANSCRIPT_LIMITS.maxBytes
  );

  assert.equal(
    validateTranscript(transcript).valid,
    true
  );

  transcript[5].content += "a";

  assert.equal(
    validateTranscript(transcript).valid,
    false
  );
});
