// Display helpers. Money is stored as integer minor units; dates and times are shown in the
// institute's timezone.

const minorDigits = (currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;

export const money = (amountMinor: number, currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amountMinor / 10 ** minorDigits(currency));

/** A typed amount ("1500.50") in minor units, or NaN. */
export const toMinor = (amount: string, currency: string) =>
  Math.round(Number(amount) * 10 ** minorDigits(currency));

export const dateTime = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone, dateStyle: "medium", timeStyle: "short" }).format(at);

export const day = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(at);

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Today's date in the browser, as YYYY-MM-DD. */
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** The time of day alone, e.g. "7:30 am". */
export const clock = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit" }).format(at);
