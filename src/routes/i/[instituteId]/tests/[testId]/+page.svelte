<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const testId = $derived(page.params.testId as Id<"tests">);
  const isStaff = $derived(hasRole(inst.data, "owner", "admin", "educator"));
  const isStudent = $derived(hasRole(inst.data, "student"));
  const now = Date.now();

  const builder = useQuery(api.tests.queries.builder, () => (inst.data && isStaff ? { instituteId: inst.id, testId } : "skip"));
  const approved = useQuery(api.questions.queries.list, () => (inst.data && isStaff ? { instituteId: inst.id, status: "approved" as const } : "skip"));
  const results = useQuery(api.attempts.queries.results, () => (inst.data && isStaff ? { instituteId: inst.id, testId } : "skip"));
  const myRank = useQuery(api.attempts.queries.myRank, () => (inst.data && isStudent ? { instituteId: inst.id, testId, now } : "skip"));
  const mine = useQuery(api.attempts.queries.mine, () => (inst.data && isStudent ? { instituteId: inst.id, testId, now } : "skip"));

  let questionId = $state<Id<"questions"> | "">("");
  let section = $state("Section 1");
  let message = $state("");
  let given = $state<Record<string, string>>({});

  const run = async (fn: () => Promise<unknown>) => {
    message = "";
    try {
      await fn();
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const add = (e: SubmitEvent) => {
    e.preventDefault();
    const chosen = questionId;
    if (chosen) void run(() => client.mutation(api.tests.mutations.addQuestion, { instituteId: inst.id, testId, questionId: chosen, section }));
  };
</script>

<svelte:head><title>{builder.data?.test.title ?? mine.data?.title ?? "Test"} | GurukulOS</title></svelte:head>

<section class="test">
  {#if message}<p role="alert">{message}</p>{/if}

  {#if isStaff && builder.data}
    {@const t = builder.data.test}
    <h1>{t.title}</h1>
    <p>{t.status} · {t.durationMin} min · {dateTime(t.opensAt, inst.data!.timezone)} to {dateTime(t.closesAt, inst.data!.timezone)} · {t.preset}</p>

    <h2>Questions ({builder.data.questions.length})</h2>
    <ol>
      {#each builder.data.questions as q (q._id)}
        <li>
          [{q.section}] {q.stemMd.slice(0, 100)} · +{q.marks.correct} / {q.marks.wrong}{q.marks.partial ? " · partial marking" : ""}
          {#if t.status === "draft"}
            <button onclick={() => run(() => client.mutation(api.tests.mutations.removeQuestion, { instituteId: inst.id, testId, testQuestionId: q._id }))}>Remove</button>
          {/if}
        </li>
      {/each}
    </ol>

    {#if t.status === "draft"}
      <form onsubmit={add}>
        <label>
          Add an approved question
          <select bind:value={questionId} required>
            <option value="" disabled>Choose</option>
            {#each approved.data ?? [] as q (q._id)}<option value={q._id}>{q.stemMd.slice(0, 80)}</option>{/each}
          </select>
        </label>
        <label>Section <input bind:value={section} required maxlength="50" /></label>
        <button type="submit">Add</button>
      </form>
      <button onclick={() => run(() => client.mutation(api.tests.mutations.publish, { instituteId: inst.id, testId }))}>Publish</button>
    {:else if t.status === "published"}
      <button onclick={() => run(() => client.mutation(api.tests.mutations.close, { instituteId: inst.id, testId }))}>Close now</button>
    {/if}

    <h2>Results</h2>
    <table>
      <thead><tr><th>Rank</th><th>Student</th><th>Score</th><th>Percentile</th></tr></thead>
      <tbody>
        {#each results.data?.rows ?? [] as r (r.attemptId)}
          <tr><td>{r.rank}</td><td>{r.studentName}</td><td>{r.score}</td><td>{r.percentile}</td></tr>
        {:else}
          <tr><td colspan="4">No submissions yet.</td></tr>
        {/each}
      </tbody>
    </table>

    {#if results.data?.pending.length}
      <h2>Short answers to mark</h2>
      {#each results.data.pending as p (p.attemptAnswerId)}
        <article>
          <p><strong>{p.stemMd.slice(0, 120)}</strong></p>
          <p>Looking for: {p.rubric}</p>
          <p>{p.studentName}: {p.text}</p>
          <label>Marks (up to {p.max}) <input type="number" step="any" bind:value={given[p.attemptAnswerId]} /></label>
          <button onclick={() => run(() => client.mutation(api.attempts.mutations.gradeShortAnswer, { instituteId: inst.id, attemptAnswerId: p.attemptAnswerId, marks: Number(given[p.attemptAnswerId]) }))}>Save marks</button>
        </article>
      {/each}
    {/if}
  {/if}

  {#if isStudent && !isStaff}
    <h1>{mine.data?.title ?? "Test"}</h1>
    {#if mine.data?.submitted}
      <p>Submitted. Score: {mine.data.score}</p>
      {#if myRank.data}<p>Rank {myRank.data.rank} of {myRank.data.of} · percentile {myRank.data.percentile}</p>{:else}<p>Rank and solutions appear after the test closes.</p>{/if}
      {#if mine.data.questions[0]?.result}
        <ol>
          {#each mine.data.questions as q (q.testQuestionId)}
            <li>{q.stemMd.slice(0, 100)}: {q.result?.marks ?? "waiting for marking"} marks{q.result?.solutionMd ? ` · ${q.result.solutionMd}` : ""}</li>
          {/each}
        </ol>
      {/if}
    {:else}
      <a href={resolve("/i/[instituteId]/tests/[testId]/take", { instituteId: inst.id, testId })}>{mine.data ? "Resume the test" : "Start the test"}</a>
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.test {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
