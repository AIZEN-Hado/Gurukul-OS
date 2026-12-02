import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getInInstitute, requireMember, text } from "../model/access";
import { audit } from "../model/audit";
import { requireBatch } from "../model/batches";
import { isIsoDate } from "../model/compliance";
import { checkAmount, statusAfter } from "../model/fees";
import { paymentMethod } from "../model/validators";

/** Creates any missing invoices for the plan's batch: one per student per instalment. */
const invoiceStudents = async (ctx: MutationCtx, plan: Doc<"feePlans">) => {
  let created = 0;
  for (const status of ["active", "pending_consent"] as const) {
    const students = await ctx.db
      .query("enrollments")
      .withIndex("by_batch", (q) => q.eq("batchId", plan.batchId).eq("status", status))
      .take(500);
    for (const e of students) {
      const has = await ctx.db
        .query("invoices")
        .withIndex("by_plan_student", (q) => q.eq("feePlanId", plan._id).eq("studentUserId", e.studentUserId))
        .first();
      if (has) continue;
      for (const [i, inst] of plan.instalments.entries()) {
        await ctx.db.insert("invoices", {
          instituteId: plan.instituteId,
          feePlanId: plan._id,
          batchId: plan.batchId,
          studentUserId: e.studentUserId,
          instalmentNo: i + 1,
          amountMinor: inst.amountMinor,
          paidMinor: 0,
          currency: plan.currency,
          dueDate: inst.dueDate,
          status: "due",
        });
      }
      created++;
    }
  }
  return created;
};

/** A fee plan for a batch, in the institute's currency, with its instalments (F-12). */
export const createPlan = mutation({
  args: {
    batchId: v.id("batches"),
    name: v.string(),
    instalments: v.array(v.object({ dueDate: v.string(), amountMinor: v.number() })),
  },
  handler: async (ctx, { batchId, name, instalments }) => {
    const { batch, institute, userId } = await requireBatch(ctx, batchId, "manage");
    if (instalments.length === 0 || instalments.length > 24) throw new ConvexError("1 to 24 instalments");
    for (const i of instalments) {
      if (!isIsoDate(i.dueDate)) throw new ConvexError("Due dates must be real dates");
      checkAmount(i.amountMinor);
    }
    const planId = await ctx.db.insert("feePlans", {
      instituteId: batch.instituteId,
      batchId,
      name: text(name, "Name", 100),
      currency: institute.currency,
      instalments: [...instalments].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    });
    await invoiceStudents(ctx, (await ctx.db.get("feePlans", planId))!);
    await audit(ctx, { instituteId: batch.instituteId, actorUserId: userId, action: "fees.plan_create", entityType: "feePlan", entityId: planId });
    return planId;
  },
});

/** Invoices students who joined the batch after the plan was made. */
export const invoiceNewStudents = mutation({
  args: { instituteId: v.id("institutes"), feePlanId: v.id("feePlans") },
  handler: async (ctx, { instituteId, feePlanId }) => {
    await requireMember(ctx, instituteId, "fees.manage");
    return invoiceStudents(ctx, await getInInstitute(ctx, "feePlans", feePlanId, instituteId));
  },
});

const nextReceiptNo = async (ctx: MutationCtx, instituteId: Id<"institutes">) => {
  const counter = await ctx.db
    .query("counters")
    .withIndex("by_name", (q) => q.eq("instituteId", instituteId).eq("name", "receipt"))
    .unique();
  if (!counter) {
    await ctx.db.insert("counters", { instituteId, name: "receipt", value: 1 });
    return 1;
  }
  await ctx.db.patch("counters", counter._id, { value: counter.value + 1 });
  return counter.value + 1;
};

/**
 * Records money the institute received (cash, UPI, bank). Partial payments are allowed. Sending the
 * same `clientRequestId` twice records it once, so a double tap can't double-count.
 */
export const recordPayment = mutation({
  args: {
    instituteId: v.id("institutes"),
    invoiceId: v.id("invoices"),
    amountMinor: v.number(),
    method: paymentMethod,
    reference: v.optional(v.string()),
    clientRequestId: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireMember(ctx, args.instituteId, "payments.record");
    const repeat = await ctx.db
      .query("payments")
      .withIndex("by_request", (q) => q.eq("instituteId", args.instituteId).eq("clientRequestId", args.clientRequestId))
      .unique();
    if (repeat) return repeat._id;

    const invoice = await getInInstitute(ctx, "invoices", args.invoiceId, args.instituteId);
    if (invoice.status === "paid" || invoice.status === "waived") throw new ConvexError("Nothing is due on this invoice");
    const amount = checkAmount(args.amountMinor);
    if (amount > invoice.amountMinor - invoice.paidMinor) throw new ConvexError("That's more than is due");

    const paymentId = await ctx.db.insert("payments", {
      instituteId: args.instituteId,
      invoiceId: invoice._id,
      studentUserId: invoice.studentUserId,
      amountMinor: amount,
      currency: invoice.currency,
      method: args.method,
      reference: args.reference?.trim() ? text(args.reference, "Reference", 100) : undefined,
      recordedBy: userId,
      receiptNo: await nextReceiptNo(ctx, args.instituteId),
      clientRequestId: text(args.clientRequestId, "Request id", 100),
    });
    const paidMinor = invoice.paidMinor + amount;
    await ctx.db.patch("invoices", invoice._id, { paidMinor, status: statusAfter(invoice.amountMinor, paidMinor) });
    await audit(ctx, {
      instituteId: args.instituteId,
      actorUserId: userId,
      action: "payment.create",
      entityType: "payment",
      entityId: paymentId,
      metadata: { amountMinor: amount, method: args.method },
    });
    return paymentId;
  },
});

export const waive = mutation({
  args: { instituteId: v.id("institutes"), invoiceId: v.id("invoices") },
  handler: async (ctx, { instituteId, invoiceId }) => {
    const { userId } = await requireMember(ctx, instituteId, "fees.manage");
    const invoice = await getInInstitute(ctx, "invoices", invoiceId, instituteId);
    if (invoice.status === "paid") throw new ConvexError("This invoice is already paid");
    await ctx.db.patch("invoices", invoiceId, { status: "waived" });
    await audit(ctx, { instituteId, actorUserId: userId, action: "invoice.waive", entityType: "invoice", entityId: invoiceId });
  },
});
