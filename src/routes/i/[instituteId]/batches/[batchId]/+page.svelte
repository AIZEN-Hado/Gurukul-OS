<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import BatchContent from "#lib/gurukul/batch/BatchContent.svelte";
  import BatchFees from "#lib/gurukul/batch/BatchFees.svelte";
  import BatchSchedule from "#lib/gurukul/batch/BatchSchedule.svelte";
  import BatchStaff from "#lib/gurukul/batch/BatchStaff.svelte";
  import BatchStudents from "#lib/gurukul/batch/BatchStudents.svelte";

  const inst = useInstitute();
  const client = useConvexClient();
  const batchId = $derived(page.params.batchId as Id<"batches">);
  const batch = useQuery(api.batches.queries.get, () => (inst.data ? { batchId } : "skip"));
  let error = $state("");

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>{batch.data?.name ?? "Batch"} | GurukulOS</title></svelte:head>

<section class="batch">
  {#if batch.isLoading}
    <p>Loading…</p>
  {:else if batch.error}
    <p role="alert">{errorMessage(batch.error)}</p>
  {:else if batch.data}
    {@const b = batch.data}
    <h1>{b.name}</h1>
    <p>
      {b.exam} · {b.subjects.join(", ")}
      {#if b.startDate}· {b.startDate} to {b.endDate ?? "…"}{/if}
      {#if b.archived}· archived (read-only){/if}
    </p>
    {#if b.canAssist}
      <p>
        <a href={resolve("/i/[instituteId]/batches/[batchId]/inbox", { instituteId: inst.id, batchId })}>Doubt inbox</a> ·
        <a href={resolve("/i/[instituteId]/batches/[batchId]/brief", { instituteId: inst.id, batchId })}>Next-class brief</a>
      </p>
    {/if}
    {#if b.canManage}
      <p>
        <button onclick={() => run(() => client.mutation(api.batches.mutations.rotateCode, { batchId }))}>New join code</button>
        <button onclick={() => run(() => client.mutation(api.batches.mutations.setArchived, { batchId, archived: !b.archived }))}>
          {b.archived ? "Unarchive" : "Archive"}
        </button>
      </p>
    {/if}
    {#if error}<p role="alert">{error}</p>{/if}

    <BatchStaff batch={b} />
    {#if b.canAssist}<BatchStudents batch={b} />{/if}
    <BatchSchedule batch={b} />
    <BatchContent batch={b} />
    {#if b.canManage && inst.data}<BatchFees batch={b} currency={inst.data.currency} />{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch {
    @apply flex flex-col gap-4;
  }
</style>
