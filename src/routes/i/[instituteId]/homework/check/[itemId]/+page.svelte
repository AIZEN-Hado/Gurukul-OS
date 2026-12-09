<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import Pill from "#lib/ui/Pill.svelte";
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
            <td>{s.name} {#if s.isLate}<Pill tone="warn">Late</Pill>{/if}</td>
            <td class="answer">
              {answerText(s.response)}
              {#if s.imageUrl}<a href={s.imageUrl} target="_blank" rel="noopener noreferrer">Photo</a>{/if}
            </td>
            <td>{s.hintsUsed}</td>
            <td>
              {#if s.autoCorrect === undefined}–{:else}<Pill tone={s.autoCorrect ? "ok" : "bad"}>{s.autoCorrect ? "Right" : "Wrong"}</Pill>{/if}
            </td>
            <td class="marking">
              <input placeholder="Comment" aria-label="Comment for {s.name}" bind:value={comments[s._id]} />
              <span class="marks">
                <button class="right" class:chosen={s.educatorMark === 1} onclick={() => mark(s._id, 1)}>Right</button>
                <button class="half" class:chosen={s.educatorMark === 0.5} onclick={() => mark(s._id, 0.5)}>Half</button>
                <button class="wrong" class:chosen={s.educatorMark === 0} onclick={() => mark(s._id, 0)}>Wrong</button>
              </span>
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
    @apply flex flex-col gap-3;

    td.answer {
      @apply min-w-48 whitespace-normal;
    }
    td.marking {
      @apply min-w-64;

      input {
        @apply mb-2 min-h-10 w-full rounded-lg border border-border px-3 text-sm;
      }
    }
    /* One tap per answer; the mark already given stays filled */
    span.marks {
      @apply flex gap-1.5;

      button {
        @apply min-h-10 flex-1 rounded-lg border px-3 text-sm font-semibold;
      }
      button.right {
        @apply border-success/50 text-success;
        &.chosen { @apply bg-success text-foreground; }
      }
      button.half {
        @apply border-border text-text;
        &.chosen { @apply bg-text text-foreground; }
      }
      button.wrong {
        @apply border-danger/50 text-danger;
        &.chosen { @apply bg-danger text-foreground; }
      }
    }
  }
</style>
