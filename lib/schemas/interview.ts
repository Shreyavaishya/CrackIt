import { z } from "zod";

import {
  MAX_RESUME_CHARACTERS,
  MAX_JOB_DESCRIPTION_CHARACTERS,
} from "@/lib/personalization";

export const interviewConfigSchema = z.object({
  aiProcessingConsent: z.literal(true),
  role: z.string().trim().min(2).max(100),

  level: z.enum([
    "Fresher",
    "Junior",
    "Mid-level",
    "Senior",
  ]),

  type: z.enum([
    "Technical",
    "Behavioral",
    "Mixed",
  ]),

  techstack: z.array(
    z.string().trim().min(1).max(50)
  ).max(15),

  duration: z.union([
    z.literal(10),
    z.literal(15),
    z.literal(30),
    z.literal(45),
  ]),

  resumeText: z
    .string()
    .trim()
    .max(MAX_RESUME_CHARACTERS)
    .optional(),

  jobDescription: z
    .string()
    .trim()
    .max(MAX_JOB_DESCRIPTION_CHARACTERS)
    .optional(),
});

export const interviewQuestionsSchema = z.object({
  questions: z.array(
    z.string().trim().min(10).max(600)
  ).min(3).max(20),
});

export const interviewContextSchema = z.object({
  skills: z.array(
    z.string().trim().min(1).max(100)
  ).max(20),

  experienceHighlights: z.array(
    z.string().trim().min(1).max(300)
  ).max(8),

  jobRequirements: z.array(
    z.string().trim().min(1).max(300)
  ).max(10),

  focusAreas: z.array(
    z.string().trim().min(1).max(200)
  ).max(8),
});

export const personalizedInterviewSchema =
  interviewQuestionsSchema.extend({
    context: interviewContextSchema,
  });

export type InterviewConfig = z.infer<
  typeof interviewConfigSchema
>;

export type InterviewContext = z.infer<
  typeof interviewContextSchema
>;

export const interviewGenerationRequestSchema = z.object({
  requestId: z.uuid(),
  config: interviewConfigSchema,
});

export type InterviewGenerationRequest = z.infer<
  typeof interviewGenerationRequestSchema
>;
