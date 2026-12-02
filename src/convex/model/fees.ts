// Fee maths (F-12). Money is integer minor units (paise); GurukulOS never receives it (ADR-0007).
import { ConvexError } from "convex/values";

export const checkAmount = (amountMinor: number) => {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0 || amountMinor > 1e11) {
    throw new ConvexError("Amount must be a positive whole number of paise");
  }
  return amountMinor;
};

/** An invoice's status after a payment brings its paid total to `paidMinor`. */
export const statusAfter = (amountMinor: number, paidMinor: number) =>
  paidMinor >= amountMinor ? ("paid" as const) : paidMinor > 0 ? ("partial" as const) : ("due" as const);
