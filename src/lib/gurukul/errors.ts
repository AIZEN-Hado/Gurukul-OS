import { ConvexError } from "convex/values";

/** The user-safe message of a failed Convex call. */
export const errorMessage = (error: unknown): string =>
  error instanceof ConvexError ? String(error.data) : "Something went wrong. Try again.";
