<script lang="ts">
  import { goto } from "$app/navigation";
  import Pill from "#lib/ui/Pill.svelte";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const canBuild = $derived(hasRole(inst.data, "owner", "admin", "educator"));
  const tests = useQuery(api.tests.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const batches = useQuery(api.batches.queries.list, () => (inst.data && canBuild ? { instituteId: inst.id } : "skip"));

  let title = $state("");
  let durationMin = $state(180);
  let opensAt = $state("");
  let closesAt = $state("");
  let preset = $state<"jee_main" | "jee_advanced" | "custom">("jee_main");
  let batchIds = $state<Id<"batches">[]>([]);
  let error = $state("");

  const create = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const testId = await client.mutation(api.tests.mutations.create, {
        instituteId: inst.id,
        title,
        durationMin: Number(durationMin),
        opensAt: new Date(opensAt).getTime(),
        closesAt: new Date(closesAt).getTime(),
        batchIds,
        preset,
      });
      await goto(resolve("/i/[instituteId]/tests/[testId]", { instituteId: inst.id, testId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Tests | GurukulOS</title></svelte:head>

<section class="tests">
  <h1>Tests</h1>
  <ul>
    {#each tests.data ?? [] as t (t._id)}
      <li>
        <a href={resolve("/i/[instituteId]/tests/[testId]", { instituteId: inst.id, testId: t._id })}>{t.title}</a>
        <Pill tone={t.status === "published" ? "ok" : "plain"}>{t.status}</Pill>
        {#if t.attempt}<Pill tone={t.attempt.submitted ? "ok" : "warn"}>{t.attempt.submitted ? "Submitted" : "In progress"}</Pill>{/if}
        <small>
          {dateTime(t.opensAt, inst.data!.timezone)} to {dateTime(t.closesAt, inst.data!.timezone)}, {t.durationMin} min
        </small>
      </li>
    {:else}
      <li>No tests yet.</li>
    {/each}
  </ul>

  {#if canBuild}
    <h2>New test</h2>
    <form onsubmit={create}>
      <label>Title <input bind:value={title} required maxlength="200" /></label>
      <label>Minutes <input type="number" min="5" max="360" bind:value={durationMin} required /></label>
      <label>Opens <input type="datetime-local" bind:value={opensAt} required /></label>
      <label>Closes <input type="datetime-local" bind:value={closesAt} required /></label>
      <label>
        Marking
        <select bind:value={preset}>
          <option value="jee_main">JEE Main (+4 / −1, numeric +4 / 0)</option>
          <option value="jee_advanced">JEE Advanced (partial marking for multi-correct)</option>
          <option value="custom">Custom (+4 / −1)</option>
        </select>
      </label>
      <fieldset>
        <legend>Batches</legend>
        {#each batches.data ?? [] as b (b._id)}
          <label><input type="checkbox" value={b._id} bind:group={batchIds} /> {b.name}</label>
        {/each}
      </fieldset>
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit" disabled={!batchIds.length}>Create</button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.tests {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
