import { MORNING_LAST_PERIOD } from '../constants/scheduleConstants';
import type { Course, ScheduleStats, Session } from '../types/schedule';
import { computeSessionConflictMap, filterSessionsByWeek } from './conflictEngine';

/**
 * Gather all active sessions from the current course selection, optionally filtered by week.
 */
export function getSelectedSessions(
  courses: Course[],
  selectedGroupByCourse: Record<string, string>,
  weekFilter: number | null = null,
): Session[] {
  const sessions: Session[] = [];

  for (const course of courses) {
    const selectedGroupId = selectedGroupByCourse[course.code];
    if (!selectedGroupId) {
      continue;
    }
    const group = course.groups.find((item) => item.id === selectedGroupId);
    if (group) {
      sessions.push(...group.sessions);
    }
  }

  return filterSessionsByWeek(sessions, weekFilter);
}

/**
 * Find sorted days of week where sessions span both CS1 (Quận 10) and CS2 (Thủ Đức).
 */
export function findCampusSwitchDays(sessions: Session[]): number[] {
  const campusesByDay = new Map<number, Set<number>>();

  for (const session of sessions) {
    if (session.campus === null) {
      continue;
    }
    const campuses = campusesByDay.get(session.dayOfWeek) ?? new Set<number>();
    campuses.add(session.campus);
    campusesByDay.set(session.dayOfWeek, campuses);
  }

  return [...campusesByDay.entries()]
    .filter(([, campuses]) => campuses.has(1) && campuses.has(2))
    .map(([day]) => day)
    .sort((a, b) => a - b);
}

/**
 * Calculate summary metrics for the StatsBar (selected courses, study days,
 * morning/afternoon counts, CS1-CS2 campus transition days, and conflict counts).
 */
export function calculateScheduleStats(
  courses: Course[],
  selectedGroupByCourse: Record<string, string>,
  weekFilter: number | null = null,
): ScheduleStats {
  const selectedCourseCount = courses.filter((course) => {
    const selectedId = selectedGroupByCourse[course.code];
    return Boolean(selectedId && course.groups.some((group) => group.id === selectedId));
  }).length;

  const activeSessions = getSelectedSessions(courses, selectedGroupByCourse, weekFilter);
  const studyDays = new Set<number>();
  let morningSessionCount = 0;
  let afternoonSessionCount = 0;

  for (const session of activeSessions) {
    studyDays.add(session.dayOfWeek);

    if (session.periods[0] <= MORNING_LAST_PERIOD) {
      morningSessionCount += 1;
    } else {
      afternoonSessionCount += 1;
    }
  }

  const campusSwitchDays = findCampusSwitchDays(activeSessions);
  const conflictMap = computeSessionConflictMap(activeSessions);
  const { hardCount, softCount } = countUniqueConflictPairs(activeSessions, conflictMap);

  return {
    selectedCourseCount,
    totalCourseCount: courses.length,
    studyDaysCount: studyDays.size,
    morningSessionCount,
    afternoonSessionCount,
    campusSwitchDays,
    hardConflictCount: hardCount,
    softConflictCount: softCount,
  };
}

/**
 * Collect sorted unique week numbers across all courses for the week filter dropdown.
 */
export function collectAvailableWeeks(courses: Course[]): number[] {
  const weekSet = new Set<number>();

  for (const course of courses) {
    for (const group of course.groups) {
      for (const session of group.sessions) {
        for (const week of session.weeks) {
          weekSet.add(week);
        }
      }
    }
  }

  return [...weekSet].sort((a, b) => a - b);
}

function countUniqueConflictPairs(
  sessions: Session[],
  conflictMap: Map<string, ReturnType<typeof computeSessionConflictMap> extends Map<string, infer V> ? V : never>,
): { hardCount: number; softCount: number } {
  const seenPairs = new Set<string>();
  let hardCount = 0;
  let softCount = 0;

  for (const session of sessions) {
    const conflicts = conflictMap.get(session.id) ?? [];
    for (const conflict of conflicts) {
      const pairKey =
        session.id < conflict.withSessionId
          ? `${session.id}|${conflict.withSessionId}`
          : `${conflict.withSessionId}|${session.id}`;
      if (seenPairs.has(pairKey)) {
        continue;
      }
      seenPairs.add(pairKey);
      if (conflict.kind === 'hard') {
        hardCount += 1;
      } else {
        softCount += 1;
      }
    }
  }

  return { hardCount, softCount };
}
