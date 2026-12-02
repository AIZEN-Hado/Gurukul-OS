import { authComponent } from "../auth";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Display names for Better Auth user ids (a phone-only account's name is its number). */
export const namesOf = async (ctx: QueryCtx | MutationCtx, userIds: string[]) => {
  const names = new Map<string, string>();
  for (const id of new Set(userIds)) {
    const user = await authComponent.getAnyUserById(ctx, id);
    names.set(id, user?.name || "Unknown");
  }
  return names;
};
