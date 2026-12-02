// Topic mastery (F-36): accuracy per topic over the latest answers, newer answers counting more.
// Plain arithmetic, so every number can be explained to an educator.

export type Answer = { topicId: string; correct: boolean; at: number };

/** The weight of the k-th most recent answer in a topic (k = 0 is the newest). */
const WEIGHT = 0.85;
const LAST_N = 20;
export const WEAK_BELOW = 50;

export const mastery = (answers: Answer[]) => {
  const byTopic = new Map<string, Answer[]>();
  for (const a of answers) byTopic.set(a.topicId, [...(byTopic.get(a.topicId) ?? []), a]);
  return [...byTopic.entries()].map(([topicId, list]) => {
    const recent = list.sort((a, b) => b.at - a.at).slice(0, LAST_N);
    let got = 0;
    let total = 0;
    recent.forEach((a, k) => {
      const w = WEIGHT ** k;
      total += w;
      if (a.correct) got += w;
    });
    const percent = Math.round((got / total) * 100);
    return { topicId, attempted: recent.length, correct: recent.filter((a) => a.correct).length, percent, weak: percent < WEAK_BELOW };
  });
};

/** Spaced-repetition gaps in days (Leitner boxes), the default from F-36. */
export const REVISION_DAYS = [1, 3, 7, 14];
