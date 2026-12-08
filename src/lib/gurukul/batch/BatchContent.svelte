<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import type { Batch } from "./types.js";

  let { batch }: { batch: Batch } = $props();
  const client = useConvexClient();
  const items = useQuery(api.content.queries.list, () => ({ batchId: batch._id }));

  let kind = $state<"file" | "link" | "video_link" | "note">("link");
  let title = $state("");
  let url = $state("");
  let bodyMd = $state("");
  let file = $state<FileList | null>(null);
  let busy = $state(false);
  let error = $state("");

  const add = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    busy = true;
    try {
      let fileId: Id<"_storage"> | undefined;
      if (kind === "file") {
        const chosen = file?.[0];
        if (!chosen) throw new Error("Choose a file");
        const uploadUrl = await client.mutation(api.content.mutations.uploadUrl, { batchId: batch._id });
        const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": chosen.type }, body: chosen });
        fileId = ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
      }
      await client.mutation(api.content.mutations.create, { batchId: batch._id, kind, title, url, bodyMd, fileId });
      title = url = bodyMd = "";
    } catch (err) {
      error = err instanceof Error && err.message === "Choose a file" ? err.message : errorMessage(err);
    } finally {
      busy = false;
    }
  };
  const remove = async (contentId: Id<"contentItems">) => {
    error = "";
    try {
      await client.mutation(api.content.mutations.remove, { instituteId: batch.instituteId, contentId });
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<section class="batch-content">
  <h2>Notes and resources</h2>
  <ul>
    {#each items.data ?? [] as i (i._id)}
      <li>
        {#if i.kind === "note"}
          <strong>{i.title}</strong>
          <p><MathText text={i.bodyMd ?? ""} /></p>
        {:else if i.url}
          <a href={i.url} target="_blank" rel="noopener noreferrer">{i.title}</a> ({i.kind.replace("_", " ")})
        {/if}
        {#if batch.canTeach}<button onclick={() => remove(i._id)}>Delete</button>{/if}
      </li>
    {:else}
      <li>Nothing here yet.</li>
    {/each}
  </ul>

  {#if batch.canTeach}
    <form onsubmit={add}>
      <label>
        Type
        <select bind:value={kind}>
          <option value="link">Link</option>
          <option value="video_link">Video link (unlisted YouTube, Drive)</option>
          <option value="file">PDF or image (up to 25 MB)</option>
          <option value="note">Note</option>
        </select>
      </label>
      <label>Title <input bind:value={title} required maxlength="200" /></label>
      {#if kind === "file"}
        <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" bind:files={file} required />
      {:else if kind === "note"}
        <label>Note <textarea bind:value={bodyMd} required maxlength="20000"></textarea></label>
      {:else}
        <label>Link <input type="url" bind:value={url} required placeholder="https://" /></label>
      {/if}
      <button type="submit" disabled={busy}>Add</button>
    </form>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch-content {
    @apply flex flex-col gap-2;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
