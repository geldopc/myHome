const DAY_MS = 24 * 60 * 60 * 1000;

export class InvalidWeekStartError extends Error {
  constructor(value: string) {
    super(`weekStart must be an ISO date (YYYY-MM-DD) for a Monday, got "${value}"`);
    this.name = "InvalidWeekStartError";
  }
}

// weekStart is always a Monday (ISO-8601 week) — parsed as UTC midnight so
// day-of-week checks don't depend on the server's local timezone.
export function parseWeekStart(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.getUTCDay() !== 1) {
    throw new InvalidWeekStartError(value);
  }
  return date;
}

export function weekEndExclusive(weekStart: Date): Date {
  return new Date(weekStart.getTime() + 7 * DAY_MS);
}

// End-of-week deadline for a task's dueAt — 1ms before the next week's
// weekEndExclusive() boundary, so tasks.week's `dueAt < weekEndExclusive`
// range query actually includes tasks due on the week's last day instead of
// excluding them at the exact boundary.
export function weekDueAt(weekStart: Date): Date {
  return new Date(weekEndExclusive(weekStart).getTime() - 1);
}
