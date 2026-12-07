import {
  ABSOLUTE_MAX_PERIOD,
  ABSOLUTE_MIN_PERIOD,
  COURSE_COLOR_ORDER,
  EXCLUDED_GROUP_PREFIX_REGEX,
} from '../constants/scheduleConstants';
import type {
  Campus,
  ClassGroup,
  Course,
  CourseColorKey,
  ParseResult,
  Session,
  SessionType,
} from '../types/schedule';
import { parseWeekString } from './weekFormatter';

const COURSE_HEADER_REGEX = /^([A-Z]{2,5}\d{3,4})\s*[-–—:]\s*(.+)$/;
const ENROLLMENT_REGEX = /^(\d+)\s*\/\s*(\d+)$/;
const GROUP_CODE_REGEX = /^[A-Za-z0-9_-]+$/;
const WEEK_PATTERN_REGEX = /^[-\d]{6,}$/;

interface PendingSessionRow {
  dayOfWeek: number;
  periods: number[];
  room: string;
  campus: Campus | null;
  explicitType: SessionType | null;
  weeks: number[];
  rawWeeks: string;
}

interface PendingGroup {
  groupCode: string;
  enrolled: number;
  capacity: number;
  language: string;
  ltGroup: string;
  lecturer: string;
  btGroup: string;
  btLecturer: string;
  isExcluded: boolean;
  sessions: PendingSessionRow[];
}

interface PendingCourse {
  code: string;
  name: string;
  groups: PendingGroup[];
  filteredOutCount: number;
}

/**
 * Parse raw HCMUT ĐKMH / MyBK course text into structured courses,
 * automatically excluding CC* and A* class groups while preserving L*, TT*, TN*, CN*, etc.
 */
export function parseDkmhText(rawText: string, existingColorCount = 0): ParseResult {
  const normalized = rawText.replace(/\r\n?/g, '\n').normalize('NFC');
  const lines = normalized.split('\n');

  const pendingCourses: PendingCourse[] = [];
  const warnings: string[] = [];
  let currentCourse: PendingCourse | null = null;
  let currentGroup: PendingGroup | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || isTableHeaderLine(trimmed)) {
      continue;
    }

    const courseMatch = trimmed.match(COURSE_HEADER_REGEX);
    if (courseMatch) {
      currentCourse = createPendingCourse(courseMatch[1].toUpperCase(), courseMatch[2].trim(), pendingCourses);
      currentGroup = null;
      continue;
    }

    const columns = splitColumns(rawLine);
    const groupHeader = tryParseGroupHeader(columns);
    if (groupHeader) {
      currentCourse ??= createPendingCourse('UNKNOWN', 'Môn học chưa đặt tên', pendingCourses);
      currentGroup = groupHeader;
      if (groupHeader.isExcluded) {
        currentCourse.filteredOutCount += 1;
      } else {
        currentCourse.groups.push(groupHeader);
      }
      continue;
    }

    if (currentGroup && !currentGroup.isExcluded) {
      const parsedSession = tryParseSessionRow(columns, trimmed, warnings, currentGroup.groupCode);
      if (parsedSession) {
        currentGroup.sessions.push(parsedSession);
      }
    }
  }

  return finalizeCourses(pendingCourses, warnings, existingColorCount);
}

function createPendingCourse(
  code: string,
  name: string,
  pendingCourses: PendingCourse[],
): PendingCourse {
  const course: PendingCourse = { code, name, groups: [], filteredOutCount: 0 };
  pendingCourses.push(course);
  return course;
}

/**
 * Merge newly parsed courses into an existing course list.
 * Courses with matching codes are replaced while preserving their assigned color.
 */
export function mergeCourses(existing: Course[], incoming: Course[]): Course[] {
  const result = [...existing];

  for (const course of incoming) {
    const existingIndex = result.findIndex((item) => item.code === course.code);
    if (existingIndex >= 0) {
      result[existingIndex] = {
        ...course,
        color: result[existingIndex].color,
      };
    } else {
      const nextColor = COURSE_COLOR_ORDER[result.length % COURSE_COLOR_ORDER.length];
      result.push({
        ...course,
        color: nextColor,
      });
    }
  }

  return result;
}

/**
 * Check whether a class group belongs to CC or A tracks and should be excluded.
 */
export function isExcludedClassGroup(groupCode: string, ltGroup: string): boolean {
  return (
    EXCLUDED_GROUP_PREFIX_REGEX.test(groupCode.trim()) ||
    EXCLUDED_GROUP_PREFIX_REGEX.test(ltGroup.trim())
  );
}

function splitColumns(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map((cell) => cell.trim());
  }
  return line.trim().split(/\s{2,}/).map((cell) => cell.trim());
}

function isTableHeaderLine(trimmed: string): boolean {
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('nhóm lớp') || lower.startsWith('nhom lop')) {
    return true;
  }
  return /^thứ\s+tiết\s+phòng/i.test(trimmed);
}

function tryParseGroupHeader(columns: string[]): PendingGroup | null {
  if (columns.length < 2) {
    return null;
  }

  const groupCode = columns[0];
  const enrollmentMatch = columns[1].match(ENROLLMENT_REGEX);
  if (!GROUP_CODE_REGEX.test(groupCode) || !enrollmentMatch) {
    return null;
  }

  const ltGroup = columns[3] ?? '';
  return {
    groupCode,
    enrolled: Number.parseInt(enrollmentMatch[1], 10),
    capacity: Number.parseInt(enrollmentMatch[2], 10),
    language: columns[2] ?? 'V',
    ltGroup,
    lecturer: columns[4] ?? '',
    btGroup: columns[5] ?? '',
    btLecturer: columns[6] ?? '',
    isExcluded: isExcludedClassGroup(groupCode, ltGroup),
    sessions: [],
  };
}

