import { ApiError } from "@/data/http";
import { RuleError } from "./rules";

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof RuleError) return error.message;
  return "Something went wrong. Try again.";
}

/** The API answers 500 when a record is still referenced, so deletes explain that instead. */
export async function removeRecord(action: Promise<void>, what: string) {
  try {
    await action;
  } catch (error) {
    if (error instanceof ApiError && error.status === 500)
      throw new RuleError(`This ${what} couldn't be deleted. Other records probably still use it.`);
    throw error;
  }
}
