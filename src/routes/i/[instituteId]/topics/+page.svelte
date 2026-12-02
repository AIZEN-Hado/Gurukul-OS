<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const subjects = useQuery(api.topics.queries.subjects, {});
  let subject = $state("Physics");
  const topics = useQuery(api.topics.queries.list, () => (inst.data ? { instituteId: inst.id, exam: "JEE", subject } : "skip"));

  let name = $state("");
  let parentId = $state<Id<"topics"> | "">("");
  let message = $state("");

  const run = async (fn: () => Promise<unknown>) => {
    message = "";
    try {
      await fn();
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const add = (e: SubmitEvent) => {
    e.preventDefault();
    void run(async () => {
      await client.mutation(api.topics.mutations.create, { instituteId: inst.id, exam: "JEE", subject, name, parentId: parentId || undefined });
      name = "";
    });
  };
  const chapters = $derived((topics.data ?? []).filter((t) => !t.parentId));
  const under = (id: string) => (topics.data ?? []).filter((t) => t.parentId === id);
</script>

<svelte:head><title>Syllabus | GurukulOS</title></svelte:head>

<section class="topics">
  <h1>Syllabus (JEE)</h1>
  <p><small>Chapters come with GurukulOS and can't be changed. Add your own topics under them, then tag questions with them.</small></p>
  <label>
    Subject
    <select bind:value={subject}>
      {#each subjects.data ?? [] as s (s)}<option value={s}>{s}</option>{/each}
    </select>
  </label>
  {#if message}<p role="alert">{message}</p>{/if}

  {#if !chapters.length && !topics.isLoading}
    <p>The syllabus hasn't been loaded on this deployment yet (see HANDOFF: run the seed once).</p>
  {/if}
  <ol>
    {#each chapters as c (c._id)}
      <li>
        {c.name}
        {#if under(c._id).length}
          <ul>
            {#each under(c._id) as t (t._id)}
              <li>
                {t.name}
                {#if t.own}<button onclick={() => run(() => client.mutation(api.topics.mutations.remove, { instituteId: inst.id, topicId: t._id }))}>Remove</button>{/if}
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ol>

  <h2>Add a topic</h2>
  <form onsubmit={add}>
    <label>
      Under chapter
      <select bind:value={parentId}>
        <option value="">None (a new chapter)</option>
        {#each chapters as c (c._id)}<option value={c._id}>{c.name}</option>{/each}
      </select>
    </label>
    <label>Topic <input bind:value={name} required maxlength="200" /></label>
    <button type="submit">Add</button>
  </form>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.topics {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
