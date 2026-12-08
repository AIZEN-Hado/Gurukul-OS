<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";

  const auth = useRequireSignIn();
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));

  $effect(() => {
    if (me.data && !me.data.profile) void goto(resolve("/profile"), { replaceState: true });
  });

  let code = $state("");
  const join = (e: SubmitEvent) => {
    e.preventDefault();
    void goto(`${resolve("/join")}?code=${encodeURIComponent(code.trim())}`);
  };
</script>

<svelte:head><title>Home | GurukulOS</title></svelte:head>

<section class="home">
  {#if me.isLoading}
    <p>Loading…</p>
  {:else if me.error}
    <p role="alert">{errorMessage(me.error)}</p>
  {:else if me.data}
    <h1>Hello, {me.data.name}</h1>

    {#if !me.data.profile}
      <p>Complete your profile before you join or create an institute.</p>
      <a href={resolve("/profile")}>Complete your profile</a>
    {:else}
      <h2>Your institutes</h2>
      {#if me.data.institutes.length === 0}
        <p>You aren't in any institute yet.</p>
      {:else}
        <ul>
          {#each me.data.institutes as institute (institute._id)}
            <li>
              <a href={resolve("/i/[instituteId]", { instituteId: institute._id })}>{institute.name}</a>
              ({institute.roles.join(", ")})
            </li>
          {/each}
        </ul>
      {/if}

      <h2>Join a batch</h2>
      <form onsubmit={join}>
        <label>Batch code <input bind:value={code} required autocomplete="off" /></label>
        <button type="submit">Join</button>
      </form>

      <p>
        <a href={resolve("/institutes/new")}>Create an institute</a> ·
        <a href={resolve("/profile")}>Edit profile</a> ·
        <a href={resolve("/consents")}>My consents</a> ·
        <a href={resolve("/privacy-requests")}>My data</a>
      </p>
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.home {
    @apply flex flex-col gap-3 p-4;

    form {
      @apply flex flex-wrap items-end gap-2;
    }
  }
</style>
