/**
 * Decode an HCMUT ĐKMH week string (e.g. "-23--6789-123456--------------")
 * into sorted 1-based week numbers.
 * Each digit character at 0-based index i represents week i + 1.
 */
export function parseWeekString(rawWeeks: string): number[] {
  const weeks: number[] = [];
  const trimmed = rawWeeks.trim();

  for (let index = 0; index < trimmed.length; index += 1) {
    if (/\d/.test(trimmed[index])) {
      weeks.push(index + 1);
    }
  }

  return weeks;
}

/**
 * Format sorted week numbers into compact ranges (e.g. "1-3, 6-9, 11-18").
 */
export function formatWeeks(weeks: number[]): string {
  if (weeks.length === 0) {
    return 'Chưa rõ';
  }

  const sorted = [...new Set(weeks)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let rangeStart = sorted[0];
  let rangeEnd = sorted[0];

  for (let index = 1; index < sorted.length; index += 1) {
    const current = sorted[index];
    if (current === rangeEnd + 1) {
      rangeEnd = current;
      continue;
    }

    ranges.push(formatSingleRange(rangeStart, rangeEnd));
    rangeStart = current;
    rangeEnd = current;
  }

  ranges.push(formatSingleRange(rangeStart, rangeEnd));
  return ranges.join(', ');
}

function formatSingleRange(start: number, end: number): string {
  return start === end ? String(start) : `${start}-${end}`;
}
