<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import type { Batch } from "./types.js";

  let { batch }: { batch: Batch } = $props();
  const client = useConvexClient();
  const students = useQuery(api.batches.queries.students, () => ({ batchId: batch._id }));
  let error = $state("");

  const remove = async (enrollmentId: Id<"enrollments">) => {
    error = "";
    try {
      await client.mutation(api.batches.mutations.removeStudent, { instituteId: batch.instituteId, enrollmentId });
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<section class="batch-students">
  <h2>Students ({students.data?.length ?? 0})</h2>
  {#if batch.inviteCode}
    <p>Join code: <strong>{batch.inviteCode}</strong> (students enter it after signing in)</p>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
  <ul>
    {#each students.data ?? [] as s (s.enrollmentId)}
      <li>
        <a href={`${resolve("/i/[instituteId]/progress", { instituteId: batch.instituteId })}?student=${encodeURIComponent(s.userId)}`}>{s.name}</a>
        {#if s.status === "pending_consent"}(waiting for parent consent){/if}
        {#if batch.canManage}<button onclick={() => remove(s.enrollmentId)}>Remove from batch</button>{/if}
      </li>
    {:else}
      <li>No students yet.</li>
    {/each}
  </ul>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch-students {
    @apply flex flex-col gap-2;
  }
</style>
