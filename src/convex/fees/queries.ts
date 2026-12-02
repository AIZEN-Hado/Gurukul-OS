import { ConvexError, v } from "convex/values";
import { query, type QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { allows, getInInstitute, requireMember } from "../model/access";
import { childrenOf, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";

export const plans = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "manage");
    return ctx.db
      .query("feePlans")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .take(50);
  },
});

/** Unpaid and part-paid invoices, earliest due first (owner, admin, assistant). */
export const dues = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "payments.record");
    const rows = [];
    for (const status of ["due", "partial"] as const) {
      rows.push(
        ...(await ctx.db
          .query("invoices")
          .withIndex("by_institute_status", (q) => q.eq("instituteId", instituteId).eq("status", status))
          .take(500)),
      );
    }
    rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const names = await namesOf(ctx, rows.map((r) => r.studentUserId));
    const batchNames = new Map<string, string>();
    for (const id of new Set(rows.map((r) => r.batchId))) batchNames.set(id, (await ctx.db.get("batches", id))?.name ?? "");
    return rows.map((r) => ({ ...r, studentName: names.get(r.studentUserId)!, batchName: batchNames.get(r.batchId)! }));
  },
});

/** Whether the caller may see this student's fees: themself, their parent, or fee staff. */
const canSeeStudent = async (ctx: QueryCtx, instituteId: Id<"institutes">, student: string) => {
  const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
  if (student === userId || allows(roles, "payments.record")) return;
  if (roles.includes("parent") && (await childrenOf(ctx, instituteId, userId)).includes(student)) return;
  throw new ConvexError("Not found");
};

/** A student's invoices and payments. Without `studentUserId`, the caller's own. */
export const forStudent = query({
  args: { instituteId: v.id("institutes"), studentUserId: v.optional(v.string()) },
  handler: async (ctx, { instituteId, studentUserId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const student = studentUserId ?? userId;
    await canSeeStudent(ctx, instituteId, student);
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", student))
      .take(200);
    const payments = [];
    for (const inv of invoices) {
      payments.push(
        ...(await ctx.db
          .query("payments")
          .withIndex("by_invoice", (q) => q.eq("invoiceId", inv._id))
          .take(50)),
      );
    }
    const institute = (await ctx.db.get("institutes", instituteId))!;
    return {
      invoices: invoices.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      payments: payments.map((p) => ({ _id: p._id, invoiceId: p.invoiceId, amountMinor: p.amountMinor, method: p.method, receiptNo: p.receiptNo, at: p._creationTime })),
      upiId: institute.upiId,
      instituteName: institute.name,
    };
  },
});

/** A printable receipt. */
export const receipt = query({
  args: { instituteId: v.id("institutes"), paymentId: v.id("payments") },
  handler: async (ctx, { instituteId, paymentId }) => {
    const payment = await getInInstitute(ctx, "payments", paymentId, instituteId);
    await canSeeStudent(ctx, instituteId, payment.studentUserId);
    const invoice = (await ctx.db.get("invoices", payment.invoiceId))!;
    const institute = (await ctx.db.get("institutes", instituteId))!;
    const names = await namesOf(ctx, [payment.studentUserId, payment.recordedBy]);
    return {
      instituteName: institute.name,
      receiptNo: payment.receiptNo,
      at: payment._creationTime,
      studentName: names.get(payment.studentUserId)!,
      recordedBy: names.get(payment.recordedBy)!,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      method: payment.method,
      reference: payment.reference,
      instalmentNo: invoice.instalmentNo,
      invoiceAmountMinor: invoice.amountMinor,
      invoicePaidMinor: invoice.paidMinor,
      timezone: institute.timezone,
    };
  },
});
