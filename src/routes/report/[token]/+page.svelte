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

<section class="report">
  {#if report.isLoading}
    <p>Loading…</p>
  {:else if !report.data}
    <p>This report link has expired or isn't valid. Ask the institute for a new one.</p>
  {:else}
    {@const r = report.data}
    <h1>{r.studentName}: progress report</h1>
    <p>{r.instituteName}</p>
    <ul>
      <li>Attendance: {r.attendance.percent === null ? "no classes yet" : `${r.attendance.percent}% of ${r.attendance.classes} classes`}</li>
      <li>Homework: {r.homework.done} of {r.homework.set} questions answered</li>
    </ul>
    <h2>Recent tests</h2>
    <ul>
      {#each r.tests as t (t.title)}
        <li>{t.title}: {t.score} (batch median {t.batchMedian ?? "–"})</li>
      {:else}
        <li>No tests yet.</li>
      {/each}
    </ul>
    {#if r.note}<h2>From the teacher</h2><p>{r.note}</p>{/if}
    <p><small>This link stops working on {new Date(r.expiresAt).toLocaleDateString("en-IN")}.</small></p>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.report {
    @apply mx-auto flex max-w-xl flex-col gap-3 p-4;
  }
</style>
