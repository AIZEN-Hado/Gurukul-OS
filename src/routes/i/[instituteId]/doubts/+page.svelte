<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import { uploadPhoto } from "#lib/gurukul/photo.js";

  type TargetType = "homework_item" | "session" | "topic";

  const inst = useInstitute();
  const client = useConvexClient();
  const from = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const batches = useQuery(api.batches.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const mine = useQuery(api.doubts.queries.mine, () => (inst.data ? { instituteId: inst.id } : "skip"));

  let batchId = $state<Id<"batches"> | "">("");
  let target = $state("");
  let bodyMd = $state("");
  let whatTriedMd = $state("");
  let message = $state("");
  let photo = $state<FileList | null>(null);

  const targets = useQuery(api.doubts.queries.targets, () => (batchId ? { batchId, from } : "skip"));
  const picked = $derived(target ? (JSON.parse(target) as { targetType: TargetType; targetId: string }) : null);
  const similar = useQuery(api.doubts.queries.similar, () =>
    batchId && picked ? { batchId, targetType: picked.targetType, targetId: picked.targetId, text: bodyMd } : "skip",
  );

  const run = async (fn: () => Promise<unknown>, done = "") => {
    message = "";
    try {
      await fn();
      message = done;
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const post = (e: SubmitEvent) => {
    e.preventDefault();
    const b = batchId;
    if (!b || !picked) return;
    void run(async () => {
      const file = photo?.[0];
      const imageId = file ? await uploadPhoto(await client.mutation(api.photos.mutations.uploadUrl, { instituteId: inst.id }), file) : undefined;
      await client.mutation(api.doubts.mutations.post, { batchId: b, ...picked, bodyMd, whatTriedMd, imageId });
      bodyMd = whatTriedMd = "";
      photo = null;
    }, "Posted. Your teacher will see it in their inbox.");
  };
</script>

<svelte:head><title>My doubts | GurukulOS</title></svelte:head>

<section class="doubts">
  <h1>Ask a doubt</h1>
  <p>Your doubt goes to your teacher, not to an AI. Pick what it's about and say what you tried.</p>
  {#if message}<p role="status">{message}</p>{/if}

  <form onsubmit={post}>
    <label>
      Batch
      <select bind:value={batchId} required>
        <option value="" disabled>Choose</option>
        {#each (batches.data ?? []).filter((b) => !b.waitingForConsent) as b (b._id)}<option value={b._id}>{b.name}</option>{/each}
      </select>
    </label>
    <label>
      About
      <select bind:value={target} required>
        <option value="" disabled>Choose</option>
        {#each targets.data ?? [] as t (t.targetId)}
          <option value={JSON.stringify({ targetType: t.targetType, targetId: t.targetId })}>{t.label}</option>
        {/each}
      </select>
    </label>
    <label>Your doubt <textarea bind:value={bodyMd} required minlength="5" maxlength="3000"></textarea></label>

    {#if similar.data?.length}
      <fieldset>
        <legend>Others already asked</legend>
        {#each similar.data as s (s._id)}
          <p>
            <MathText text={s.bodyMd} /> ({s.supporterCount} stuck, {s.why})
            <button type="button" onclick={() => run(() => client.mutation(api.doubts.mutations.meToo, { instituteId: inst.id, doubtId: s._id }), "Added you to this doubt.")}>Me too</button>
          </p>
        {/each}
      </fieldset>
    {/if}

    <label>What you tried <textarea bind:value={whatTriedMd} required minlength="5" maxlength="3000"></textarea></label>
    <label>Photo of your working (optional) <input type="file" accept="image/*" bind:files={photo} /></label>
    <button type="submit">Post</button>
  </form>

  <h2>Your doubts</h2>
  {#each mine.data ?? [] as d (d._id)}
    <article>
      <p class="head">
        <strong>{d.targetLabel}</strong>
        <Pill tone={d.status === "open" ? "warn" : d.status === "resolved" ? "ok" : "plain"}>{d.status.replaceAll("_", " ")}</Pill>
        <small>{dateTime(d._creationTime, inst.data!.timezone)}</small>
      </p>
      <p><MathText text={d.bodyMd} /></p>
      {#each d.replies as r (r._id)}<p class="reply"><b>Teacher</b> <MathText text={r.bodyMd} /></p>{/each}
      {#if d.status === "answered" || d.status === "in_class" || d.status === "meet_in_person"}
        <button onclick={() => run(() => client.mutation(api.doubts.mutations.feedback, { instituteId: inst.id, doubtId: d._id, gotIt: true }))}>Got it</button>
        <button onclick={() => run(() => client.mutation(api.doubts.mutations.feedback, { instituteId: inst.id, doubtId: d._id, gotIt: false }))}>Still confused</button>
      {/if}
    </article>
  {:else}
    <p><small>You haven't asked a doubt yet.</small></p>
  {/each}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.doubts {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-xl flex-col gap-2;
    }
    article {
      @apply flex flex-col gap-1;

      p.head {
        @apply flex flex-wrap items-center gap-2;
      }
      /* The teacher's answer sits on a soft wash so it stands apart from the question */
      p.reply {
        @apply flex flex-col gap-0.5 rounded-lg bg-primary-tint px-3 py-2;

        b {
          @apply text-sm text-primary;
        }
      }
    }
  }
</style>
