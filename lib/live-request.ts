export const DAILY_LIVE_REQUEST_LIMIT = 10;

export function evaluateLiveRequest(
  usage: {
    count?: unknown;
    startupRequestIds?: unknown;
  } | undefined,
  startupRequestId: string
) {
  const count = usage?.count === undefined ? 0 : usage.count;

  const startupRequestIds: string[] =
    Array.isArray(usage?.startupRequestIds)
      ? usage.startupRequestIds.filter(
          (id: unknown): id is string =>
            typeof id === "string"
        )
      : [];

  if (startupRequestIds.includes(startupRequestId)) {
    return { status: "duplicate" } as const;
  }

  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count >= DAILY_LIVE_REQUEST_LIMIT
  ) {
    return { status: "limited" } as const;
  }

  return {
    status: "allowed",
    count: count + 1,
    startupRequestIds: [
      ...startupRequestIds,
      startupRequestId,
    ],
  } as const;
}
