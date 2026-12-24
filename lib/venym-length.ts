const DAYS: Record<string, number> = { day: 1, week: 7, month: 30, year: 365 };

/** How long a license lasts, read from the package name: "Venym - 3 Months" is 90 days, "Lifetime" is 0 (never ends). Null = not clear. */
export function licenseDays(name?: string | null): number | null {
  if (!name) return null;
  if (/\b(life\s?-?time|forever|permanent)\b/i.test(name)) return 0;
  if (/\bweekly\b/i.test(name)) return 7;
  if (/\bmonthly\b/i.test(name)) return 30;
  if (/\b(yearly|annual)\b/i.test(name)) return 365;
  const m = name.match(/(\d{1,3})\s*-?\s*(day|week|month|year)s?\b/i);
  if (!m) return null;
  const days = Number(m[1]) * DAYS[m[2].toLowerCase()];
  return days >= 1 && days <= 3660 ? days : null;
}

export function licenseName(days: number): string {
  if (days === 0) return 'Lifetime';
  const [n, unit] = days % 365 === 0 ? [days / 365, 'Year'] : days % 30 === 0 ? [days / 30, 'Month'] : days % 7 === 0 ? [days / 7, 'Week'] : [days, 'Day'];
  return `${n} ${unit}${n > 1 ? 's' : ''}`;
}
