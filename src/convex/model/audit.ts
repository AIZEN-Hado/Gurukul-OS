// The only writer of the audit log (AGENTS.md rule 6). No function updates or deletes its rows.
import type { Infer } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { auditMetadata } from "./validators";

export const audit = async (
  ctx: MutationCtx,
  entry: {
    instituteId?: Id<"institutes">;
    actorUserId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Infer<typeof auditMetadata>;
  },
) => {
  await ctx.db.insert("auditLog", entry);
};
