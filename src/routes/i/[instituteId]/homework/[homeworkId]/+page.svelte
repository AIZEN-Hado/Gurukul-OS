<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";
  import { uploadPhoto } from "#lib/gurukul/photo.js";

  type Resp = { optionIds?: string[]; value?: number; text?: string };

  const inst = useInstitute();
  const client = useConvexClient();
  const homeworkId = $derived(page.params.homeworkId as Id<"homework">);
  const isStudent = $derived(hasRole(inst.data, "student"));
  const isStaff = $derived(hasRole(inst.data, "owner", "admin", "educator", "assistant"));
  const now = Date.now();
  const hw = useQuery(api.homework.queries.forStudent, () => (inst.data && isStudent ? { instituteId: inst.id, homeworkId, now } : "skip"));
  const staffView = useQuery(api.homework.queries.items, () => (inst.data && isStaff ? { instituteId: inst.id, homeworkId } : "skip"));

  let drafts = $state<Record<string, Resp>>({});
  let message = $state("");
  let photos = $state<Record<string, FileList | null>>({});

  const run = async (fn: () => Promise<unknown>, done = "") => {
    message = "";
    try {
      await fn();
      message = done;
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const submit = (itemId: Id<"homeworkItems">) =>
    run(async () => {
      const file = photos[itemId]?.[0];
      const imageId = file ? await uploadPhoto(await client.mutation(api.photos.mutations.uploadUrl, { instituteId: inst.id }), file) : undefined;
      await client.mutation(api.homework.mutations.submit, { instituteId: inst.id, homeworkItemId: itemId, response: drafts[itemId] ?? {}, imageId });
    }, "Saved");
  const pick = (itemId: string, id: string, single: boolean) => {
    const cur = drafts[itemId]?.optionIds ?? [];
    drafts[itemId] = { optionIds: single ? [id] : cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  };
</script>

<svelte:head><title>Homework | GurukulOS</title></svelte:head>

<section class="homework-item">
  {#if message}<p role="status">{message}</p>{/if}

  {#if isStaff && staffView.data}
    <h1>{staffView.data.title}</h1>
    <p>Check one question across every student:</p>
    <ul>
      {#each staffView.data.items as i (i._id)}
        <li><a href={resolve("/i/[instituteId]/homework/check/[itemId]", { instituteId: inst.id, itemId: i._id })}>Q{i.position + 1}: {i.stemMd.slice(0, 80)}</a></li>
      {/each}
    </ul>
  {/if}

  {#if hw.error}
    <p role="alert">{errorMessage(hw.error)}</p>
  {:else if hw.data}
    {@const h = hw.data}
    <h1>{h.title}</h1>
    <p>Due {dateTime(h.dueAt, inst.data!.timezone)}</p>
    {#each h.items as item (item._id)}
      <article>
        <h2>Q{item.position + 1}</h2>
        <p><MathText text={item.stemMd} /></p>
        {#if item.type === "mcq_single" || item.type === "mcq_multi"}
          {#each item.options ?? [] as o (o.id)}
            <label>
              <input
                type={item.type === "mcq_single" ? "radio" : "checkbox"}
                name={item._id}
                checked={(drafts[item._id] ?? item.submission?.response)?.optionIds?.includes(o.id) ?? false}
                onchange={() => pick(item._id, o.id, item.type === "mcq_single")}
              />
              <MathText text={o.text} />
            </label>
          {/each}
        {:else if item.type === "short_answer"}
          <textarea value={item.submission?.response.text ?? ""} oninput={(e) => (drafts[item._id] = { text: e.currentTarget.value })}></textarea>
        {:else}
          <input type="number" step="any" value={item.submission?.response.value ?? ""} oninput={(e) => (drafts[item._id] = { value: Number(e.currentTarget.value) })} />
        {/if}
        <label>Photo of your working (optional) <input type="file" accept="image/*" bind:files={photos[item._id]} /></label>
        <button onclick={() => submit(item._id)}>Save answer</button>

        {#if item.submission}
          <p>
            Saved{item.submission.isLate ? " (late)" : ""}.
            {#if item.submission.autoCorrect !== undefined}{item.submission.autoCorrect ? "Correct" : "Not correct yet"}.{/if}
            {#if item.submission.educatorMark !== undefined}Teacher's mark: {item.submission.educatorMark}.{/if}
            {#if item.submission.educatorComment}Comment: {item.submission.educatorComment}{/if}
          </p>
        {/if}
        {#each item.hints as hint, i (i)}<p>Hint {i + 1}: <MathText text={hint} /></p>{/each}
        {#if item.hints.length < item.hintsAvailable}
          <button
            disabled={!item.submission}
            onclick={() => run(() => client.mutation(api.homework.mutations.nextHint, { instituteId: inst.id, homeworkItemId: item._id }))}
          >
            {item.submission ? `Show hint ${item.hints.length + 1}` : "Try it first to unlock hints"}
          </button>
        {/if}
        {#if item.solutionMd}<p>Solution: <MathText text={item.solutionMd} /></p>{/if}
      </article>
    {/each}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.homework-item {
    @apply flex flex-col gap-3;

    article {
      @apply flex flex-col gap-2;
    }
  }
</style>
