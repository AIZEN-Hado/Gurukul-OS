import { ConvexError } from "convex/values";
import type { Infer } from "convex/values";
import { text } from "./access";
import type { answerKey, questionOption, QuestionType } from "./validators";

type Answer = Infer<typeof answerKey>;
type Option = Infer<typeof questionOption>;

/** Checks the pieces a question type needs and returns the cleaned values. */
export const cleanQuestion = (input: {
  type: QuestionType;
  stemMd: string;
  options?: Option[];
  answer: Answer;
  difficulty: number;
}) => {
  const stemMd = text(input.stemMd, "Question", 10000);
  if (!Number.isInteger(input.difficulty) || input.difficulty < 1 || input.difficulty > 5) {
    throw new ConvexError("Difficulty is 1 to 5");
  }
  const t = input.type;
  if (t === "mcq_single" || t === "mcq_multi") {
    const options = (input.options ?? []).map((o) => ({ id: o.id, text: text(o.text, "Option", 1000) }));
    if (options.length < 2 || options.length > 8) throw new ConvexError("2 to 8 options");
    if (new Set(options.map((o) => o.id)).size !== options.length) throw new ConvexError("Option ids must differ");
    const right = input.answer.optionIds ?? [];
    if (right.some((id) => !options.some((o) => o.id === id))) throw new ConvexError("The answer isn't one of the options");
    if (t === "mcq_single" ? right.length !== 1 : right.length < 1) {
      throw new ConvexError(t === "mcq_single" ? "Pick exactly one right option" : "Pick at least one right option");
    }
    return { stemMd, options, answer: { optionIds: right } };
  }
  if (t === "integer") {
    if (!Number.isInteger(input.answer.value)) throw new ConvexError("The answer must be a whole number");
    return { stemMd, options: undefined, answer: { value: input.answer.value } };
  }
  if (t === "numeric") {
    const tol = input.answer.tolerance ?? 0;
    if (input.answer.value === undefined || !Number.isFinite(input.answer.value) || !(tol >= 0)) {
      throw new ConvexError("Give the answer and a tolerance of 0 or more");
    }
    return { stemMd, options: undefined, answer: { value: input.answer.value, tolerance: tol } };
  }
  return { stemMd, options: undefined, answer: { rubric: text(input.answer.rubric ?? "", "What a correct answer says", 2000) } };
};

/** A fingerprint of the stem for near-duplicate warnings: case, spacing and punctuation ignored. */
export const stemFingerprint = (stemMd: string) =>
  stemMd.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
