<script lang="ts">
  import { page } from "$app/state";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const batchId = $derived(page.params.batchId as Id<"batches">);
  const now = Date.now();
  const brief = useQuery(api.briefs.queries.nextClass, () => (inst.data ? { batchId, now } : "skip"));
  let message = $state("");

  const done = async (itemId: Id<"classPlanItems">) => {
    message = "";
    try {
      await client.mutation(api.doubts.mutations.markPlanItemDone, { instituteId: inst.id, itemId });
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Next-class brief | GurukulOS</title></svelte:head>

<section class="brief">
  {#if brief.error}
    <p role="alert">{errorMessage(brief.error)}</p>
  {:else if !brief.data}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else}
    {@const b = brief.data}
    <h1>Next-class brief: {b.batchName}</h1>
    {#if message}<p role="alert">{message}</p>{/if}

    <h2>Cover in class</h2>
    <ul>
      {#each b.toCover as c (c._id)}
        <li>{c.note} <button onclick={() => done(c._id)}>Done</button></li>
      {/each}
      {#each b.topDoubts as d (d.label)}
        <li>{d.label} <small>({d.reasons.join(", ")})</small></li>
      {/each}
      {#if !b.toCover.length && !b.topDoubts.length}<li>No open doubts.</li>{/if}
    </ul>

    <h2>Hardest homework questions</h2>
    <ul>
      {#each b.hardestHomework as h (h.label)}
        <li>{h.label}: {h.percent}% right ({h.of} checked)</li>
      {:else}
        <li>Not enough checked homework yet.</li>
      {/each}
    </ul>

    <h2>Students who need attention</h2>
    {#if b.lastTest}<p><small>Last test: {b.lastTest.title}, median {b.lastTest.median ?? "–"}</small></p>{/if}
    <ul>
      {#each b.atRisk as s (s.name)}
        <li>{s.name}: {s.reasons.join(", ")}</li>
      {:else}
        <li>No one flagged.</li>
      {/each}
    </ul>

    <h2>Quiet strugglers</h2>
    <p><small>Asked no doubts, scored below the median, and attend under 75%.</small></p>
    <ul>
      {#each b.quietStrugglers as name (name)}<li>{name}</li>{:else}<li>None.</li>{/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.brief {
    @apply flex flex-col gap-3;
  }
</style>
