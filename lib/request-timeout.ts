export class RequestTimeoutError extends Error {
  constructor(message = "The request is taking longer than expected.") {
    super(message);
    this.name = "RequestTimeoutError";
  }
}

export async function withRequestTimeout<T>(
  request: Promise<T>,
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new RequestTimeoutError());
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
