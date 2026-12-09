<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const list = useQuery(api.announcements.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const canPost = $derived(hasRole(inst.data, "owner", "admin", "educator"));
  const batches = useQuery(api.batches.queries.list, () => (inst.data && canPost ? { instituteId: inst.id } : "skip"));

  let selected = $state<Id<"batches">[]>([]);
  let title = $state("");
  let bodyMd = $state("");
  let error = $state("");

  const post = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      await client.mutation(api.announcements.mutations.post, { batchIds: selected, title, bodyMd });
      title = bodyMd = "";
      selected = [];
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const whatsapp = (a: { title: string; bodyMd: string }) =>
    `https://wa.me/?text=${encodeURIComponent(`${a.title}\n\n${a.bodyMd}`)}`;
</script>

<svelte:head><title>Announcements | GurukulOS</title></svelte:head>

<section class="announcements">
  <h1>Announcements</h1>

  {#if canPost}
    <form onsubmit={post}>
      <fieldset>
        <legend>Batches</legend>
        {#each batches.data ?? [] as b (b._id)}
          <label><input type="checkbox" value={b._id} bind:group={selected} /> {b.name}</label>
        {/each}
      </fieldset>
      <label>Title <input bind:value={title} required maxlength="200" /></label>
      <label>Message <textarea bind:value={bodyMd} required maxlength="5000"></textarea></label>
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit" disabled={!selected.length}>Post</button>
    </form>
  {/if}

  {#if list.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else}
    {#each list.data ?? [] as a (a._id)}
      <article>
        <h2>{a.title}</h2>
        <p><small>{a.by}, {dateTime(a.at, inst.data!.timezone)}</small></p>
        <p><MathText text={a.bodyMd} /></p>
        {#if canPost}<a href={whatsapp(a)} target="_blank" rel="noopener">Share on WhatsApp</a>{/if}
      </article>
    {:else}
      <p><small>No announcements yet.</small></p>
    {/each}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.announcements {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
    article {
      @apply flex flex-col gap-1;
    }
  }
</style>
