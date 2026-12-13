export const GENERATION_LEASE_MS = 180_000;

export function isGenerationLeaseActive(
  updatedAt: unknown,
  now = Date.now()
): boolean {
  if (typeof updatedAt !== "string") {
    return false;
  }

  const timestamp = Date.parse(updatedAt);

  return (
    Number.isFinite(timestamp) &&
    now - timestamp < GENERATION_LEASE_MS
  );
}

export function serializeGenerationConfig(config: {
  aiProcessingConsent: boolean;
  role: string;
  level: string;
  type: string;
  techstack: string[];
  duration: number;
  resumeText?: string;
  jobDescription?: string;
}): string {
  return JSON.stringify({
    aiProcessingConsent: config.aiProcessingConsent,
    role: config.role,
    level: config.level,
    type: config.type,
    techstack: config.techstack,
    duration: config.duration,
    resumeText: config.resumeText?.trim() ?? "",
    jobDescription: config.jobDescription?.trim() ?? "",
  });
}
