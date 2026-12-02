// Marking presets (F-21). A test copies the numbers onto each of its questions, so changing a
// preset here never changes a published test.
import type { Infer } from "convex/values";
import type { marks, QuestionType } from "./validators";

type Marks = Infer<typeof marks>;
export type Preset = "jee_main" | "jee_advanced" | "custom";

export const marksFor = (preset: Preset, type: QuestionType, custom?: Marks): Marks => {
  if (preset === "custom") return custom ?? { correct: 4, wrong: -1, partial: false };
  if (type === "integer" || type === "numeric") return { correct: 4, wrong: 0, partial: false };
  if (preset === "jee_main") return { correct: 4, wrong: -1, partial: false };
  return type === "mcq_multi"
    ? { correct: 4, wrong: -2, partial: true }
    : { correct: 3, wrong: -1, partial: false };
};
