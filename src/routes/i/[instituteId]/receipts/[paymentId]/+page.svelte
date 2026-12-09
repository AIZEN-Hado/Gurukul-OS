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

<section class="receipt" data-designed>
  {#if receipt.error}
    <p class="problem" role="alert">{errorMessage(receipt.error)}</p>
  {:else if receipt.data}
    {@const r = receipt.data}
    <!-- A paper receipt: it prints on its own, without the app around it -->
    <article class="slip">
      <header>
        <div>
          <p class="institute">{r.instituteName}</p>
          <h1>Fee receipt</h1>
        </div>
        <p class="number">No. {r.receiptNo}</p>
      </header>
      <p class="amount">{money(r.amountMinor, r.currency)}</p>
      <dl>
        <dt>Received from</dt><dd>{r.studentName}</dd>
        <dt>Date</dt><dd>{dateTime(r.at, r.timezone)}</dd>
        <dt>Method</dt><dd>{r.method}{r.reference ? ` (${r.reference})` : ""}</dd>
        <dt>Instalment {r.instalmentNo}</dt>
        <dd>{money(r.invoicePaidMinor, r.currency)} of {money(r.invoiceAmountMinor, r.currency)} paid</dd>
        <dt>Recorded by</dt><dd>{r.recordedBy}</dd>
      </dl>
      <p class="note">Paid directly to {r.instituteName}.</p>
    </article>
    <button type="button" class="print" onclick={() => window.print()}>Print receipt</button>
  {:else}
    <p class="bone slip-placeholder" aria-busy="true">Loading…</p>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.receipt {
    @apply flex flex-col gap-4;

    p.problem {
      @apply rounded-lg border border-danger/40 bg-danger-tint px-3.5 py-2.5;
    }
    p.slip-placeholder {
      @apply h-96 max-w-lg rounded-xl;
    }

    article.slip {
      @apply flex w-full max-w-lg flex-col gap-5 rounded-xl border border-border-muted bg-foreground p-5 sm:p-7;

      header {
        @apply flex items-start justify-between gap-4 border-b border-dashed border-border pb-4;

        p.institute {
          @apply text-sm font-semibold text-primary;
        }
        h1 {
          @apply text-2xl font-semibold;
        }
        p.number {
          @apply text-sm font-semibold whitespace-nowrap text-text-muted tabular-nums;
        }
      }
      p.amount {
        @apply text-4xl leading-none font-semibold tracking-tight tabular-nums;
        font-family: var(--font-display);
      }
      dl {
        @apply grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-[0.9375rem];

        dt {
          @apply text-text-muted;
        }
        dd {
          @apply font-medium;
        }
      }
      p.note {
        @apply border-t border-dashed border-border pt-4 text-sm text-text-muted;
      }
    }

    button.print {
      @apply inline-flex min-h-11 items-center self-start rounded-lg bg-primary px-5 font-semibold text-foreground;
    }

    @media print {
      article.slip {
        @apply max-w-none border-0 p-0;
      }
    }
  }
</style>
