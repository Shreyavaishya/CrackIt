export const MAX_INTERVIEW_SECONDS = 3600;

export function getElapsedSeconds(
  startedAt: number,
  now = Date.now()
): number {
  if (
    !Number.isFinite(startedAt) ||
    !Number.isFinite(now) ||
    startedAt <= 0
  ) {
    return 0;
  }

  return Math.min(
    MAX_INTERVIEW_SECONDS,
    Math.max(
      0,
      Math.floor((now - startedAt) / 1000)
    )
  );
}
