import { COURSE_COLOR_ORDER } from '../constants/scheduleConstants';
import type { Course, ParseResult, SessionType } from '../types/schedule';
import {
  tryConsumeMultilineGroupHeader,
  tryConsumeMultilineSession,
} from './multilineParser';
import {
  COURSE_HEADER_REGEX,
  ENROLLMENT_REGEX,
  GROUP_CODE_REGEX,
  WEEK_PATTERN_REGEX,
  finalizeCourses,
  isClassAGroup,
  isClassCCGroup,
  isNoiseOrHeaderLine,
  parseCampus,
  parseDayOfWeek,
  parsePeriods,
  parseSessionType,
  type PendingCourse,
  type PendingGroup,
  type PendingSessionRow,
} from './parserShared';
import { parseWeekString } from './weekFormatter';

export { isClassAGroup, isClassCCGroup };

/**
 * Parse raw HCMUT ĐKMH / MyBK text (supporting both tab-separated table rows
 * and full-page newline-separated copy-paste) while keeping ALL class groups
 * (A, CC, L, TT, TN, CN, ...).
 */
export function parseDkmhText(rawText: string, existingColorCount = 0): ParseResult {
  const normalized = rawText.replace(/\r\n?/g, '\n').normalize('NFC');
  const lines = normalized.split('\n');

  const courseMap = new Map<string, PendingCourse>();
  const warnings: string[] = [];
  let currentCourse: PendingCourse | null = null;
  let currentGroup: PendingGroup | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const trimmed = rawLine.trim();
    if (!trimmed || isNoiseOrHeaderLine(trimmed)) {
      continue;
    }

    const courseMatch = trimmed.match(COURSE_HEADER_REGEX);
    if (courseMatch) {
      currentCourse = getOrCreatePendingCourse(
        courseMap,
        courseMatch[1].toUpperCase(),
        courseMatch[2].trim(),
      );
      currentGroup = null;
      continue;
    }

    const columns = splitColumns(rawLine);
    const tabularGroup = tryParseTabularGroupHeader(columns);
    if (tabularGroup) {
      currentCourse ??= getOrCreatePendingCourse(courseMap, 'UNKNOWN', 'Môn học chưa đặt tên');
      currentGroup = upsertPendingGroup(currentCourse, tabularGroup);
      continue;
    }

    if (columns.length === 1) {
      const multilineGroup = tryConsumeMultilineGroupHeader(lines, index);
      if (multilineGroup) {
        currentCourse ??= getOrCreatePendingCourse(courseMap, 'UNKNOWN', 'Môn học chưa đặt tên');
        currentGroup = upsertPendingGroup(currentCourse, multilineGroup.group);
        index = multilineGroup.lastIndex;
        continue;
      }
    }

    if (!currentGroup) {
      continue;
    }

    if (columns.length >= 2) {
      const tabularSession = tryParseTabularSessionRow(
        columns,
        trimmed,
        warnings,
        currentGroup.groupCode,
      );
      if (tabularSession) {
        appendUniqueSession(currentGroup, tabularSession);
      }
      continue;
    }

    const multilineSession = tryConsumeMultilineSession(
      lines,
      index,
      warnings,
      currentGroup.groupCode,
    );
    if (multilineSession) {
      if (multilineSession.session) {
        appendUniqueSession(currentGroup, multilineSession.session);
      }
      index = multilineSession.lastIndex;
    }
  }

  return finalizeCourses([...courseMap.values()], warnings, existingColorCount);
}

/**
 * Merge newly parsed courses into an existing course list, combining class groups
 * by groupCode while preserving existing course colors.
 */
export function mergeCourses(existing: Course[], incoming: Course[]): Course[] {
  const result = [...existing];

  for (const course of incoming) {
    const existingIndex = result.findIndex((item) => item.code === course.code);
    if (existingIndex < 0) {
      const nextColor = COURSE_COLOR_ORDER[result.length % COURSE_COLOR_ORDER.length];
      result.push({ ...course, color: nextColor });
      continue;
    }

    const previous = result[existingIndex];
    const mergedGroups = [...previous.groups];

    for (const incomingGroup of course.groups) {
      const groupIdx = mergedGroups.findIndex(
        (group) => group.groupCode === incomingGroup.groupCode,
      );
      if (groupIdx >= 0) {
        mergedGroups[groupIdx] = incomingGroup;
      } else {
        mergedGroups.push(incomingGroup);
      }
    }

    result[existingIndex] = {
      ...course,
      color: previous.color,
      groups: mergedGroups,
      filteredOutCount: 0,
    };
  }

  return result;
}

