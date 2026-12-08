<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const itemId = $derived(page.params.itemId as Id<"homeworkItems">);
  const col = useQuery(api.homework.queries.column, () => (inst.data ? { instituteId: inst.id, homeworkItemId: itemId } : "skip"));
  let comments = $state<Record<string, string>>({});
  let message = $state("");

  const mark = async (submissionId: Id<"homeworkSubmissions">, value: number) => {
    message = "";
    try {
      await client.mutation(api.homework.mutations.mark, { instituteId: inst.id, submissionId, mark: value, comment: comments[submissionId] });
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const answerText = (r: { optionIds?: string[]; value?: number; text?: string }) =>
    r.text ?? (r.value !== undefined ? String(r.value) : (r.optionIds ?? []).join(", ").toUpperCase());
  const pos = $derived(col.data ? col.data.itemIds.indexOf(itemId) : -1);
</script>

<svelte:head><title>Check homework | GurukulOS</title></svelte:head>

<section class="check">
  {#if col.error}
    <p role="alert">{errorMessage(col.error)}</p>
  {:else if col.data}
    {@const c = col.data}
    <h1>{c.homeworkTitle}: Q{c.position + 1}</h1>
    <p><MathText text={c.question.stemMd} /></p>
    {#if c.question.answer.rubric}<p>Looking for: <MathText text={c.question.answer.rubric} /></p>{/if}
    <p>
      {#if pos > 0}<a href={resolve("/i/[instituteId]/homework/check/[itemId]", { instituteId: inst.id, itemId: c.itemIds[pos - 1] })}>Previous question</a>{/if}
      {#if pos < c.itemIds.length - 1}<a href={resolve("/i/[instituteId]/homework/check/[itemId]", { instituteId: inst.id, itemId: c.itemIds[pos + 1] })}>Next question</a>{/if}
    </p>
    {#if message}<p role="alert">{message}</p>{/if}
    <table>
      <thead><tr><th>Student</th><th>Answer</th><th>Hints</th><th>Auto</th><th>Mark</th></tr></thead>
      <tbody>
        {#each c.submissions as s (s._id)}
          <tr>
            <td>{s.name}{s.isLate ? " (late)" : ""}</td>
            <td>
              {answerText(s.response)}
              {#if s.imageUrl}<a href={s.imageUrl} target="_blank" rel="noopener noreferrer">Photo</a>{/if}
            </td>
            <td>{s.hintsUsed}</td>
            <td>{s.autoCorrect === undefined ? "–" : s.autoCorrect ? "right" : "wrong"}</td>
            <td>
              <input placeholder="Comment" bind:value={comments[s._id]} />
              <button onclick={() => mark(s._id, 1)}>✓ Right</button>
              <button onclick={() => mark(s._id, 0.5)}>½</button>
              <button onclick={() => mark(s._id, 0)}>✗ Wrong</button>
              {#if s.educatorMark !== undefined}(marked {s.educatorMark}){/if}
            </td>
          </tr>
        {:else}
          <tr><td colspan="5">No answers yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.check {
    @apply flex flex-col gap-3 overflow-x-auto;
  }
</style>
