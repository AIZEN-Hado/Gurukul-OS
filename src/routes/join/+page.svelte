<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import NoticeChoices from "#lib/gurukul/NoticeChoices.svelte";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const code = $derived((page.url.searchParams.get("code") ?? "").trim());
  const preview = useQuery(api.enrolment.queries.preview, () => (auth.isAuthenticated && code ? { code } : "skip"));

  let decisions = $state({ service: false, communications: false, ai_improvement: false });
  let error = $state("");

  const join = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const result = await client.mutation(api.enrolment.mutations.join, { code, decisions });
      await goto(resolve("/i/[instituteId]", { instituteId: result.instituteId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Join a batch | GurukulOS</title></svelte:head>

<section class="join">
  <h1>Join a batch</h1>
  {#if !code}
    <p>Open the link your institute shared, or enter the code on your <a href={resolve("/home")}>home page</a>.</p>
  {:else if preview.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if preview.error}
    <p role="alert">{errorMessage(preview.error)}</p>
  {:else if !preview.data}
    <p>That code doesn't match a batch. Check it with your institute.</p>
  {:else}
    <p class="batch"><b>{preview.data.batchName}</b> <span>{preview.data.instituteName}</span></p>
    <form onsubmit={join}>
      <p>
        If you are under 18, you don't decide these yourself: after joining you'll get a link to send to a
        parent, and the batch opens once they agree.
      </p>
      <NoticeChoices notices={preview.data.notices} bind:decisions />
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit">Join</button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.join {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    form {
      @apply flex max-w-xl flex-col gap-3;
    }
    /* The batch being joined, named large so a student knows they typed the right code */
    p.batch {
      @apply flex flex-col rounded-xl bg-board px-4 py-3.5 text-chalk;

      b {
        @apply text-xl font-semibold;
        font-family: var(--font-display);
      }
      span {
        @apply text-sm text-chalk-muted;
      }
    }
  }
</style>
