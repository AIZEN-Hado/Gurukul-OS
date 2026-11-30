# AI system

## Principles

1. **Draft, don't publish.** Every model output becomes an `ai_drafts` row with status `pending_review`. Only an educator action turns it into a question, reply, grade or report.
2. **Server only.** The browser never calls a model. Keys, scrubbing, budgets, safety and logging live in `packages/ai` plus `apps/api/src/jobs/ai.*`.
3. **Provider-agnostic.** Tasks are written against an interface. The default provider is Anthropic; OpenAI is the fallback. **Never Gemini** (ADR-0004).
4. **Minimum data out.** Prompts carry content (questions, answers, topics), not identities.
5. **Learn safely.** Corrections improve drafts immediately through few-shot retrieval (F-38). They train models only offline, with consent, after evaluation and owner approval (ADR-0006).

## Why Anthropic, and what it requires

- Google's Gemini API terms forbid use in services directed at or likely to be accessed by people under 18. JEE students are mostly 16 or 17, so Gemini is excluded.
- Anthropic's usage policy allows organizations to build products for minors if they add safeguards. GurukulOS implements these as hard requirements:
  - **AI disclosure:** any AI-assisted content shown to students or parents carries a visible label ("Drafted with AI assistance, reviewed by ‹educator›"), and the help page explains how AI is used.
  - **Child-safety system prompt:** a fixed safety preamble on every call (`packages/ai/prompts/_safety/v1.md`). If Anthropic provides an official child-safety system prompt, include it verbatim and record that in an ADR.
  - **Content moderation:**
    - Student-submitted text and images pass a moderation step before any model call (a keyword and pattern filter plus the model's own refusal handling).
    - Flagged items go to the educator with a warning and get no AI draft.
    - Model output is also checked before it enters the review queue.
  - **Monitoring and reporting:** flags, refusals and rejections tagged `unsafe` are counted on the owner dashboard. A "report a problem" link exists on every AI-labelled item.
  - **Age-appropriate design:** students don't converse with the model directly in v1. Everything is educator-mediated.
  - **Regulatory compliance statement:** a public page states the privacy and child-safety commitments (T-506).
- OpenAI also requires extra safeguards for under-18 users, and zero data retention for children under 13. If the OpenAI adapter is ever used for student content, enable the required settings first and record an ADR.

## Components (`packages/ai`)

```
providers/
  types.ts        interface LlmProvider { complete(req): Promise<LlmResult> }  // text + optional images, JSON schema output
  anthropic.ts    @anthropic-ai/sdk; prompt caching for system + few-shot block
  openai.ts       fallback
  fake.ts         deterministic responses from fixtures (tests, CI, local without keys)
tasks/
  questionGenerate.ts  solverCheck.ts  solutionDraft.ts  doubtReply.ts
  gradeSuggest.ts      testFeedback.ts  parentReport.ts
prompts/<task>/v1.md   template with {{placeholders}}; front-matter: model tier, max_tokens, temperature, output schema name
prompts/_safety/v1.md  safety preamble prepended to every system prompt
scrub.ts          PII scrubber (+ reversible placeholder map kept server-side only)
moderate.ts       input/output moderation
budget.ts         spend checks
cost.ts           token → USD using a price table in config (update when prices change)
fewshot.ts        builds the examples block from approved/edited drafts (input passed in by API)
evals/            golden sets per task + recorded provider fixtures
```

Each task module exports:

```ts
{
  name: "questionGenerate",
  promptVersion: "v1",
  tier: "strong" | "fast",
  input: z.object({...}),     // validated before the call
  output: z.object({...}),    // model must return JSON matching this; validated after
  buildPrompt(input, fewShot): { system, messages },
  postCheck?(output, input): { flags: string[] }  // e.g. LaTeX parse, answer-format checks
}
```

## The draft pipeline

```mermaid
sequenceDiagram
  participant E as Educator (web)
  participant API
  participant Q as pg-boss
  participant W as Worker
  participant AI as packages/ai
  participant M as Model provider
  E->>API: POST ai/questions:generate (Idempotency-Key)
  API->>API: authz, validate, budget pre-check
  API->>Q: enqueue ai.questionGenerate {draftIds}
  API-->>E: 202 {draftIds} (status queued)
  W->>Q: fetch job
  W->>AI: run(task, input, fewShot)
  AI->>AI: scrub → moderate input → build prompt (+ safety preamble)
  AI->>M: complete (JSON schema)
  M-->>AI: output + usage
  AI->>AI: validate schema → moderate output → postCheck flags → cost
  W->>AI: solverCheck (independent call, no answer given)
  W->>W: compare answers → flag solver_disagrees
  W->>API: persist ai_drafts (pending_review, flags, tokens, cost)
  E->>API: GET ai-drafts?status=pending_review
  E->>API: approve (with edits) / reject (reason tags)
  API->>API: publish target + corrections row (transaction)
```

Failure handling:
- Provider errors are retried with backoff (3 attempts) by pg-boss, then the draft is marked `failed` with the error class (no prompt text in logs).
- A schema-invalid output gets one repair attempt (re-ask with the validation error), then `failed`.
- A timeout of 60 seconds per call.

## Tasks

| Task | Tier | Input (after scrub) | Output | Post-checks |
| --- | --- | --- | --- | --- |
| `questionGenerate` | strong (fast for difficulty ≤ 2) | exam, subject, topic path, type, difficulty, count ≤ 10, optional source text ≤ 20K tokens, few-shot | `[{ type, stem_md, options?, answer, solution_md, difficulty, topic_ids }]` | KaTeX parse; options count; answer within options; numeric answer parses |
| `solverCheck` | strong | stem, options, type (**no answer, no solution**) | `{ answer, confidence, brief_working }` | compare with draft answer (exact for MCQ, tolerance for numeric) → flag `solver_disagrees` / `solver_unsure` |
| `solutionDraft` | strong | question with answer | `{ solution_md, final_answer }` | `final_answer` must equal stored answer, else flag |
| `doubtReply` | fast (strong if the doubt has an image or is long) | doubt text, image (EXIF stripped), batch exam and topic, linked question if any | `{ reply_md, topic_ids, needs_educator_attention: bool }` | moderation; length cap |
| `gradeSuggest` | fast | question stem, rubric, student answer text | `{ award: "full" \| "partial" \| "none", fraction?, reason }`. Only `full` or `partial` are surfaced, so the grader can only **add** credit. | threshold; never below auto-grade |
| `testFeedback` | fast | per-topic accuracy, time stats, past trend (numbers only, no names) | `{ strengths[], revise_topics[], practice_suggestions[] }` | suggestions must reference real topic ids |
| `parentReport` | fast | attendance %, test scores, trend, educator note | `{ summary_md }` (placeholder `{{student_first_name}}` filled in after approval) | no other students' data |

Pedagogy rules in prompts (from the evidence on AI harming unaided learning):
- Doubt replies explain the method and the key idea, and end by asking the student to try the final step or a similar problem. They don't just hand over a final number unless the educator chooses to.
- Feedback is specific to topics and actions, not generic praise.

## PII scrubbing

- Before any call, `scrub()` replaces:
  - known names (from the roster passed in)
  - emails
  - phone numbers (Indian and international formats)
  - URLs with query strings
  - roll numbers matching institute patterns
  
  with placeholders like `{{STUDENT_1}}`.
- The placeholder map stays in server memory or the job payload, and is never sent out.
- `unscrub()` fills placeholders back into the draft for the educator's view if needed.
- Images: strip EXIF metadata. Faces are not removed, so the UI asks students to photograph only the problem.
- Unit tests: a table of strings with PII → expected scrubbed output. Every new task adds cases.

## Budgets and cost control

- `AI_GLOBAL_MONTHLY_BUDGET_USD`: across all institutes. Also set the matching hard limit in the Anthropic console (defence in depth).
- `institutes.ai_monthly_budget_usd`: default from `AI_DEFAULT_INSTITUTE_MONTHLY_BUDGET_USD`.
- Pre-check before enqueue, using an estimated cost from prompt size and `max_tokens`. Final cost is recorded from the provider's usage numbers.
- At 80% and 100%, email the owner (once per threshold per month). At 100%, AI buttons are disabled.
- Cost levers:
  - Haiku by default
  - prompt caching on system + few-shot blocks
  - Batch API for non-urgent bulk jobs (weekly reports, feedback)
  - cap source text
  - keep prompts under 100K tokens

## Few-shot memory (F-38): learning from corrections now

- When building a prompt, select up to 3 drafts from the **same institute**, same task kind and nearest topic (same topic, then parent topic) with decision `approved` or `edited`, newest first. Prefer `edited` (they encode the educator's preferences).
- Use the `final_output`, already de-identified.
- Wrap the examples in a cacheable block.
- Institute setting `few_shot_enabled` (default true).

This gives the "it learns from us" behaviour on day one, with no training and no cross-institute leakage.

## Corrections and the training loop (Phase 4)

1. **Capture.** On every review decision, write `corrections`:
   - decision
   - reason tags
   - structured diff (JSON patch for objects; word diff for text)
   - normalised edit distance
2. **Eligibility.** `training_eligible = true` only if all of these hold:
   1. the institute's agreement allows training use (`institutes.settings.training_opt_in`)
   2. for content derived from a student (doubts, answers), that student has an active `ai_improvement` consent, granted by a parent for minors
   3. de-identification passed
   4. not tagged `unsafe`
   
   Educator-authored content (questions, solutions) needs only condition 1 plus de-identification.
   
   Withdrawal flips eligibility to false for that subject's rows, and future snapshots exclude them.
3. **Snapshot.** A weekly job writes eligible rows (de-identified JSONL) plus a manifest (counts, filters, hash) to the private R2 bucket. Snapshots older than the newest 4 are deleted, so withdrawals propagate within a month.
4. **Train offline** (`ml/`, Python, Runpod):
   - small, task-specific models only, such as a short-answer equivalence cross-encoder, a question-quality or answer-correctness classifier, or a topic tagger
   - frozen held-out sets that never enter training
   - report metrics against the current model
5. **Register.** Upload the artifact (ONNX) to R2 and insert a `models` row with status `candidate`.
6. **Shadow.** Optionally run the candidate alongside the current path for a week. Its outputs are logged and never shown.
7. **Promote.** Only the owner flips status to `active` (CLI or admin page), after the candidate beats the current model on the held-out set. Never automatic.
8. **Provider terms.** Before training on any data that contains model outputs, re-read the provider's commercial terms. Train on the educator's **final** text and decisions, and don't build a general-purpose model that competes with the provider.

The previous project (`classlyai`) showed why this matters: a grader trained on two rubric points with synthetic labels generalised poorly (a negated answer scored 0.70). Any learned grader here stays **add-credit-only** with a high threshold until it is validated on real educator labels.

## Evals (T-311)

- `packages/ai/evals/<task>/golden.jsonl`: hand-checked inputs and expected properties. For questions:
  - the answer is correct
  - the type is valid
  - the LaTeX parses
  
  For doubts: the right concept and no final answer leaked.
- **CI** runs evals against `fake` provider fixtures (recorded responses), so prompt-building and post-check logic is tested without network or cost.
- **`pnpm eval <task> --live`** runs against the real model (owner or agent with key), printing:
  - pass rate
  - solver agreement
  - cost
  
  Required before merging a prompt version bump. Results are pasted into the PR.
- **Prompt versions are immutable.** A change creates `v2.md`. Drafts record which version produced them, so approval rates can be compared per version.

## Future: student practice tutor (not in v1)

A direct student-facing hint tutor may come later, only behind an institute flag, after:
- an ADR
- Anthropic's minors safeguards are re-checked
- a hint-only design (no final answers by default; Bastani-style guardrails)
- conversation logging with educator visibility
- rate limits per student
- a DPDP review
