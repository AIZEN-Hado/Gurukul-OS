# Intelligence layer: teacher-first, rules-first

> This file was previously "AI system" and centred on LLM drafting. ADR-0010 replaced that design. The filename stays the same so links keep working.

## Positioning

- **GurukulOS helps teachers run classes. It does not answer students' questions.**
- Any student already has free ChatGPT or Gemini, so an "Ask AI" box is generic, easy to misuse, and adds nothing.
- Our value is turning what happens in a class (doubts, homework, tests, attendance) into **clear signals and one-tap actions for the educator**.

## Three layers: use the lowest layer that works

| Layer | What | Cost | Default |
| --- | --- | --- | --- |
| **1. Rules, queries, algorithms** | Grouping, matching, ranking, scoring, scheduling with plain backend logic, indexed Convex queries and search indexes | ~$0 | **On. This is the product.** |
| **2. Our own small models** | Reused classlyai models (short-answer grader, reranker) running on CPU (ONNX) | ~$0 | Off until enabled per institute; suggestions only |
| **3. LLM API** | Optional drafting help **for educators only** (e.g. a first draft of a solution or a parent note) | Pay per use, hard cap | **Off.** Institute opt-in |

Rules:
- A feature starts at Layer 1. Move up only when real usage data shows Layer 1 failing, and record an ADR.
- Nothing from Layer 2 or 3 reaches a student without an educator approving it.
- **No student-facing AI chat, solver or answer generator.**

## Layer 1: how each feature works without ML

### Doubt inbox (F-30, F-31)
- A student posts a doubt **against something specific**: a homework question, test question, session or topic (picked, not typed). They must fill in "what I tried", which makes them think and filters out lazy doubts.
- **Grouping:** by `(targetType, targetId)` through the `by_target` index. Doubts with no specific target group by `topicId`.
- **"Me too":** before posting, the student sees existing open doubts on the same target. Joining one adds a row in `doubt_supporters`, not a new doubt.
- **Duplicate wording:** a Convex search index on doubt text, filtered by institute and topic. Show the top 3 open matches as "looks like this existing doubt" (there is no similarity score to threshold; tune how many to show with data).
- **Priority score** for sorting groups:
  `score = 3 × students_in_group + hours_waiting + 5 × any_student_at_risk + 2 × linked_to_upcoming_test`
  Computed in a query from stored counters (`supporterCount`, timestamps, flags). Weights are institute settings.
- **Educator actions per group:** reply (text, photo or voice note) to all; mark "cover in next class"; ask the student(s) to meet in person; link an existing resource or past answer; mark resolved. The student then marks "Got it" or "Still confused". Still confused sends the doubt back with a one-on-one flag.

### Answer bank reuse (F-35)
- Every educator reply is stored with its target (question, topic).
- When a new doubt has the same `question_id`, suggest past replies first. Otherwise run a search-index query over past replies in the same topic.
- Ranking: exact target match > same topic and text similarity > recency.

### Next-class brief (F-32)
Generated before each session from indexed queries (or precomputed by a scheduled job if a page gets slow):
- the top 3 doubt groups for this batch and subject, plus anything marked "cover in next class"
- topics whose accuracy dropped in the last two tests (compare with the batch's previous average)
- homework questions with the lowest correct rate
- quiet strugglers: students who asked no doubts **and** score below the batch median **and** attend less than 75% (thresholds are settings)

### Homework (F-33, F-34)
- Educators assign questions from the bank as homework with a due date. Each question can have an educator-written **hint ladder** (hint 1 → hint 2 → full solution) that unlocks in order, only after an attempt.
- **Checking:**
  - MCQ, integer and numeric answers are graded by code (with tolerance for numeric).
  - Typed short answers and photo uploads go to the educator's checking queue.
  - Layer 2 (optional) can add a "likely correct" suggestion for typed short answers.
- The educator checks a whole question across the batch in one screen (column view), not student by student.

### Student signals (F-36)
- **Topic mastery:** `correct / attempted` per student per topic over the last N attempts, weighted by recency. Flagged below 50%.
- **Question difficulty:** the percentage of the batch answering correctly. Shown to educators; used to balance tests.
- **At risk:** a rule combining attendance trend, score trend, missed homework and unresolved doubts. Every rule shows its reason ("3 homeworks missed, attendance 62%").
- **Revision list:** a Leitner / spaced-repetition schedule per student per weak topic (1, 3, 7, 14 days). It surfaces in the educator's view and the student's to-do list as **assigned practice from the bank**, not AI answers.

### Parent reports (F-37)
- Template-based, filled from data (attendance, scores, trend, homework completion), plus one optional educator note.
- No LLM.

## Layer 2: reusing classlyai models (optional)

- The source is `AIZEN-Hado/classlyai`, folder `ml/`: a short-answer grader (cross-encoder) and a tutor reranker, MiniLM-class, about 23 MB each.
- Copy the ONNX artifacts (not training data) into Convex file storage and load them with `onnxruntime-node`. Whether that runs inside a Convex Node action (`"use node"`) or needs a small separate CPU service is decided at T-310, with an ADR.
- **Short-answer grader:** compares a typed answer with the educator's model answer.
  - Only a **"likely correct" suggestion** is shown, and only at a score of 0.90 or more. It never removes credit or auto-grades.
  - It was trained on two rubric points with synthetic labels, and a negated answer scored 0.70 in testing. **Treat it as a suggestion only** until it is retrained on real educator labels.
- **Reranker:** can re-order candidate past answers from the answer bank (after the Layer 1 search).
- **The learning loop:** every educator decision (accept or reject a suggestion, grade given) is saved as a label.
  - Retrain offline on Runpod once there are several hundred real labels.
  - Promote a new model only if it beats the current one on a frozen held-out set and the owner approves (ADR-0006).
- **Photos of handwritten work** need OCR first (open-source, CPU). That's a later task; until then photos go to the educator only.

## Layer 3: optional LLM drafting for educators

- Off by default (`AI_PROVIDER=off`). An institute owner may turn it on for educators only, with a monthly hard cap.
- Allowed uses: drafting a solution or hint ladder for a question the educator is writing; tidying the wording of a parent note. The educator edits and publishes.
- Provider rules still apply (ADR-0004):
  - **never the Gemini API** (its terms bar services likely used by under-18s)
  - Anthropic or OpenAI with their minors safeguards
  - scrub personal data first
  - log every call
- If Layer 3 is off, **every feature still works.**

## Explainability rule

Every suggestion shown to an educator says **why**:
- "14 students on Q7"
- "accuracy fell from 68% to 41%"
- "similar to a doubt answered on 3 Dec"

Rules make this easy. Keep it that way.
