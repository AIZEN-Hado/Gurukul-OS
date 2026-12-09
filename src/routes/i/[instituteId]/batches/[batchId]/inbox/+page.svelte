<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import { page } from "$app/state";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type TargetType = "homework_item" | "test_question" | "session" | "topic";

  const inst = useInstitute();
  const client = useConvexClient();
  const batchId = $derived(page.params.batchId as Id<"batches">);
  const now = Date.now();
  const inbox = useQuery(api.doubts.queries.inbox, () => (inst.data ? { batchId, now } : "skip"));

  let openKey = $state("");
  let reply = $state("");
  let reuseId = $state<Id<"answerBank"> | undefined>(undefined);
  let message = $state("");

  const openGroup = $derived(inbox.data?.find((g) => `${g.targetType}:${g.targetId}` === openKey));
  const suggestions = useQuery(api.answerBank.queries.suggestions, () =>
    openGroup ? { batchId, targetType: openGroup.targetType, targetId: openGroup.targetId, text: openGroup.doubts[0]?.bodyMd ?? "" } : "skip",
  );

  const act = async (targetType: TargetType, targetId: string, action: "reply" | "cover_in_class" | "meet_in_person" | "resolve") => {
    message = "";
    try {
      await client.mutation(api.doubts.mutations.groupAction, {
        batchId,
        targetType,
        targetId,
        action,
        bodyMd: action === "reply" ? reply : undefined,
        reuseAnswerId: action === "reply" ? reuseId : undefined,
      });
      reply = "";
      reuseId = undefined;
      openKey = "";
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Doubt inbox | GurukulOS</title></svelte:head>

<section class="inbox">
  <h1>Doubt inbox</h1>
  {#if message}<p role="alert">{message}</p>{/if}
  {#if inbox.isLoading}
    <p class="bone">Loading open doubts</p>
  {:else if inbox.error}
    <p role="alert">{errorMessage(inbox.error)}</p>
  {:else}
    {#each inbox.data ?? [] as g (g.targetType + g.targetId)}
      {@const key = `${g.targetType}:${g.targetId}`}
      <article>
        <h2 class="topic">{g.targetLabel} <Pill tone="warn">{g.students} stuck</Pill></h2>
        <p><small>Why it's here: {g.reasons.join(", ")}</small></p>
        <ul>
          {#each g.doubts as d (d._id)}
            <li>
              <b>{d.by}</b>
              {#if d.stillConfused}<Pill tone="bad">Still confused</Pill>{/if}
              <span class="doubt"><MathText text={d.bodyMd} /></span>
              <small>Tried: <MathText text={d.whatTriedMd} /></small>
              {#if d.imageUrl}<a href={d.imageUrl} target="_blank" rel="noopener noreferrer">Photo</a>{/if}
            </li>
          {/each}
        </ul>
        {#if openKey === key}
          {#if suggestions.data?.length}
            <fieldset>
              <legend>Past answers</legend>
              {#each suggestions.data as s (s._id)}
                <p>
                  <MathText text={s.bodyMd} /> <small>({s.why}, reused {s.timesReused} times)</small>
                  <button onclick={() => ((reply = s.bodyMd), (reuseId = s._id))}>Use this</button>
                </p>
              {/each}
            </fieldset>
          {/if}
          <label>Reply to all {g.students} <textarea bind:value={reply} oninput={() => (reuseId = undefined)} maxlength="5000"></textarea></label>
          <button onclick={() => act(g.targetType, g.targetId, "reply")} disabled={!reply.trim()}>Send reply</button>
        {:else}
          <button onclick={() => ((openKey = key), (reply = ""))}>Reply</button>
        {/if}
        <button onclick={() => act(g.targetType, g.targetId, "cover_in_class")}>Cover in next class</button>
        <button onclick={() => act(g.targetType, g.targetId, "meet_in_person")}>Meet in person</button>
        <button onclick={() => act(g.targetType, g.targetId, "resolve")}>Resolve</button>
      </article>
    {:else}
      <p><small>No open doubts. Students' questions will appear here, grouped by topic.</small></p>
    {/each}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.inbox {
    @apply flex flex-col gap-4;

    article {
      @apply flex flex-col gap-2;

      h2.topic {
        @apply flex flex-wrap items-center gap-2 text-lg font-semibold;
      }
      span.doubt {
        @apply basis-full;
      }
    }
  }
</style>