function getOrCreatePendingCourse(
  courseMap: Map<string, PendingCourse>,
  code: string,
  name: string,
): PendingCourse {
  const existing = courseMap.get(code);
  if (existing) {
    return existing;
  }
  const created: PendingCourse = { code, name, groups: new Map() };
  courseMap.set(code, created);
  return created;
}

function upsertPendingGroup(course: PendingCourse, incoming: PendingGroup): PendingGroup {
  const existing = course.groups.get(incoming.groupCode);
  if (existing) {
    return existing;
  }
  course.groups.set(incoming.groupCode, incoming);
  return incoming;
}

function appendUniqueSession(group: PendingGroup, candidate: PendingSessionRow): void {
  const signature = `${candidate.dayOfWeek}|${candidate.periods.join(',')}|${candidate.rawWeeks}`;
  const isDuplicate = group.sessions.some(
    (item) => `${item.dayOfWeek}|${item.periods.join(',')}|${item.rawWeeks}` === signature,
  );
  if (!isDuplicate) {
    group.sessions.push(candidate);
  }
}

function splitColumns(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map((cell) => cell.trim());
  }
  return line.trim().split(/\s{2,}/).map((cell) => cell.trim());
}

function tryParseTabularGroupHeader(columns: string[]): PendingGroup | null {
  if (columns.length < 2) {
    return null;
  }

  const groupCode = columns[0];
  const enrollmentMatch = columns[1].match(ENROLLMENT_REGEX);
  if (!GROUP_CODE_REGEX.test(groupCode) || !enrollmentMatch) {
    return null;
  }

  return {
    groupCode,
    enrolled: Number.parseInt(enrollmentMatch[1], 10),
    capacity: Number.parseInt(enrollmentMatch[2], 10),
    language: columns[2] ?? 'V',
    ltGroup: columns[3] ?? '',
    lecturer: columns[4] ?? '',
    btGroup: columns[5] ?? '',
    btLecturer: columns[6] ?? '',
    sessions: [],
  };
}

function tryParseTabularSessionRow(
  columns: string[],
  rawTrimmed: string,
  warnings: string[],
  groupCode: string,
): PendingSessionRow | null {
  if (columns.length < 2) {
    return null;
  }

  const dayToken = columns[0];
  if (/^(--|chưa biết)$/i.test(dayToken)) {
    warnings.push(`Nhóm ${groupCode}: bỏ qua buổi có thứ "${dayToken}".`);
    return null;
  }

  const dayOfWeek = parseDayOfWeek(dayToken);
  if (dayOfWeek === null) {
    return null;
  }

  const periods = parsePeriods(columns[1] ?? '');
  if (periods.length === 0) {
    warnings.push(`Nhóm ${groupCode} (${dayToken}): chưa có tiết học cụ thể, đã bỏ qua.`);
    return null;
  }

  const room = columns[2] ?? '';
  const campus = parseCampus(columns[3] ?? '');
  const { explicitType, rawWeeks } = extractTypeAndWeeks(columns, rawTrimmed);

  return {
    dayOfWeek,
    periods,
    room,
    campus,
    explicitType,
    weeks: parseWeekString(rawWeeks),
    rawWeeks,
  };
}

function extractTypeAndWeeks(
  columns: string[],
  rawTrimmed: string,
): { explicitType: SessionType | null; rawWeeks: string } {
  const fourthCol = columns[4] ?? '';
  const fifthCol = columns[5] ?? '';

  if (WEEK_PATTERN_REGEX.test(fourthCol)) {
    return { explicitType: null, rawWeeks: fourthCol };
  }

  const explicitType = parseSessionType(fourthCol);
  if (WEEK_PATTERN_REGEX.test(fifthCol)) {
    return { explicitType, rawWeeks: fifthCol };
  }

  const fallbackMatch = rawTrimmed.match(/([-\d]{6,})$/);
  return {
    explicitType,
    rawWeeks: fallbackMatch ? fallbackMatch[1] : fifthCol,
  };
}
