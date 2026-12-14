import "server-only";

import { revalidatePath } from "next/cache";

export function safelyRevalidatePaths(
  paths: readonly string[]
): void {
  for (const path of paths) {
    try {
      revalidatePath(path);
    } catch (error) {
      console.warn(
        "Cache revalidation failed:",
        error instanceof Error
          ? error.name
          : "UnknownError"
      );
    }
  }
}
