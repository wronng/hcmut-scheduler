import type { Campus, SessionType } from '../types/schedule';
import {
  COURSE_HEADER_REGEX,
  ENROLLMENT_REGEX,
  GROUP_CODE_REGEX,
  WEEK_PATTERN_REGEX,
  isNoiseOrHeaderLine,
  parseCampus,
  parseDayOfWeek,
  parsePeriods,
  parseSessionType,
  type PendingGroup,
  type PendingSessionRow,
} from './parserShared';
import { parseWeekString } from './weekFormatter';

const MULTILINE_PERIOD_REGEX = /^(?:-|\d{1,2})(?:\s+(?:-|\d{1,2}))+$/;

const RESERVED_HEADER_TOKENS = new Set([
  'STT',
  'V',
  'TA',
  'CS',
  'CN',
  'LT',
  'BT',
  'TN',
  'TT',
  'THỨ',
  'TIẾT',
  'PHÒNG',
]);

/**
 * Attempt to consume a newline-separated class group header starting at `startIndex`.
 */
export function tryConsumeMultilineGroupHeader(
  lines: string[],
  startIndex: number,
): { group: PendingGroup; lastIndex: number } | null {
  const groupCode = lines[startIndex].trim();
  if (!isValidGroupToken(groupCode)) {
    return null;
  }

  const nextIdx = findNextNonEmptyLineIndex(lines, startIndex + 1);
  if (nextIdx === -1) {
    return null;
  }
  const enrollmentMatch = lines[nextIdx].trim().match(ENROLLMENT_REGEX);
  if (!enrollmentMatch) {
    return null;
  }

  let language = 'V';
  let ltGroup = '';
  let btGroup = '';
  let lastIndex = nextIdx;
  let scanIdx = nextIdx + 1;

  while (scanIdx < lines.length) {
    const token = lines[scanIdx].trim();
    if (!token) {
      scanIdx += 1;
      continue;
    }
    if (isMultilineBoundary(lines, scanIdx, token)) {
      break;
    }

    if (/^(V|TA|E)$/i.test(token) && language === 'V') {
      language = token.toUpperCase();
    } else if (/^\d+$/.test(token)) {
      // Sĩ số LT numeric cell
    } else if (!ltGroup && GROUP_CODE_REGEX.test(token)) {
      ltGroup = token;
    } else if (!btGroup && GROUP_CODE_REGEX.test(token)) {
      btGroup = token;
    }

    lastIndex = scanIdx;
    scanIdx += 1;
  }

  return {
    group: {
      groupCode,
      enrolled: Number.parseInt(enrollmentMatch[1], 10),
      capacity: Number.parseInt(enrollmentMatch[2], 10),
      language,
      ltGroup,
      lecturer: '',
      btGroup,
      btLecturer: '',
      sessions: [],
    },
    lastIndex,
  };
}

/**
 * Attempt to consume a newline-separated class session block starting at `startIndex`.
 */
export function tryConsumeMultilineSession(
  lines: string[],
  startIndex: number,
  warnings: string[],
  groupCode: string,
): { session: PendingSessionRow | null; lastIndex: number } | null {
  const dayToken = lines[startIndex].trim();
  if (/^(--|chưa biết)$/i.test(dayToken)) {
    warnings.push(`Nhóm ${groupCode}: bỏ qua buổi có thứ "${dayToken}".`);
    return { session: null, lastIndex: startIndex };
  }

  const dayOfWeek = parseDayOfWeek(dayToken);
  if (dayOfWeek === null) {
    return null;
  }

  let periods: number[] = [];
  let room = '';
  let campus: Campus | null = null;
  let explicitType: SessionType | null = null;
  let rawWeeks = '';
  let lastIndex = startIndex;
  let scanIdx = startIndex + 1;

  while (scanIdx < lines.length) {
    const token = lines[scanIdx].trim();
    if (!token) {
      scanIdx += 1;
      continue;
    }
    if (isMultilineBoundary(lines, scanIdx, token)) {
      break;
    }

    if (periods.length === 0 && MULTILINE_PERIOD_REGEX.test(token)) {
      periods = parsePeriods(token);
      lastIndex = scanIdx;
      scanIdx += 1;
      continue;
    }
    if (WEEK_PATTERN_REGEX.test(token)) {
      rawWeeks = token;
      lastIndex = scanIdx;
      break;
    }

    const maybeType = parseSessionType(token);
    if (maybeType !== null && explicitType === null) {
      explicitType = maybeType;
      lastIndex = scanIdx;
      scanIdx += 1;
      continue;
    }

    const maybeCampus = parseCampus(token);
    if (maybeCampus !== null && campus === null && room !== '') {
      campus = maybeCampus;
      lastIndex = scanIdx;
      scanIdx += 1;
      continue;
    }

    if (room === '') {
      room = token;
      lastIndex = scanIdx;
      scanIdx += 1;
      continue;
    }

    break;
  }

  if (periods.length === 0) {
    warnings.push(`Nhóm ${groupCode} (${dayToken}): chưa có tiết học cụ thể, đã bỏ qua.`);
    return { session: null, lastIndex };
  }

  return {
    session: {
      dayOfWeek,
      periods,
      room,
      campus,
      explicitType,
      weeks: parseWeekString(rawWeeks),
      rawWeeks,
    },
    lastIndex,
  };
}

function isMultilineBoundary(lines: string[], index: number, token: string): boolean {
  return (
    isNoiseOrHeaderLine(token) ||
    COURSE_HEADER_REGEX.test(token) ||
    parseDayOfWeek(token) !== null ||
    /^(--|chưa biết)$/i.test(token) ||
    isMultilineGroupStartAt(lines, index)
  );
}

function isMultilineGroupStartAt(lines: string[], index: number): boolean {
  const token = lines[index].trim();
  if (!isValidGroupToken(token)) {
    return false;
  }
  const nextIdx = findNextNonEmptyLineIndex(lines, index + 1);
  return nextIdx !== -1 && ENROLLMENT_REGEX.test(lines[nextIdx].trim());
}

function isValidGroupToken(token: string): boolean {
  if (!GROUP_CODE_REGEX.test(token)) {
    return false;
  }
  return !RESERVED_HEADER_TOKENS.has(token.toUpperCase());
}

function findNextNonEmptyLineIndex(lines: string[], start: number): number {
  for (let index = start; index < lines.length; index += 1) {
    if (lines[index].trim()) {
      return index;
    }
  }
  return -1;
}
