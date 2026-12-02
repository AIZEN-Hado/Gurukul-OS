// Wall-clock times in an institute's timezone, without a date library.

const parts = (at: number, timeZone: string) => {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
  });
  const p = Object.fromEntries(fmt.formatToParts(at).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minutes: Number(p.hour) * 60 + Number(p.minute),
    weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
  };
};

/** The UTC timestamp of a local date (YYYY-MM-DD) and time (HH:MM) in a timezone. */
export const zonedToUtc = (date: string, time: string, timeZone: string): number => {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    // What the clock in that timezone shows at `guess`, read as if it were UTC
    const seen = parts(guess, timeZone);
    const [sy, sm, sd] = seen.date.split("-").map(Number);
    guess += wanted - Date.UTC(sy, sm - 1, sd, 0, seen.minutes);
  }
  return guess;
};

/** The local date and weekday of a timestamp in a timezone. */
export const localDay = (at: number, timeZone: string) => {
  const { date, weekday } = parts(at, timeZone);
  return { date, weekday };
};

/** YYYY-MM-DD plus n days. */
export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
