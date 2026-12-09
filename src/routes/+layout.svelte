<script lang="ts">
  import { resolve } from "$app/paths";
  import "../app.css";
  import favicon from "#lib/assets/favicon.svg";
  import { PUBLIC_APP_ENV } from "$app/env/public";
  import { createSvelteAuthClient } from "@mmailaender/convex-better-auth-svelte/svelte";
  import { authClient } from "#lib/auth/api/auth-client.js";
  import { api } from "#convex/_generated/api.js";
  import { AUTH_CONSTANTS } from "#convex/auth.constants.js";

  import { Toaster } from "#lib/primitives/ui/sonner/index.js";
  import OrganizationSwitcher from "#lib/organizations/ui/OrganizationSwitcher.svelte";
  import UserButton from "#lib/users/ui/UserButton.svelte";
  import AuthProvider from "#lib/auth/ui/AuthProvider.svelte";
  import OrganizationProfileHost from "#lib/organizations/ui/OrganizationProfileHost.svelte";
  import ImpersonationBanner from "#lib/admin/ui/ImpersonationBanner.svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import Brand from "#lib/gurukul/Brand.svelte";

  let { children, data } = $props();

  createSvelteAuthClient({ authClient, getServerState: () => data.authState });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<Toaster position="top-center" />
<AuthProvider {api} {authClient} authConstants={AUTH_CONSTANTS}>
  <div class="shell">
    {#if AUTH_CONSTANTS.admin}
      <div class="print:hidden"><ImpersonationBanner /></div>
    {/if}
    <header class="appbar">
      <a href={resolve("/")} class="brand">
        <Brand size={30} />
        <span class="wordmark">{AUTH_CONSTANTS.brandName ?? "Home"}</span>
      </a>
      {#if PUBLIC_APP_ENV === "staging"}
        <span title="This is the staging site, not production">
          <Pill tone="warn">Staging</Pill>
        </span>
      {/if}
      {#if AUTH_CONSTANTS.organizations}
        <OrganizationSwitcher initialData={data.initialData} />
      {/if}
      <UserButton initialData={data.initialData}>
        {#snippet signInTrigger({ open })}
          <button type="button" class="board-signin" onclick={open}>Sign in</button>
        {/snippet}
      </UserButton>
    </header>
    <main>
      {@render children()}
    </main>
  </div>

  {#if AUTH_CONSTANTS.organizations}
    <OrganizationProfileHost initialData={data.initialData} />
  {/if}
</AuthProvider>

<style lang="postcss">
  @reference 'src/app.css';

  .shell {
    @apply flex min-h-dvh flex-col bg-midground text-text;

    main {
      @apply flex min-w-0 flex-1 flex-col;
    }
  }
  /* The top of the blackboard; the landing hero and the institute rail continue it */
  header.appbar {
    @apply flex min-h-14 min-w-0 items-center justify-between gap-3 bg-board px-3 text-chalk sm:gap-5 sm:px-5;

    a.brand {
      @apply mr-auto flex min-w-0 items-center gap-2.5 rounded-md;

      span.wordmark {
        @apply truncate text-xl font-semibold tracking-tight text-chalk;
        font-family: var(--font-display);
      }
    }

    button.board-signin {
      @apply inline-flex min-h-10 items-center rounded-lg border border-chalk-muted/40 px-4 text-sm font-semibold text-chalk transition-colors hover:bg-board-raised;
    }

    :global(:focus-visible) {
      outline-color: var(--color-secondary);
    }
  }
</style>
