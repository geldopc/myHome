export class InvalidMonthError extends Error {
  constructor(value: string) {
    super(`month must be in YYYY-MM format, got "${value}"`);
    this.name = "InvalidMonthError";
  }
}

// [start, end) range for a "YYYY-MM" month string, parsed as UTC — shared
// by points.leaderboard and the month-end cron (Épico 6, P1).
export function parseMonthRange(value: string): { start: Date; end: Date } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    throw new InvalidMonthError(value);
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) {
    throw new InvalidMonthError(value);
  }

  const start = new Date(Date.UTC(year, monthIndex, 1));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1));
  return { start, end };
}
