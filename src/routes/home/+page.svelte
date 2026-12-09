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

  const roleList = (roles: string[]) => {
    const text = roles.join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };
</script>

<svelte:head><title>Home | GurukulOS</title></svelte:head>

<section class="home" data-designed>
  {#if me.isLoading}
    <h1 class="bone">Hello, there</h1>
    <div class="bone placeholder-list">Loading your institutes</div>
  {:else if me.error}
    <p class="problem" role="alert">{errorMessage(me.error)}</p>
  {:else if me.data}
    <h1>Hello, {me.data.name}</h1>

    {#if !me.data.profile}
      <p class="lead">Complete your profile before you join or create an institute.</p>
      <a class="main-action" href={resolve("/profile")}>Complete your profile</a>
    {:else}
      <div class="part">
        <h2>Your institutes</h2>
        {#if me.data.institutes.length === 0}
          <p class="empty">
            You aren't in an institute yet. Join a batch with the code your teacher gave you, or create your own
            institute.
          </p>
        {:else}
          <ul class="institutes">
            {#each me.data.institutes as institute (institute._id)}
              <li>
                <a href={resolve("/i/[instituteId]", { instituteId: institute._id })}>
                  <span class="initial" aria-hidden="true">{institute.name.charAt(0)}</span>
                  <span class="text">
                    <b>{institute.name}</b>
                    <span>{roleList(institute.roles)}</span>
                  </span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </div>

      <div class="part">
        <h2>Join a batch</h2>
        <form class="join" onsubmit={join}>
          <label>
            <span>Batch code from your teacher</span>
            <input bind:value={code} required autocomplete="off" autocapitalize="characters" spellcheck="false" />
          </label>
          <button type="submit">Join</button>
        </form>
      </div>

      <nav class="more" aria-label="More">
        <a href={resolve("/institutes/new")}>Create an institute</a>
        <a href={resolve("/profile")}>Edit profile</a>
        <a href={resolve("/consents")}>My consents</a>
        <a href={resolve("/privacy-requests")}>My data</a>
      </nav>
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.home {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    h1 {
      @apply text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem];
    }
    h2 {
      @apply text-lg font-semibold;
    }
    p.lead,
    p.empty {
      @apply max-w-[52ch] leading-relaxed text-text-muted;
    }
    p.problem {
      @apply rounded-lg border border-danger/40 bg-danger-tint px-3.5 py-2.5;
    }
    div.placeholder-list {
      @apply h-40 rounded-xl;
    }
    a.main-action {
      @apply inline-flex min-h-12 items-center self-start rounded-lg bg-primary px-5 font-semibold text-foreground;
    }

    div.part {
      @apply flex flex-col gap-3;
    }

    ul.institutes {
      @apply flex flex-col overflow-hidden rounded-xl border border-border-muted bg-foreground;

      li + li {
        @apply border-t border-border-muted;
      }
      a {
        @apply flex min-h-18 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-midground;
      }
      /* The institute's first letter, chalked on a small slate */
      span.initial {
        @apply grid size-11 shrink-0 place-items-center rounded-lg bg-board text-xl font-semibold text-chalk;
        font-family: var(--font-display);
      }
      span.text {
        @apply flex min-w-0 flex-col;

        b {
          @apply truncate text-[1.0625rem] font-semibold;
        }
        span {
          @apply text-sm text-text-muted;
        }
      }
    }

    form.join {
      @apply flex flex-col gap-3 rounded-xl border border-border-muted bg-foreground p-4 sm:flex-row sm:items-end;

      label {
        @apply flex flex-1 flex-col gap-1.5 text-sm font-semibold;
      }
      input {
        @apply min-h-12 rounded-lg border border-border px-3 font-mono text-lg tracking-[0.12em] uppercase;
      }
      button {
        @apply min-h-12 rounded-lg bg-primary px-6 font-semibold text-foreground transition-[filter] hover:brightness-110;
      }
    }

    nav.more {
      @apply flex flex-wrap gap-x-5 gap-y-2 border-t border-border-muted pt-5;

      a {
        @apply inline-flex min-h-10 items-center text-[0.9375rem] font-semibold text-primary underline-offset-4 hover:underline;
      }
    }
  }
</style>
