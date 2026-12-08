<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type Resp = { optionIds?: string[]; value?: number; text?: string };

  const inst = useInstitute();
  const client = useConvexClient();
  const testId = $derived(page.params.testId as Id<"tests">);
  const attempt = useQuery(api.attempts.queries.mine, () => (inst.data ? { instituteId: inst.id, testId, now: 0 } : "skip"));

  let error = $state("");
  let started = $state(false);
  let now = $state(Date.now());
  let current = $state(0);
  let marked = $state<Record<string, boolean>>({});
  let saveState = $state<"saved" | "saving" | "failed">("saved");
  let drafts = $state<Record<string, Resp>>({});

  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(id);
  });

  // The first visit starts the attempt; later visits resume it
  $effect(() => {
    if (!inst.data || started || attempt.isLoading || attempt.data) return;
    started = true;
    client.mutation(api.attempts.mutations.start, { instituteId: inst.id, testId }).catch((err) => (error = errorMessage(err)));
  });

  const a = $derived(attempt.data);
  const left = $derived(a ? Math.max(0, Math.floor((a.deadlineAt - now) / 1000)) : 0);
  const clock = $derived(`${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`);
  const q = $derived(a?.questions[current]);
  const respOf = (id: string, saved: Resp) => drafts[id] ?? saved;

  const save = async (testQuestionId: Id<"testQuestions">, response: Resp) => {
    if (!a) return;
    drafts[testQuestionId] = response;
    saveState = "saving";
    try {
      await client.mutation(api.attempts.mutations.saveAnswer, { instituteId: inst.id, attemptId: a.attemptId, testQuestionId, response });
      saveState = "saved";
    } catch (err) {
      saveState = "failed";
      error = errorMessage(err);
    }
  };
  const toggle = (qq: NonNullable<typeof q>, id: string) => {
    const cur = respOf(qq.testQuestionId, qq.response).optionIds ?? [];
    const next = qq.type === "mcq_single" ? [id] : cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    void save(qq.testQuestionId, { optionIds: next });
  };
  const submit = async () => {
    if (!a) return;
    try {
      await client.mutation(api.attempts.mutations.submit, { instituteId: inst.id, attemptId: a.attemptId });
      await goto(resolve("/i/[instituteId]/tests/[testId]", { instituteId: inst.id, testId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const answered = (id: string, saved: Resp) => {
    const r = respOf(id, saved);
    return !!(r.optionIds?.length || r.value !== undefined || r.text?.trim());
  };

  $effect(() => {
    if (a && !a.submitted && left === 0) void submit();
  });
</script>

<svelte:head><title>Test | GurukulOS</title></svelte:head>

<section class="take">
  {#if error}<p role="alert">{error}</p>{/if}
  {#if !a}
    <p>Loading…</p>
  {:else if a.submitted}
    <p>This test is submitted. <a href={resolve("/i/[instituteId]/tests/[testId]", { instituteId: inst.id, testId })}>See your result</a></p>
  {:else if q}
    <header>
      <strong>{a.title}</strong> · time left {clock} · {saveState === "saved" ? "all answers saved" : saveState === "saving" ? "saving…" : "not saved: check your connection"}
    </header>
    <nav aria-label="Questions">
      {#each a.questions as qq, i (qq.testQuestionId)}
        <button onclick={() => (current = i)} aria-current={i === current}>
          {i + 1}{answered(qq.testQuestionId, qq.response) ? " ✓" : ""}{marked[qq.testQuestionId] ? " ⚑" : ""}
        </button>
      {/each}
    </nav>

    <article>
      <p><small>{q.section} · +{q.marks.correct} / {q.marks.wrong}</small></p>
      <p><MathText text={q.stemMd} /></p>
      {#if q.type === "mcq_single" || q.type === "mcq_multi"}
        {#each q.options ?? [] as o (o.id)}
          <label>
            <input
              type={q.type === "mcq_single" ? "radio" : "checkbox"}
              name={q.testQuestionId}
              checked={respOf(q.testQuestionId, q.response).optionIds?.includes(o.id) ?? false}
              onchange={() => toggle(q, o.id)}
            />
            <MathText text={o.text} />
          </label>
        {/each}
      {:else if q.type === "short_answer"}
        <textarea value={respOf(q.testQuestionId, q.response).text ?? ""} onchange={(e) => save(q.testQuestionId, { text: e.currentTarget.value })}></textarea>
      {:else}
        <input type="number" step="any" value={respOf(q.testQuestionId, q.response).value ?? ""} onchange={(e) => save(q.testQuestionId, { value: e.currentTarget.value === "" ? undefined : Number(e.currentTarget.value) })} />
      {/if}
      <label><input type="checkbox" bind:checked={marked[q.testQuestionId]} /> Mark for review</label>
      <button onclick={() => save(q.testQuestionId, {})}>Clear answer</button>
    </article>
    <p>
      <button disabled={current === 0} onclick={() => current--}>Previous</button>
      <button disabled={current === a.questions.length - 1} onclick={() => current++}>Next</button>
      <button onclick={submit}>Submit test</button>
    </p>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.take {
    @apply flex flex-col gap-3;

    nav {
      @apply flex flex-wrap gap-1;
    }
    article {
      @apply flex flex-col gap-2;
    }
  }
</style>
