import type {
  ClassGroup,
  ConflictKind,
  Course,
  GroupConflictSummary,
  PositionedSession,
  Session,
  SessionConflict,
} from '../types/schedule';

/**
 * Detect whether two sessions from different courses overlap in day and period,
 * distinguishing hard conflicts (overlapping weeks) from soft conflicts (disjoint weeks).
 */
export function detectSessionOverlap(a: Session, b: Session): SessionConflict | null {
  if (a.courseCode === b.courseCode || a.dayOfWeek !== b.dayOfWeek) {
    return null;
  }

  const overlappingPeriods = intersectSorted(a.periods, b.periods);
  if (overlappingPeriods.length === 0) {
    return null;
  }

  const overlappingWeeks = intersectSorted(a.weeks, b.weeks);
  const kind: ConflictKind =
    overlappingWeeks.length > 0 || (a.weeks.length === 0 && b.weeks.length === 0)
      ? 'hard'
      : 'soft';

  return {
    withSessionId: b.id,
    withCourseCode: b.courseCode,
    withGroupCode: b.groupCode,
    kind,
    overlappingPeriods,
    overlappingWeeks,
  };
}

/**
 * Filter sessions to those active in a specific week (or all sessions if weekFilter is null).
 */
export function filterSessionsByWeek(sessions: Session[], weekFilter: number | null): Session[] {
  if (weekFilter === null) {
    return sessions;
  }
  return sessions.filter((session) => session.weeks.includes(weekFilter));
}

/**
 * Build a map from session id to all its active conflicts.
 */
export function computeSessionConflictMap(
  sessions: Session[],
): Map<string, SessionConflict[]> {
  const conflictMap = new Map<string, SessionConflict[]>();

  for (const session of sessions) {
    conflictMap.set(session.id, []);
  }

  for (let i = 0; i < sessions.length; i += 1) {
    for (let j = i + 1; j < sessions.length; j += 1) {
      const a = sessions[i];
      const b = sessions[j];
      const overlapAB = detectSessionOverlap(a, b);
      if (!overlapAB) {
        continue;
      }

      conflictMap.get(a.id)?.push(overlapAB);
      conflictMap.get(b.id)?.push({
        withSessionId: a.id,
        withCourseCode: a.courseCode,
        withGroupCode: a.groupCode,
        kind: overlapAB.kind,
        overlappingPeriods: overlapAB.overlappingPeriods,
        overlappingWeeks: overlapAB.overlappingWeeks,
      });
    }
  }

  return conflictMap;
}

/**
 * Evaluate conflicts if a candidate class group were placed alongside currently selected sessions
 * of other courses.
 */
export function evaluateCandidateGroup(
  candidate: ClassGroup,
  selectedSessions: Session[],
): GroupConflictSummary {
  const hardConflicts: SessionConflict[] = [];
  const softConflicts: SessionConflict[] = [];

  for (const candidateSession of candidate.sessions) {
    for (const existingSession of selectedSessions) {
      const overlap = detectSessionOverlap(candidateSession, existingSession);
      if (!overlap) {
        continue;
      }
      if (overlap.kind === 'hard') {
        hardConflicts.push(overlap);
      } else {
        softConflicts.push(overlap);
      }
    }
  }

  let worstKind: ConflictKind | null = null;
  if (hardConflicts.length > 0) {
    worstKind = 'hard';
  } else if (softConflicts.length > 0) {
    worstKind = 'soft';
  }

  return { hardConflicts, softConflicts, worstKind };
}

/**
 * Compute side-by-side horizontal lane assignments for sessions occurring on the same day
 * so overlapping period blocks never cover each other visually.
 */
export function layoutDaySessions(daySessions: Session[]): PositionedSession[] {
  if (daySessions.length === 0) {
    return [];
  }

  const sorted = [...daySessions].sort((a, b) => {
    const startDiff = a.periods[0] - b.periods[0];
    if (startDiff !== 0) {
      return startDiff;
    }
    return a.periods[a.periods.length - 1] - b.periods[b.periods.length - 1];
  });

  const clusters = clusterOverlappingSessions(sorted);
  const positioned: PositionedSession[] = [];

  for (const cluster of clusters) {
    const laneEndPeriods: number[] = [];
    const clusterItems: { session: Session; laneIndex: number }[] = [];

    for (const session of cluster) {
      const startPeriod = session.periods[0];
      const endPeriod = session.periods[session.periods.length - 1];

      let assignedLane = laneEndPeriods.findIndex((lastEnd) => lastEnd < startPeriod);
      if (assignedLane === -1) {
        assignedLane = laneEndPeriods.length;
        laneEndPeriods.push(endPeriod);
      } else {
        laneEndPeriods[assignedLane] = endPeriod;
      }

      clusterItems.push({ session, laneIndex: assignedLane });
    }

    const totalLanes = Math.max(1, laneEndPeriods.length);
    for (const item of clusterItems) {
      positioned.push({
        session: item.session,
        laneIndex: item.laneIndex,
        totalLanes,
      });
    }
  }

  return positioned;
}

function clusterOverlappingSessions(sortedSessions: Session[]): Session[][] {
  const clusters: Session[][] = [];
  let currentCluster: Session[] = [];
  let currentMaxEnd = -1;

  for (const session of sortedSessions) {
    const start = session.periods[0];
    const end = session.periods[session.periods.length - 1];

    if (currentCluster.length === 0 || start <= currentMaxEnd) {
      currentCluster.push(session);
      currentMaxEnd = Math.max(currentMaxEnd, end);
    } else {
      clusters.push(currentCluster);
      currentCluster = [session];
      currentMaxEnd = end;
    }
  }

  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  return clusters;
}

function intersectSorted(a: number[], b: number[]): number[] {
  const setB = new Set(b);
  return a.filter((value) => setB.has(value));
}

/**
 * Return all alternative schedulable class groups for a given course, excluding the active one.
 */
export function getAlternativeGroupsForCourse(
  courses: Course[],
  courseCode: string,
  excludeGroupId: string,
): ClassGroup[] {
  const course = courses.find((item) => item.code === courseCode);
  if (!course) {
    return [];
  }
  return course.groups.filter(
    (group) => group.id !== excludeGroupId && group.sessions.length > 0,
  );
}
