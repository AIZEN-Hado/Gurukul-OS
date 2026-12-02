<script lang="ts">
  import { page } from "$app/state";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime, money } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const paymentId = $derived(page.params.paymentId as Id<"payments">);
  const receipt = useQuery(api.fees.queries.receipt, () => (inst.data ? { instituteId: inst.id, paymentId } : "skip"));
</script>

<svelte:head><title>Receipt | GurukulOS</title></svelte:head>

<section class="receipt">
  {#if receipt.error}
    <p role="alert">{errorMessage(receipt.error)}</p>
  {:else if receipt.data}
    {@const r = receipt.data}
    <h1>{r.instituteName}: receipt {r.receiptNo}</h1>
    <dl>
      <dt>Date</dt><dd>{dateTime(r.at, r.timezone)}</dd>
      <dt>Student</dt><dd>{r.studentName}</dd>
      <dt>Amount</dt><dd>{money(r.amountMinor, r.currency)}</dd>
      <dt>Method</dt><dd>{r.method}{r.reference ? ` (${r.reference})` : ""}</dd>
      <dt>Instalment</dt><dd>{r.instalmentNo}: {money(r.invoicePaidMinor, r.currency)} of {money(r.invoiceAmountMinor, r.currency)} paid</dd>
      <dt>Recorded by</dt><dd>{r.recordedBy}</dd>
    </dl>
    <button onclick={() => window.print()}>Print</button>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.receipt {
    @apply flex flex-col gap-3;

    dl {
      @apply grid grid-cols-[auto_1fr] gap-x-4 gap-y-1;
    }
  }
</style>
