// Marking rules (F-21, F-23). Pure and deterministic. Short answers are never graded here: an
// educator does that, so they return null.
import type { Infer } from "convex/values";
import type { answerKey, marks as marksValidator, response as responseValidator, QuestionType } from "./validators";

type Answer = Infer<typeof answerKey>;
type Marks = Infer<typeof marksValidator>;
type Response = Infer<typeof responseValidator>;

export type Graded = { marks: number; correct: boolean | null };

const answered = (r: Response | undefined) =>
  !!r && ((r.optionIds && r.optionIds.length > 0) || r.value !== undefined || !!r.text?.trim());

export const grade = (type: QuestionType, key: Answer, r: Response | undefined, m: Marks): Graded | null => {
  if (type === "short_answer") return null;
  if (!answered(r)) return { marks: 0, correct: null };

  if (type === "integer") {
    return r!.value === key.value ? { marks: m.correct, correct: true } : { marks: m.wrong, correct: false };
  }
  if (type === "numeric") {
    const ok = r!.value !== undefined && key.value !== undefined && Math.abs(r!.value - key.value) <= (key.tolerance ?? 0);
    return ok ? { marks: m.correct, correct: true } : { marks: m.wrong, correct: false };
  }

  const picked = new Set(r!.optionIds ?? []);
  const right = new Set(key.optionIds ?? []);
  const wrongPicked = [...picked].filter((id) => !right.has(id)).length;
  const rightPicked = [...picked].filter((id) => right.has(id)).length;

  if (type === "mcq_single") {
    return picked.size === 1 && rightPicked === 1 ? { marks: m.correct, correct: true } : { marks: m.wrong, correct: false };
  }
  // mcq_multi: any wrong option loses marks; all right options and none else earns full marks;
  // with partial marking a clean subset earns 1 mark per option picked (JEE Advanced)
  if (wrongPicked > 0) return { marks: m.wrong, correct: false };
  if (rightPicked === right.size) return { marks: m.correct, correct: true };
  return m.partial ? { marks: rightPicked, correct: false } : { marks: m.wrong, correct: false };
};
