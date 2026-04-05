export function toDateOnly(input: string | Date): Date {
  const date = input instanceof Date ? input : new Date(input);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function subtractDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() - days);
  return result;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function formatDateOnly(input: Date): string {
  return input.toISOString().slice(0, 10);
}

export function parseMonth(input: string): { start: Date; end: Date } {
  const [rawYear, rawMonth] = input.split('-').map(Number);
  const year =
    typeof rawYear === 'number' && Number.isFinite(rawYear)
      ? rawYear
      : new Date().getUTCFullYear();
  const month =
    typeof rawMonth === 'number' && Number.isFinite(rawMonth)
      ? rawMonth
      : new Date().getUTCMonth() + 1;
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end };
}

export function getWeekRange(input: Date): { start: Date; end: Date } {
  const day = input.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const start = addDays(toDateOnly(input), diff);
  return {
    start,
    end: addDays(start, 6),
  };
}
