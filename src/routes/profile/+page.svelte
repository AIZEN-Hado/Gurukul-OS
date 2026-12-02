<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));

  let name = $state("");
  let dateOfBirth = $state("");
  let preferredLocale = $state<"en" | "hi">("en");
  let loaded = $state(false);
  let error = $state("");

  $effect(() => {
    if (loaded || !me.data) return;
    name = me.data.name ?? "";
    dateOfBirth = me.data.profile?.dateOfBirth ?? "";
    preferredLocale = me.data.profile?.preferredLocale ?? "en";
    loaded = true;
  });

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      await client.mutation(api.profiles.mutations.save, { name, dateOfBirth, preferredLocale });
      await goto(resolve("/home"));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Profile | GurukulOS</title></svelte:head>

<section class="profile">
  <h1>Your profile</h1>
  {#if me.isLoading}
    <p>Loading…</p>
  {:else}
    <form onsubmit={save}>
      <label>Full name <input bind:value={name} required minlength="2" maxlength="100" /></label>
      <label>
        Date of birth
        <input type="date" bind:value={dateOfBirth} required disabled={!!me.data?.profile} />
      </label>
      {#if me.data?.profile}
        <small>Your date of birth can only be corrected by your institute.</small>
      {/if}
      <label>
        Language
        <select bind:value={preferredLocale}>
          <option value="en">English</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>
      </label>
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit">Save</button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.profile {
    @apply flex flex-col gap-3 p-4;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
