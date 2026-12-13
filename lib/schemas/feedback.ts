
import { z } from "zod";
import { TRANSCRIPT_LIMITS } from "@/lib/transcript";

export const feedbackCategories = [
  "Communication Skills",
  "Technical Knowledge",
  "Problem Solving",
  "Answer Relevance",
  "Confidence and Clarity",
] as const;

export const transcriptSchema = z
  .array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().trim().min(1).max(
        TRANSCRIPT_LIMITS.maxMessageLength
      ),
    })
  )
  .min(TRANSCRIPT_LIMITS.minMessages)
  .max(TRANSCRIPT_LIMITS.maxMessages);

export const feedbackRequestSchema = z.object({
  interviewId: z.string().min(1).max(128)
    .regex(/^[a-zA-Z0-9_-]+$/),

  attemptId: z.uuid(),

  transcript: transcriptSchema,

  durationSeconds: z.number().int().min(0).max(3600),
});

export const feedbackSchema = z.object({
  categoryScores: z.array(
    z.object({
      name: z.enum(feedbackCategories),
      score: z.number().int().min(0).max(100),
      comment: z.string().min(1).max(2000),
    })
  ).length(5),

  strengths: z.array(
    z.string().min(1).max(1000)
  ).max(10),

  areasForImprovement: z.array(
    z.string().min(1).max(1000)
  ).max(10),

  finalAssessment: z.string().min(1).max(4000),

  questionAnalysis: z.array(
    z.object({
      question: z.string().min(1).max(2000),
      candidateAnswer: z.string().max(5000),
      score: z.number().int().min(0).max(100),
      feedback: z.string().min(1).max(2000),
      suggestedAnswer: z.string().min(1).max(3000),
    })
  ).max(30),

  nextSteps: z.array(
    z.string().min(1).max(1000)
  ).max(10),
});

export type FeedbackRequest = z.infer<
  typeof feedbackRequestSchema
>;

export type GeneratedFeedback = z.infer<
  typeof feedbackSchema
>;
