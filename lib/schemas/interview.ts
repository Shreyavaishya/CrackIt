
import { z } from "zod";

export const interviewConfigSchema = z.object({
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
});

export const interviewQuestionsSchema = z.object({
  questions: z.array(
    z.string().trim().min(10).max(600)
  ).min(3).max(20),
});

export type InterviewConfig = z.infer<
  typeof interviewConfigSchema
>;
