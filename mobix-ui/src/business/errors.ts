import { ApiError } from "@/data/http";
import { RuleError } from "./rules";

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof RuleError) return error.message;
  return "Something went wrong. Try again.";
}
