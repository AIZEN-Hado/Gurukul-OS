<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type Status = "open" | "in_progress" | "done" | "rejected";

  const inst = useInstitute();
  const client = useConvexClient();
  const rows = useQuery(api.privacy.queries.forInstitute, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const now = Date.now();
  let notes = $state<Record<string, string>>({});
  let error = $state("");

  const erase = async (requestId: Id<"dataRequests">, name: string) => {
    if (!confirm(`Erase ${name}'s records in this institute? This can't be undone.`)) return;
    error = "";
    try {
      await client.mutation(api.privacy.mutations.erase, { instituteId: inst.id, requestId });
    } catch (err) {
      error = errorMessage(err);
    }
  };

  const resolveRequest = async (requestId: Id<"dataRequests">, status: Status) => {
    error = "";
    try {
      await client.mutation(api.privacy.mutations.resolve, { instituteId: inst.id, requestId, status, note: notes[requestId] ?? "" });
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Data requests | GurukulOS</title></svelte:head>

<section class="data-requests">
  <h1>Data requests</h1>
  <p><small>Erasing deletes the person's learning records here. Fee, consent and audit records are kept for their legal period.</small></p>
  {#if error}<p role="alert">{error}</p>{/if}
  {#each rows.data ?? [] as r (r._id)}
    <article>
      <h2>{r.type}: {r.requesterName} <Pill tone={r.status === "done" ? "ok" : r.status === "rejected" ? "bad" : "warn"}>{r.status.replace("_", " ")}</Pill></h2>
      <p>
        <small>
          Sent {dateTime(r._creationTime, inst.data!.timezone)}, waiting
          {Math.floor(((r.resolvedAt ?? now) - r._creationTime) / 86_400_000)} days
        </small>
      </p>
      <p>{r.details}</p>
      {#if r.resolutionNote}<p>Note: {r.resolutionNote}</p>{/if}
      {#if r.status === "open" || r.status === "in_progress"}
        <label>Note <input bind:value={notes[r._id]} maxlength="2000" /></label>
        <button onclick={() => resolveRequest(r._id, "in_progress")}>In progress</button>
        {#if r.type === "erasure"}
          <button onclick={() => erase(r._id, r.requesterName)}>Erase records</button>
        {/if}
        <button onclick={() => resolveRequest(r._id, "done")}>Done</button>
        <button onclick={() => resolveRequest(r._id, "rejected")}>Reject</button>
      {/if}
    </article>
  {:else}
    <p>No requests.</p>
  {/each}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.data-requests {
    @apply flex flex-col gap-3;

    article {
      @apply flex flex-col gap-1;
    }
  }
</style>
