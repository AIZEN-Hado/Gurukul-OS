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

<section class="take" data-designed>
  {#if error}<p class="problem" role="alert">{error}</p>{/if}
  {#if !a}
    <p class="bone">Loading the test</p>
  {:else if a.submitted}
    <p class="done">
      This test is submitted.
      <a href={resolve("/i/[instituteId]/tests/[testId]", { instituteId: inst.id, testId })}>See your result</a>
    </p>
  {:else if q}
    <!-- The exam bar: what's being taken, the time left and whether answers are safe -->
    <header class="exam-bar">
      <strong class="test-name">{a.title}</strong>
      <span class="timer" aria-label="Time left">{clock}</span>
      <span class="saved {saveState}" role="status">
        {saveState === "saved" ? "All answers saved" : saveState === "saving" ? "Saving…" : "Not saved: check your connection"}
      </span>
    </header>

    <nav class="palette" aria-label="Questions">
      {#each a.questions as qq, i (qq.testQuestionId)}
        <button
          type="button"
          class="number"
          class:answered={answered(qq.testQuestionId, qq.response)}
          class:review={marked[qq.testQuestionId]}
          onclick={() => (current = i)}
          aria-current={i === current ? "step" : undefined}
          aria-label="Question {i + 1}{answered(qq.testQuestionId, qq.response) ? ', answered' : ''}{marked[qq.testQuestionId] ? ', marked for review' : ''}"
        >
          {i + 1}
        </button>
      {/each}
    </nav>

    <article class="question">
      <p class="meta">
        Question {current + 1} of {a.questions.length}. {q.section}, +{q.marks.correct} / {q.marks.wrong}
      </p>
      <div class="stem"><MathText text={q.stemMd} /></div>
      {#if q.type === "mcq_single" || q.type === "mcq_multi"}
        <div class="options">
          {#each q.options ?? [] as o (o.id)}
            <label class="option">
              <input
                type={q.type === "mcq_single" ? "radio" : "checkbox"}
                name={q.testQuestionId}
                checked={respOf(q.testQuestionId, q.response).optionIds?.includes(o.id) ?? false}
                onchange={() => toggle(q, o.id)}
              />
              <span><MathText text={o.text} /></span>
            </label>
          {/each}
        </div>
      {:else if q.type === "short_answer"}
        <textarea
          class="answer"
          aria-label="Your answer"
          value={respOf(q.testQuestionId, q.response).text ?? ""}
          onchange={(e) => save(q.testQuestionId, { text: e.currentTarget.value })}
        ></textarea>
      {:else}
        <input
          class="answer"
          type="number"
          step="any"
          inputmode="decimal"
          aria-label="Your answer"
          value={respOf(q.testQuestionId, q.response).value ?? ""}
          onchange={(e) =>
            save(q.testQuestionId, { value: e.currentTarget.value === "" ? undefined : Number(e.currentTarget.value) })}
        />
      {/if}
      <div class="question-tools">
        <label class="review-toggle"><input type="checkbox" bind:checked={marked[q.testQuestionId]} /> Mark for review</label>
        <button type="button" class="clear" onclick={() => save(q.testQuestionId, {})}>Clear answer</button>
      </div>
    </article>

    <div class="steps">
      <button type="button" disabled={current === 0} onclick={() => current--}>Previous</button>
      <button type="button" disabled={current === a.questions.length - 1} onclick={() => current++}>Next</button>
      <button type="button" class="submit" onclick={submit}>Submit test</button>
    </div>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.take {
    @apply flex flex-col gap-4;

    p.problem {
      @apply rounded-lg border border-danger/40 bg-danger-tint px-3.5 py-2.5;
    }
    p.done a {
      @apply font-semibold text-primary underline underline-offset-4;
    }

    /* Sticks to the top while the student scrolls a long question */
    header.exam-bar {
      @apply sticky top-0 z-10 -mx-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 bg-board px-4 py-2.5 text-chalk sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-xl;

      strong.test-name {
        @apply truncate font-semibold;
      }
      span.timer {
        @apply row-span-2 text-3xl leading-none font-semibold tabular-nums;
        font-family: var(--font-display);
      }
      span.saved {
        @apply text-[0.8125rem] text-chalk-muted;

        &.failed {
          @apply font-semibold text-secondary;
        }
      }
    }

    /* The question palette: a numbered grid, like the answer sheet's bubbles */
    nav.palette {
      @apply grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5;

      button.number {
        @apply relative grid min-h-11 place-items-center rounded-lg border border-border-muted bg-foreground text-[0.9375rem] font-semibold tabular-nums;

        &.answered {
          @apply border-primary bg-primary text-foreground;
        }
        &.review::after {
          @apply absolute top-1 right-1 size-2 rounded-full bg-secondary content-[''];
        }
        &[aria-current="step"] {
          @apply outline-2 outline-offset-2 outline-text;
        }
      }
    }

    article.question {
      @apply flex flex-col gap-4 rounded-xl border border-border-muted bg-foreground p-4 sm:p-6;

      p.meta {
        @apply text-sm text-text-muted;
      }
      div.stem {
        @apply text-[1.0625rem] leading-relaxed;
      }
      div.options {
        @apply flex flex-col gap-2;
      }
      label.option {
        @apply flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-border-muted px-3.5 py-3 transition-colors hover:border-border;

        input {
          @apply mt-0.5 size-5 shrink-0 border-border text-primary;
        }
        &:has(input:checked) {
          @apply border-primary bg-primary-tint;
        }
      }
      .answer {
        @apply min-h-12 w-full rounded-lg border border-border px-3 text-lg;
      }
      textarea.answer {
        @apply min-h-32 py-2 text-base;
      }
      div.question-tools {
        @apply flex flex-wrap items-center justify-between gap-3 border-t border-border-muted pt-3;
      }
      label.review-toggle {
        @apply flex min-h-11 items-center gap-2 font-medium;

        input {
          @apply size-5 rounded border-border text-secondary;
        }
      }
      button.clear {
        @apply min-h-11 px-2 text-sm font-semibold text-text-muted underline-offset-4 hover:underline;
      }
    }

    div.steps {
      @apply sticky bottom-0 -mx-4 grid grid-cols-2 gap-2 border-t border-border-muted bg-midground px-4 py-3 sm:-mx-6 sm:flex sm:px-6 lg:mx-0 lg:border-0 lg:px-0;

      button {
        @apply min-h-12 rounded-lg border border-border bg-foreground px-5 font-semibold disabled:opacity-40;
      }
      button.submit {
        @apply col-span-2 border-primary bg-primary text-foreground sm:ml-auto;
      }
    }
  }
</style>
