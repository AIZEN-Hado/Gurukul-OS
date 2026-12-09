<script lang="ts">
  import { resolve } from "$app/paths";
  import Pill from "#lib/ui/Pill.svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { money, toMinor, todayIso } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const isFeeStaff = $derived(hasRole(inst.data, "owner", "admin", "assistant"));
  const isParent = $derived(hasRole(inst.data, "parent"));
  const today = todayIso();

  const dues = useQuery(api.fees.queries.dues, () => (inst.data && isFeeStaff ? { instituteId: inst.id } : "skip"));
  const children = useQuery(api.guardians.queries.myChildren, () => (inst.data && isParent ? { instituteId: inst.id } : "skip"));
  let studentUserId = $state<string | undefined>(undefined);
  const mine = useQuery(api.fees.queries.forStudent, () =>
    inst.data && (hasRole(inst.data, "student") || studentUserId) ? { instituteId: inst.id, studentUserId } : "skip",
  );

  let paying = $state<Id<"invoices"> | null>(null);
  let amount = $state("");
  let method = $state<"cash" | "upi" | "bank" | "other">("cash");
  let reference = $state("");
  let requestId = $state(crypto.randomUUID());
  let message = $state("");

  const record = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!paying || !inst.data) return;
    message = "";
    try {
      await client.mutation(api.fees.mutations.recordPayment, {
        instituteId: inst.id,
        invoiceId: paying,
        amountMinor: toMinor(amount, inst.data.currency),
        method,
        reference,
        clientRequestId: requestId,
      });
      paying = null;
      amount = reference = "";
      requestId = crypto.randomUUID();
      message = "Payment recorded";
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const waive = async (invoiceId: Id<"invoices">) => {
    message = "";
    try {
      await client.mutation(api.fees.mutations.waive, { instituteId: inst.id, invoiceId });
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const upiLink = (upiId: string, name: string, amountMinor: number, currency: string, note: string) =>
    `upi://pay?${new URLSearchParams({ pa: upiId, pn: name, am: (amountMinor / 100).toFixed(2), cu: currency, tn: note })}`;
</script>

<svelte:head><title>Fees | GurukulOS</title></svelte:head>

<section class="fees">
  <h1>Fees</h1>
  <p class="promise">Fees go straight to the institute. GurukulOS never receives the money.</p>
  {#if message}<p role="status">{message}</p>{/if}

  {#if isFeeStaff}
    <h2>Dues</h2>
    {#if dues.isLoading}
      <p class="bone" aria-busy="true">Loading…</p>
    {:else}
      <table>
        <thead><tr><th>Student</th><th>Batch</th><th>Instalment</th><th>Due</th><th>Left to pay</th><th></th></tr></thead>
        <tbody>
          {#each dues.data ?? [] as d (d._id)}
            <tr>
              <td>{d.studentName}</td>
              <td>{d.batchName}</td>
              <td>{d.instalmentNo}</td>
              <td>{d.dueDate} {#if d.dueDate < today}<Pill tone="bad">Overdue</Pill>{/if}</td>
              <td>{money(d.amountMinor - d.paidMinor, d.currency)}</td>
              <td>
                <button onclick={() => (paying = d._id)}>Record payment</button>
                {#if hasRole(inst.data, "owner", "admin")}<button onclick={() => waive(d._id)}>Waive</button>{/if}
              </td>
            </tr>
          {:else}
            <tr><td colspan="6">Nothing due.</td></tr>
          {/each}
        </tbody>
      </table>
      {#if paying}
        <form onsubmit={record}>
          <label>Amount ({inst.data?.currency}) <input inputmode="decimal" bind:value={amount} required /></label>
          <label>
            Method
            <select bind:value={method}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank">Bank transfer</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>Reference (optional) <input bind:value={reference} maxlength="100" /></label>
          <button type="submit">Save</button>
          <button type="button" onclick={() => (paying = null)}>Cancel</button>
        </form>
      {/if}
    {/if}
  {/if}

  {#if isParent}
    <label>
      Child
      <select bind:value={studentUserId}>
        <option value={undefined}>Choose</option>
        {#each children.data ?? [] as c (c.userId)}<option value={c.userId}>{c.name}</option>{/each}
      </select>
    </label>
  {/if}

  {#if mine.data}
    {@const m = mine.data}
    <h2>{studentUserId ? "Your child's fees" : "Your fees"}</h2>
    <table>
      <thead><tr><th>Instalment</th><th>Due</th><th>Amount</th><th>Paid</th><th>Status</th><th></th></tr></thead>
      <tbody>
        {#each m.invoices as inv (inv._id)}
          <tr>
            <td>{inv.instalmentNo}</td>
            <td>{inv.dueDate}</td>
            <td>{money(inv.amountMinor, inv.currency)}</td>
            <td>{money(inv.paidMinor, inv.currency)}</td>
            <td>
              <Pill tone={inv.status === "paid" ? "ok" : inv.status === "waived" ? "plain" : inv.dueDate < today ? "bad" : "warn"}>
                {inv.status !== "paid" && inv.status !== "waived" && inv.dueDate < today ? `${inv.status}, overdue` : inv.status}
              </Pill>
            </td>
            <td>
              {#if m.upiId && (inv.status === "due" || inv.status === "partial")}
                <a href={upiLink(m.upiId, m.instituteName, inv.amountMinor - inv.paidMinor, inv.currency, `Instalment ${inv.instalmentNo}`)}>Pay with UPI</a>
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td colspan="6">No invoices.</td></tr>
        {/each}
      </tbody>
    </table>
    <h3>Receipts</h3>
    <ul>
      {#each m.payments as p (p._id)}
        <li>
          <a href={resolve("/i/[instituteId]/receipts/[paymentId]", { instituteId: inst.id, paymentId: p._id })}>
            Receipt {p.receiptNo}
          </a>
          <small>{money(p.amountMinor, inst.data!.currency)} by {p.method}</small>
        </li>
      {:else}
        <li>None yet.</li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.fees {
    @apply flex flex-col gap-3;

    /* A promise to the parent, so it reads as a statement rather than small print */
    p.promise {
      @apply self-start rounded-lg bg-success-tint px-3 py-2 text-sm font-medium text-success;
    }

    form {
      @apply flex flex-wrap items-end gap-2;
    }
  }
</style>
