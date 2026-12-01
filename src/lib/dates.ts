/** Calendar helpers in the app's timezone (APP_TIMEZONE). */

/** YYYY-MM-DD for `date` in the given IANA timezone. */
export function localDate(timeZone: string, date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Last millisecond of the local calendar day containing `now` (DST days may be off by an hour). */
export function endOfLocalDay(timeZone: string, now = new Date()): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const elapsed =
    (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000 + now.getMilliseconds();
  return new Date(now.getTime() - elapsed + 86_400_000 - 1);
}

/** Start of the next local day after `now`. */
export function startOfNextLocalDay(timeZone: string, now = new Date()): Date {
  return new Date(endOfLocalDay(timeZone, now).getTime() + 1);
}
