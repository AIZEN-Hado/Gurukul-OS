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
  const token = $derived(page.params.token ?? "");
  const request = useQuery(api.guardians.queries.preview, () => (auth.isAuthenticated ? { token } : "skip"));
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));

  let relationship = $state("Parent");
  let decisions = $state({ service: false, communications: false, ai_improvement: false });
  let error = $state("");

  const confirm = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const instituteId = await client.mutation(api.guardians.mutations.confirm, { token, relationship, decisions });
      await goto(resolve("/i/[instituteId]", { instituteId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Parent consent | GurukulOS</title></svelte:head>

<section class="guardian">
  {#if request.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if !request.data}
    <p>This link is no longer valid. Ask the student for a new one.</p>
  {:else}
    <h1>{request.data.studentName} joined {request.data.instituteName}</h1>
    <p>
      They are under 18, so a parent or guardian decides how their data is used. You need your own adult
      account for this: if you are signed in as the student, sign out first.
    </p>
    {#if me.data && !me.data.profile}
      <p>First <a href={resolve("/profile")}>complete your profile</a>, then come back to this link.</p>
    {:else}
      <form onsubmit={confirm}>
        <label>You are their <input bind:value={relationship} required maxlength="50" /></label>
        <NoticeChoices notices={request.data.notices} bind:decisions />
        {#if error}<p role="alert">{error}</p>{/if}
        <button type="submit">Confirm</button>
      </form>
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.guardian {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    form {
      @apply flex max-w-xl flex-col gap-2;
    }
  }
</style>
