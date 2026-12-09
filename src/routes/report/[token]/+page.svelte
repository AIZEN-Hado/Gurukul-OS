<script lang="ts">
  import { page } from "$app/state";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";

  // Public: a parent opens this from a link without signing in (F-37)
  const now = Date.now();
  const report = useQuery(api.reports.queries.byToken, () => ({ token: page.params.token ?? "", now }));
</script>

<svelte:head>
  <title>Progress report | GurukulOS</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<section class="report" data-designed>
  {#if report.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if !report.data}
    <p class="gone">This report link has expired or isn't valid. Ask the institute for a new one.</p>
  {:else}
    {@const r = report.data}
    <header>
      <p class="from">{r.instituteName}</p>
      <h1>{r.studentName}</h1>
      <p class="kind">Progress report</p>
    </header>

    <div class="figures">
      <div class="figure">
        <b>{r.attendance.percent === null ? "None yet" : `${r.attendance.percent}%`}</b>
        <span>Attendance{r.attendance.percent === null ? "" : `, of ${r.attendance.classes} classes`}</span>
      </div>
      <div class="figure">
        <b>{r.homework.done} of {r.homework.set}</b>
        <span>Homework questions answered</span>
      </div>
    </div>

    <h2>Recent tests</h2>
    <ul class="tests">
      {#each r.tests as t (t.title)}
        <li>
          <span>{t.title}</span>
          <b>{t.score}</b>
          <small>Batch median {t.batchMedian ?? "not available"}</small>
        </li>
      {:else}
        <li class="none">No tests yet.</li>
      {/each}
    </ul>

    {#if r.note}
      <h2>From the teacher</h2>
      <blockquote>{r.note}</blockquote>
    {/if}
    <p class="expiry">This link stops working on {new Date(r.expiresAt).toLocaleDateString("en-IN")}.</p>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.report {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    p.gone {
      @apply rounded-xl border border-dashed border-border px-4 py-8 text-center text-text-muted;
    }
    header {
      @apply flex flex-col gap-0.5;

      p.from {
        @apply text-sm font-semibold text-primary;
      }
      h1 {
        @apply text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem];
      }
      p.kind {
        @apply text-text-muted;
      }
    }

    /* The two numbers a parent looks for first */
    div.figures {
      @apply grid grid-cols-2 overflow-hidden rounded-xl border border-border-muted bg-foreground;

      div.figure {
        @apply flex flex-col gap-1 p-4 sm:p-5;

        & + div.figure {
          @apply border-l border-border-muted;
        }
        b {
          @apply text-3xl leading-none font-semibold tracking-tight text-primary tabular-nums sm:text-4xl;
          font-family: var(--font-display);
        }
        span {
          @apply text-sm text-text-muted;
        }
      }
    }

    h2 {
      @apply text-xl font-semibold;
    }
    ul.tests {
      @apply flex flex-col overflow-hidden rounded-xl border border-border-muted bg-foreground;

      li {
        @apply grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-4 py-3;

        & + li {
          @apply border-t border-border-muted;
        }
        b {
          @apply text-lg font-semibold tabular-nums;
        }
        small {
          @apply col-span-2 text-sm text-text-muted;
        }
        &.none {
          @apply block text-text-muted;
        }
      }
    }
    blockquote {
      @apply rounded-xl bg-primary-tint px-4 py-3.5 leading-relaxed whitespace-pre-line;
    }
    p.expiry {
      @apply text-sm text-text-muted;
    }
  }
</style>