function tryParseSessionRow(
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

function parseDayOfWeek(token: string): number | null {
  const normalized = token.trim().toLowerCase();
  if (normalized === 'cn' || normalized.includes('chủ nhật')) {
    return 8;
  }
  const match = normalized.match(/^thứ\s*([2-7])$/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function parsePeriods(periodCell: string): number[] {
  const matches = periodCell.match(/\d+/g);
  if (!matches) {
    return [];
  }
  const unique = new Set(matches.map((item) => Number.parseInt(item, 10)));
  return [...unique]
    .filter((period) => period >= ABSOLUTE_MIN_PERIOD && period <= ABSOLUTE_MAX_PERIOD)
    .sort((a, b) => a - b);
}

function parseCampus(campusCell: string): Campus | null {
  if (campusCell.trim() === '1') {
    return 1;
  }
  if (campusCell.trim() === '2') {
    return 2;
  }
  return null;
}

function parseSessionType(cell: string): SessionType | null {
  const upper = cell.trim().toUpperCase();
  if (upper === 'LT' || upper === 'BT' || upper === 'TN' || upper === 'TT') {
    return upper;
  }
  return null;
}

function finalizeCourses(
  pendingCourses: PendingCourse[],
  warnings: string[],
  existingColorCount: number,
): ParseResult {
  const courses: Course[] = [];
  let totalFilteredOut = 0;

  for (const pending of pendingCourses) {
    totalFilteredOut += pending.filteredOutCount;

    const groups: ClassGroup[] = pending.groups
      .filter((group) => group.sessions.length > 0)
      .map((group) => buildClassGroup(pending.code, pending.name, group));

    if (groups.length === 0 && pending.filteredOutCount > 0) {
      warnings.push(
        `Môn ${pending.code}: tất cả ${pending.filteredOutCount} nhóm lớp đều thuộc diện CC/A nên đã được lọc bỏ.`,
      );
    }

    if (groups.length === 0 && pending.filteredOutCount === 0) {
      warnings.push(`Môn ${pending.code}: không tìm thấy nhóm lớp hợp lệ.`);
      continue;
    }

    const color: CourseColorKey =
      COURSE_COLOR_ORDER[(existingColorCount + courses.length) % COURSE_COLOR_ORDER.length];

    courses.push({
      code: pending.code,
      name: pending.name,
      color,
      groups,
      filteredOutCount: pending.filteredOutCount,
    });
  }

  return { courses, totalFilteredOut, warnings };
}

function buildClassGroup(
  courseCode: string,
  courseName: string,
  pending: PendingGroup,
): ClassGroup {
  const assignedTypes = assignSessionTypes(pending.sessions, courseName, pending.btGroup);
  const groupId = `${courseCode}:${pending.groupCode}`;

  const sessions: Session[] = pending.sessions.map((row, index) => ({
    id: `${groupId}:${index}`,
    courseCode,
    courseName,
    groupCode: pending.groupCode,
    dayOfWeek: row.dayOfWeek,
    periods: row.periods,
    room: row.room,
    campus: row.campus,
    type: assignedTypes[index],
    weeks: row.weeks,
    rawWeeks: row.rawWeeks,
  }));

  return {
    id: groupId,
    courseCode,
    groupCode: pending.groupCode,
    enrolled: pending.enrolled,
    capacity: pending.capacity,
    language: pending.language,
    ltGroup: pending.ltGroup,
    lecturer: pending.lecturer,
    btGroup: pending.btGroup,
    btLecturer: pending.btLecturer,
    sessions,
    isPaired: sessions.length >= 2,
  };
}

function assignSessionTypes(
  rows: PendingSessionRow[],
  courseName: string,
  btGroup: string,
): SessionType[] {
  if (rows.every((row) => row.explicitType !== null)) {
    return rows.map((row) => row.explicitType as SessionType);
  }

  const lowerName = courseName.toLowerCase();
  if (rows.length === 1) {
    if (rows[0].explicitType) {
      return [rows[0].explicitType];
    }
    if (lowerName.includes('thí nghiệm')) {
      return ['TN'];
    }
    if (lowerName.includes('thực tập')) {
      return ['TT'];
    }
    return ['LT'];
  }

  const primaryIndex = selectPrimaryLectureIndex(rows);
  const secondaryType: SessionType =
    lowerName.includes('thí nghiệm') || btGroup.toUpperCase().includes('TN') ? 'TN' : 'BT';

  return rows.map((row, index) => {
    if (row.explicitType) {
      return row.explicitType;
    }
    return index === primaryIndex ? 'LT' : secondaryType;
  });
}

function selectPrimaryLectureIndex(rows: PendingSessionRow[]): number {
  let bestIndex = 0;

  for (let index = 1; index < rows.length; index += 1) {
    const candidate = rows[index];
    const currentBest = rows[bestIndex];
    if (candidate.weeks.length > currentBest.weeks.length) {
      bestIndex = index;
      continue;
    }
    if (
      candidate.weeks.length === currentBest.weeks.length &&
      candidate.periods.length > currentBest.periods.length
    ) {
      bestIndex = index;
    }
  }

  return bestIndex;
}
