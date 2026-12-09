import {
  ABSOLUTE_MAX_PERIOD,
  ABSOLUTE_MIN_PERIOD,
  CLASS_A_PREFIX_REGEX,
  CLASS_CC_PREFIX_REGEX,
  COURSE_COLOR_ORDER,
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

export const COURSE_HEADER_REGEX = /^([A-Z]{2,5}\d{3,4})\s*[-–—:]\s*(.+)$/;
export const ENROLLMENT_REGEX = /^(\d+)\s*\/\s*(\d+)$/;
export const GROUP_CODE_REGEX = /^[A-Za-z][A-Za-z0-9_-]*$/;
export const WEEK_PATTERN_REGEX = /^[-\d]{6,}$/;

export interface PendingSessionRow {
  dayOfWeek: number;
  periods: number[];
  room: string;
  campus: Campus | null;
  explicitType: SessionType | null;
  weeks: number[];
  rawWeeks: string;
}

export interface PendingGroup {
  groupCode: string;
  enrolled: number;
  capacity: number;
  language: string;
  ltGroup: string;
  lecturer: string;
  btGroup: string;
  btLecturer: string;
  sessions: PendingSessionRow[];
}

export interface PendingCourse {
  code: string;
  name: string;
  groups: Map<string, PendingGroup>;
}

/** Check whether a class group belongs to the A track (e.g. A01, A01_A01). */
export function isClassAGroup(group: ClassGroup): boolean {
  return (
    CLASS_A_PREFIX_REGEX.test(group.groupCode.trim()) ||
    CLASS_A_PREFIX_REGEX.test(group.ltGroup.trim())
  );
}

/** Check whether a class group belongs to the CC track (e.g. CC01, CC01_CC01). */
export function isClassCCGroup(group: ClassGroup): boolean {
  return (
    CLASS_CC_PREFIX_REGEX.test(group.groupCode.trim()) ||
    CLASS_CC_PREFIX_REGEX.test(group.ltGroup.trim())
  );
}

export function isNoiseOrHeaderLine(trimmed: string): boolean {
  const lower = trimmed.toLowerCase();
  const singleHeaders = [
    'nhóm lớp',
    'nhom lop',
    'dk/ sĩ số',
    'ngôn ngữ',
    'nhóm lt',
    'giảng viên',
    'nhóm bt',
    'giảng viên bt/tn',
    'sĩ số lt',
    'thứ',
    'tiết',
    'phòng',
    'cs',
    'bt/tn',
    'tuần học',
    'chọn môn học đăng ký',
    'danh sách đã đăng ký',
    'phiếu đăng ký',
    'lịch đăng ký',
    'stt',
    'mã mh',
    'tên mh',
    'số tín chỉ',
    'bb/tc',
    '#',
  ];

  if (singleHeaders.includes(lower) || /^thứ\s+tiết\s+phòng/i.test(trimmed)) {
    return true;
  }
  return (
    lower.startsWith('[đăng ký') ||
    lower.startsWith('[đăng xuất') ||
    lower.startsWith('tổng số tín chỉ') ||
    lower.startsWith('version ') ||
    lower.startsWith('copyright') ||
    lower.startsWith('xem lịch sử')
  );
}

export function parseDayOfWeek(token: string): number | null {
  const normalized = token.trim().toLowerCase();
  if (normalized === 'cn' || normalized.includes('chủ nhật')) {
    return 8;
  }
  const match = normalized.match(/^thứ\s*([2-7])$/);
  return match ? Number.parseInt(match[1], 10) : null;
}

export function parsePeriods(periodCell: string): number[] {
  const matches = periodCell.match(/\d+/g);
  if (!matches) {
    return [];
  }
  const unique = new Set(matches.map((item) => Number.parseInt(item, 10)));
  return [...unique]
    .filter((period) => period >= ABSOLUTE_MIN_PERIOD && period <= ABSOLUTE_MAX_PERIOD)
    .sort((a, b) => a - b);
}

export function parseCampus(campusCell: string): Campus | null {
  const trimmed = campusCell.trim();
  if (trimmed === '1') {
    return 1;
  }
  if (trimmed === '2') {
    return 2;
  }
  return null;
}

export function parseSessionType(cell: string): SessionType | null {
  const upper = cell.trim().toUpperCase();
  if (upper === 'LT' || upper === 'BT' || upper === 'TN' || upper === 'TT') {
    return upper;
  }
  return null;
}

export function finalizeCourses(
  pendingCourses: PendingCourse[],
  warnings: string[],
  existingColorCount: number,
): ParseResult {
  const courses: Course[] = [];
  let totalGroups = 0;
  let classACount = 0;
  let classCCCount = 0;

  for (const pending of pendingCourses) {
    const groups: ClassGroup[] = [...pending.groups.values()]
      .filter((group) => group.sessions.length > 0)
      .map((group) => buildClassGroup(pending.code, pending.name, group));

    if (groups.length === 0) {
      warnings.push(`Môn ${pending.code}: không tìm thấy nhóm lớp có lịch học hợp lệ.`);
      continue;
    }

    totalGroups += groups.length;
    for (const group of groups) {
      if (isClassAGroup(group)) {
        classACount += 1;
      }
      if (isClassCCGroup(group)) {
        classCCCount += 1;
      }
    }

    const color: CourseColorKey =
      COURSE_COLOR_ORDER[(existingColorCount + courses.length) % COURSE_COLOR_ORDER.length];

    courses.push({
      code: pending.code,
      name: pending.name,
      color,
      groups,
      filteredOutCount: 0,
    });
  }

  return { courses, totalGroups, classACount, classCCCount, warnings };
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
    if (lowerName.includes('thực tập') || lowerName.includes('thựctập')) {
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
