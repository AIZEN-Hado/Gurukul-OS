<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";

  type RequestType = "access" | "correction" | "erasure" | "grievance" | "nomination";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));
  const requests = useQuery(api.privacy.queries.mine, () => (auth.isAuthenticated ? {} : "skip"));

  let instituteId = $state<Id<"institutes"> | "">("");
  let type = $state<RequestType>("correction");
  let details = $state("");
  let message = $state("");

  const send = async (e: SubmitEvent) => {
    e.preventDefault();
    message = "";
    try {
      await client.mutation(api.privacy.mutations.createRequest, {
        instituteId: instituteId || undefined,
        type,
        details,
      });
      details = "";
      message = "Sent";
    } catch (err) {
      message = errorMessage(err);
    }
  };

  const download = async () => {
    message = "";
    try {
      const data = await client.query(api.privacy.queries.exportMine, {});
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "gurukulos-my-data.json" });
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>My data | GurukulOS</title></svelte:head>

<section class="my-data">
  <h1>Your data</h1>
  <button onclick={download}>Download everything GurukulOS holds about you (JSON)</button>

  <h2>Ask for a correction, erasure or anything else</h2>
  <form onsubmit={send}>
    <label>
      Send to
      <select bind:value={instituteId}>
        <option value="">GurukulOS</option>
        {#each me.data?.institutes ?? [] as i (i._id)}<option value={i._id}>{i.name}</option>{/each}
      </select>
    </label>
    <label>
      Request
      <select bind:value={type}>
        <option value="correction">Correct my data</option>
        <option value="erasure">Erase my data</option>
        <option value="access">Tell me what you hold</option>
        <option value="grievance">Complaint</option>
        <option value="nomination">Nominate someone to act for me</option>
      </select>
    </label>
    <label>Details <textarea bind:value={details} required maxlength="5000"></textarea></label>
    <button type="submit">Send</button>
  </form>
  {#if message}<p role="status">{message}</p>{/if}

  <h2>Your requests</h2>
  <ul>
    {#each requests.data ?? [] as r (r._id)}
      <li>{r.type}: {r.status}{r.resolutionNote ? ` (${r.resolutionNote})` : ""}</li>
    {:else}
      <li>None.</li>
    {/each}
  </ul>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.my-data {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
