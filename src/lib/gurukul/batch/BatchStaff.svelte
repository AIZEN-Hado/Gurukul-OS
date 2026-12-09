<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import type { Batch } from "./types.js";

  let { batch }: { batch: Batch } = $props();
  const client = useConvexClient();
  const staff = useQuery(api.members.queries.staff, () => (batch.canManage ? { instituteId: batch.instituteId } : "skip"));

  let userId = $state("");
  let subject = $state("");
  let error = $state("");

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const assign = (e: SubmitEvent) => {
    e.preventDefault();
    void run(() => client.mutation(api.batches.mutations.assignStaff, { batchId: batch._id, userId, subject }));
  };
  const unassign = (batchStaffId: Id<"batchStaff">) =>
    run(() => client.mutation(api.batches.mutations.unassignStaff, { instituteId: batch.instituteId, batchStaffId }));
</script>

<section class="batch-staff">
  <h2>Teachers</h2>
  <ul>
    {#each batch.staff as s (s._id)}
      <li>
        {s.name}{#if s.subject}<small>{s.subject}</small>{/if}
        {#if batch.canManage}<button onclick={() => unassign(s._id)}>Remove</button>{/if}
      </li>
    {:else}
      <li>No one assigned yet.</li>
    {/each}
  </ul>
  {#if batch.canManage}
    <form onsubmit={assign}>
      <label>
        Educator or assistant
        <select bind:value={userId} required>
          <option value="" disabled>Choose</option>
          {#each staff.data ?? [] as p (p.userId + p.role)}
            <option value={p.userId}>{p.name} ({p.role})</option>
          {/each}
        </select>
      </label>
      <label>
        Subject
        <select bind:value={subject}>
          <option value="">All subjects</option>
          {#each batch.subjects as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <button type="submit">Assign</button>
    </form>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch-staff {
    @apply flex flex-col gap-2;

    form {
      @apply flex flex-wrap items-end gap-2;
    }
  }
</style>
