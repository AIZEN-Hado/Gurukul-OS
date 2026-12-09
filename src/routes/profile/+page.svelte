<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import Button from "#lib/ui/Button.svelte";
  import Field from "#lib/ui/Field.svelte";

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
    // a new phone sign-up is "named" by its number until they type a name
    name = /^\+?\d+$/.test(me.data.name ?? "") ? "" : (me.data.name ?? "");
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
  <h1>{me.data?.profile ? "Your profile" : "A few details first"}</h1>
  {#if me.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else}
    <form onsubmit={save}>
      <Field label="Full name">
        <input bind:value={name} required minlength="2" maxlength="100" autocomplete="name" />
      </Field>
      <Field
        label="Date of birth"
        hint={me.data?.profile
          ? "Only your institute can correct this."
          : "Under 18s need a parent's consent. Check it: you can't change it here later."}
      >
        <input type="date" bind:value={dateOfBirth} required disabled={!!me.data?.profile} />
      </Field>
      <Field label="Language">
        <select bind:value={preferredLocale}>
          <option value="en">English</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>
      </Field>
      {#if error}<p role="alert">{error}</p>{/if}
      <Button type="submit" variant="primary" block>Save</Button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.profile {
    @apply mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    h1 {
      @apply text-xl font-bold;
    }
    form {
      @apply flex flex-col gap-3;
    }
  }
</style>
