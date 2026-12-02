<script lang="ts">
  import { page } from "$app/state";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";
  import { resolve } from "$app/paths";

  const inst = useInstitute();
  const client = useConvexClient();
  const isParent = $derived(hasRole(inst.data, "parent"));
  const isStaff = $derived(hasRole(inst.data, "owner", "admin", "educator", "assistant"));
  const children = useQuery(api.guardians.queries.myChildren, () => (inst.data && isParent ? { instituteId: inst.id } : "skip"));

  let chosen = $state<string | undefined>(undefined);
  const studentUserId = $derived(page.url.searchParams.get("student") ?? chosen);
  const ready = $derived(!!inst.data && (!!studentUserId || hasRole(inst.data, "student")));
  const report = useQuery(api.reports.queries.forStudent, () => (ready ? { instituteId: inst.id, studentUserId } : "skip"));
  const signals = useQuery(api.signals.queries.forStudent, () => (ready ? { instituteId: inst.id, studentUserId } : "skip"));

  let note = $state("");
  let link = $state("");
  let message = $state("");

  const makeLink = async () => {
    message = "";
    if (!studentUserId) return;
    try {
      const token = await client.mutation(api.reports.mutations.createLink, { instituteId: inst.id, studentUserId, note });
      link = `${location.origin}${resolve("/report/[token]", { token })}`;
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Progress | GurukulOS</title></svelte:head>

<section class="progress">
  <h1>Progress{report.data ? `: ${report.data.studentName}` : ""}</h1>

  {#if isParent && !page.url.searchParams.get("student")}
    <label>
      Child
      <select bind:value={chosen}>
        <option value={undefined}>Choose</option>
        {#each children.data ?? [] as c (c.userId)}<option value={c.userId}>{c.name}</option>{/each}
      </select>
    </label>
  {/if}
  {#if report.error}<p role="alert">{errorMessage(report.error)}</p>{/if}

  {#if report.data}
    {@const r = report.data}
    <h2>This term</h2>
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
  {/if}

  {#if signals.data}
    <h2>Topics</h2>
    <p><small>Accuracy on tagged questions, newer answers counting more. Under 50% is a topic to revise.</small></p>
    <table>
      <thead><tr><th>Topic</th><th>Subject</th><th>Accuracy</th><th>Answers</th></tr></thead>
      <tbody>
        {#each signals.data.topics as t (t.topicId)}
          <tr><td>{t.name}{t.weak ? " (revise)" : ""}</td><td>{t.subject}</td><td>{t.percent}%</td><td>{t.correct} of {t.attempted}</td></tr>
        {:else}
          <tr><td colspan="4">No tagged questions answered yet.</td></tr>
        {/each}
      </tbody>
    </table>
    {#if signals.data.revision.length}
      <p>Revise next: {signals.data.revision.join(", ")}</p>
    {/if}
  {/if}

  {#if isStaff && studentUserId}
    <h2>Send a report to the parent</h2>
    <label>Note from you (optional) <textarea bind:value={note} maxlength="2000"></textarea></label>
    <button onclick={makeLink}>Make a 14-day report link</button>
    {#if link}
      <input readonly value={link} />
      <a href={`https://wa.me/?text=${encodeURIComponent(link)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
    {/if}
    {#if message}<p role="alert">{message}</p>{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.progress {
    @apply flex flex-col gap-3;
  }
</style>
