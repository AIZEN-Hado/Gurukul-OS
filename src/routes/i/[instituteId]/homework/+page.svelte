<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const canSet = $derived(hasRole(inst.data, "owner", "admin", "educator"));
  const list = useQuery(api.homework.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const batches = useQuery(api.batches.queries.list, () => (inst.data && canSet ? { instituteId: inst.id } : "skip"));
  const questions = useQuery(api.questions.queries.list, () => (inst.data && canSet ? { instituteId: inst.id, status: "approved" as const } : "skip"));

  let title = $state("");
  let dueAt = $state("");
  let batchIds = $state<Id<"batches">[]>([]);
  let items = $state<{ questionId: Id<"questions">; hints: string }[]>([]);
  let adding = $state<Id<"questions"> | "">("");
  let message = $state("");

  const create = async (e: SubmitEvent) => {
    e.preventDefault();
    message = "";
    try {
      await client.mutation(api.homework.mutations.create, {
        batchIds,
        title,
        dueAt: new Date(dueAt).getTime(),
        items: items.map((i) => ({ questionId: i.questionId, hints: i.hints.split("\n") })),
      });
      title = dueAt = "";
      items = [];
      message = "Homework set";
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Homework | GurukulOS</title></svelte:head>

<section class="homework">
  <h1>Homework</h1>
  {#if message}<p role="status">{message}</p>{/if}
  <ul>
    {#each list.data ?? [] as h (h._id)}
      <li>
        <a href={resolve("/i/[instituteId]/homework/[homeworkId]", { instituteId: inst.id, homeworkId: h._id })}>{h.title}</a>
        <small>Due {dateTime(h.dueAt, inst.data!.timezone)}</small>
      </li>
    {:else}
      <li>No homework set.</li>
    {/each}
  </ul>

  {#if canSet}
    <h2>Set homework</h2>
    <form onsubmit={create}>
      <label>Title <input bind:value={title} required maxlength="200" /></label>
      <label>Due <input type="datetime-local" bind:value={dueAt} required /></label>
      <fieldset>
        <legend>Batches</legend>
        {#each batches.data ?? [] as b (b._id)}<label><input type="checkbox" value={b._id} bind:group={batchIds} /> {b.name}</label>{/each}
      </fieldset>
      {#each items as item, i (item.questionId)}
        <fieldset>
          <legend>Q{i + 1}: {questions.data?.find((q) => q._id === item.questionId)?.stemMd.slice(0, 80)}</legend>
          <label>Hint ladder (one hint per line, unlocked in order) <textarea bind:value={item.hints}></textarea></label>
          <button type="button" onclick={() => items.splice(i, 1)}>Remove</button>
        </fieldset>
      {/each}
      <label>
        Add an approved question
        <select bind:value={adding} onchange={() => { if (adding && !items.some((x) => x.questionId === adding)) items.push({ questionId: adding, hints: "" }); adding = ""; }}>
          <option value="">Choose</option>
          {#each questions.data ?? [] as q (q._id)}<option value={q._id}>{q.stemMd.slice(0, 80)}</option>{/each}
        </select>
      </label>
      <button type="submit" disabled={!items.length || !batchIds.length}>Set homework</button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.homework {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-xl flex-col gap-2;
    }
  }
</style>
