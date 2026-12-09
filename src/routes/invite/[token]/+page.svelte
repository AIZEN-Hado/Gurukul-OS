<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const token = $derived(page.params.token ?? "");
  const invite = useQuery(api.invites.queries.preview, () => (auth.isAuthenticated ? { token } : "skip"));
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));
  let error = $state("");

  const accept = async () => {
    error = "";
    try {
      const instituteId = await client.mutation(api.invites.mutations.accept, { token });
      await goto(resolve("/i/[instituteId]", { instituteId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Invite | GurukulOS</title></svelte:head>

<section class="invite">
  {#if invite.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if !invite.data}
    <p>This invite link is no longer valid. Ask for a new one.</p>
  {:else}
    <h1>Join {invite.data.instituteName} as {invite.data.role}</h1>
    {#if me.data && !me.data.profile}
      <p>First <a href={resolve("/profile")}>complete your profile</a>, then come back to this link.</p>
    {:else}
      <button onclick={accept}>Accept</button>
    {/if}
    {#if error}<p role="alert">{error}</p>{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.invite {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;
  }
</style>
