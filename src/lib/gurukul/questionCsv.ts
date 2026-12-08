// Question import (F-25). Columns: type, question, a, b, c, d, answer, solution, difficulty.
// The answer is "a" or "a;c" for options, a number, "9.8|0.1" (value|tolerance), or a rubric.
const TYPES = ["mcq_single", "mcq_multi", "integer", "numeric", "short_answer"] as const;
type QType = (typeof TYPES)[number];

/** RFC 4180 style: quoted cells may hold commas, quotes ("") and new lines. */
export const parseCsv = (input: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (input[i + 1] === '"') cell += input[++i];
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  rows.push([...row, cell]);
  return rows.filter((r) => r.some((x) => x.trim()));
};

export const toQuestions = (csv: string) => {
  const rows = parseCsv(csv);
  if (rows[0]?.[0]?.trim().toLowerCase() === "type") rows.shift();
  return rows.map((cells, i) => {
    const [type = "", stemMd = "", a = "", b = "", c = "", d = "", answer = "", solutionMd = "", difficulty = ""] = cells.map((x) => x.trim());
    if (!TYPES.includes(type as QType)) throw new Error(`Row ${i + 1}: type must be one of ${TYPES.join(", ")}`);
    const isMcq = type.startsWith("mcq");
    const [value, tolerance] = answer.split("|");
    return {
      type: type as QType,
      stemMd,
      options: isMcq ? [a, b, c, d].map((text, n) => ({ id: "abcd"[n], text })).filter((o) => o.text) : undefined,
      answer: isMcq
        ? { optionIds: answer.toLowerCase().split(/[\s;,]+/).filter(Boolean) }
        : type === "short_answer"
          ? { rubric: answer }
          : { value: value ? Number(value) : undefined, tolerance: tolerance ? Number(tolerance) : undefined },
      solutionMd: solutionMd || undefined,
      difficulty: difficulty ? Number(difficulty) : 3,
    };
  });
};
