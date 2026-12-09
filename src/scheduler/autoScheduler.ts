import {
  AUTO_SCHEDULER_MAX_NODES,
  MORNING_LAST_PERIOD,
} from '../constants/scheduleConstants';
import type {
  ClassGroup,
  Course,
  Session,
  SuggestionMode,
  SuggestionResult,
} from '../types/schedule';
import { detectSessionOverlap } from './conflictEngine';
import { findCampusSwitchDays } from './statsCalculator';

interface ScheduleMetrics {
  studyDaysCount: number;
  afternoonSessionCount: number;
  softConflictCount: number;
  campusSwitchCount: number;
}

interface SearchState {
  courses: Course[];
  selectedGroups: ClassGroup[];
  selectedSessions: Session[];
  nodesVisited: number;
  bestByMode: Record<SuggestionMode, { selection: Record<string, string>; metrics: ScheduleMetrics } | null>;
}

/**
 * Compute optimal conflict-free schedule suggestions for all 3 quick modes
 * ('preferMorning', 'zeroOverlap', 'fewestDays') using bounded backtracking.
 */
export function generateQuickSuggestions(
  courses: Course[],
): Record<SuggestionMode, SuggestionResult> {
  const schedulableCourses = courses
    .filter((course) => course.groups.some((group) => group.sessions.length > 0))
    .sort((a, b) => a.groups.length - b.groups.length);

  if (schedulableCourses.length === 0) {
    return buildEmptySuggestions();
  }

  const state: SearchState = {
    courses: schedulableCourses,
    selectedGroups: [],
    selectedSessions: [],
    nodesVisited: 0,
    bestByMode: {
      preferMorning: null,
      zeroOverlap: null,
      fewestDays: null,
      sameCampusPerDay: null,
    },
  };

  searchSchedules(state, 0);

  return {
    preferMorning: formatResult('preferMorning', state.bestByMode.preferMorning),
    zeroOverlap: formatResult('zeroOverlap', state.bestByMode.zeroOverlap),
    fewestDays: formatResult('fewestDays', state.bestByMode.fewestDays),
    sameCampusPerDay: formatResult('sameCampusPerDay', state.bestByMode.sameCampusPerDay),
  };
}

function searchSchedules(state: SearchState, courseIndex: number): void {
  if (state.nodesVisited >= AUTO_SCHEDULER_MAX_NODES) {
    return;
  }
  state.nodesVisited += 1;

  if (courseIndex === state.courses.length) {
    recordCandidateSolution(state);
    return;
  }

  const course = state.courses[courseIndex];
  for (const group of course.groups) {
    if (group.sessions.length === 0) {
      continue;
    }
    if (hasHardConflictWith(group.sessions, state.selectedSessions)) {
      continue;
    }

    state.selectedGroups.push(group);
    state.selectedSessions.push(...group.sessions);
    searchSchedules(state, courseIndex + 1);
    state.selectedSessions.length -= group.sessions.length;
    state.selectedGroups.pop();
  }
}

function hasHardConflictWith(candidateSessions: Session[], existingSessions: Session[]): boolean {
  for (const candidate of candidateSessions) {
    for (const existing of existingSessions) {
      const overlap = detectSessionOverlap(candidate, existing);
      if (overlap?.kind === 'hard') {
        return true;
      }
    }
  }
  return false;
}

function recordCandidateSolution(state: SearchState): void {
  const metrics = evaluateSolutionMetrics(state.selectedSessions);
  const selection: Record<string, string> = {};
  for (const group of state.selectedGroups) {
    selection[group.courseCode] = group.id;
  }

  const modes: SuggestionMode[] = [
    'preferMorning',
    'zeroOverlap',
    'fewestDays',
    'sameCampusPerDay',
  ];
  for (const mode of modes) {
    const currentBest = state.bestByMode[mode];
    if (!currentBest || isBetterForMode(mode, metrics, currentBest.metrics)) {
      state.bestByMode[mode] = { selection, metrics };
    }
  }
}

function evaluateSolutionMetrics(sessions: Session[]): ScheduleMetrics {
  const studyDays = new Set<number>();
  let afternoonSessionCount = 0;

  for (const session of sessions) {
    studyDays.add(session.dayOfWeek);
    if (session.periods[0] > MORNING_LAST_PERIOD) {
      afternoonSessionCount += 1;
    }
  }

  const campusSwitchCount = findCampusSwitchDays(sessions).length;

  let softConflictCount = 0;
  for (let i = 0; i < sessions.length; i += 1) {
    for (let j = i + 1; j < sessions.length; j += 1) {
      const overlap = detectSessionOverlap(sessions[i], sessions[j]);
      if (overlap?.kind === 'soft') {
        softConflictCount += 1;
      }
    }
  }

  return {
    studyDaysCount: studyDays.size,
    afternoonSessionCount,
    softConflictCount,
    campusSwitchCount,
  };
}

function isBetterForMode(
  mode: SuggestionMode,
  candidate: ScheduleMetrics,
  incumbent: ScheduleMetrics,
): boolean {
  const candidateTuple = scoreTupleForMode(mode, candidate);
  const incumbentTuple = scoreTupleForMode(mode, incumbent);

  for (let index = 0; index < candidateTuple.length; index += 1) {
    if (candidateTuple[index] !== incumbentTuple[index]) {
      return candidateTuple[index] < incumbentTuple[index];
    }
  }

  return false;
}

function scoreTupleForMode(mode: SuggestionMode, metrics: ScheduleMetrics): number[] {
  switch (mode) {
    case 'preferMorning':
      return [
        metrics.afternoonSessionCount,
        metrics.softConflictCount,
        metrics.campusSwitchCount,
        metrics.studyDaysCount,
      ];
    case 'zeroOverlap':
      return [
        metrics.softConflictCount,
        metrics.campusSwitchCount,
        metrics.studyDaysCount,
        metrics.afternoonSessionCount,
      ];
    case 'fewestDays':
      return [
        metrics.studyDaysCount,
        metrics.campusSwitchCount,
        metrics.softConflictCount,
        metrics.afternoonSessionCount,
      ];
    case 'sameCampusPerDay':
      return [
        metrics.campusSwitchCount,
        metrics.softConflictCount,
        metrics.studyDaysCount,
        metrics.afternoonSessionCount,
      ];
  }
}

function formatResult(
  mode: SuggestionMode,
  best: { selection: Record<string, string>; metrics: ScheduleMetrics } | null,
): SuggestionResult {
  if (!best) {
    return {
      mode,
      feasible: false,
      selection: {},
      studyDaysCount: 0,
      afternoonSessionCount: 0,
      softConflictCount: 0,
      campusSwitchCount: 0,
    };
  }

  return {
    mode,
    feasible: true,
    selection: best.selection,
    studyDaysCount: best.metrics.studyDaysCount,
    afternoonSessionCount: best.metrics.afternoonSessionCount,
    softConflictCount: best.metrics.softConflictCount,
    campusSwitchCount: best.metrics.campusSwitchCount,
  };
}

function buildEmptySuggestions(): Record<SuggestionMode, SuggestionResult> {
  return {
    preferMorning: formatResult('preferMorning', null),
    zeroOverlap: formatResult('zeroOverlap', null),
    fewestDays: formatResult('fewestDays', null),
    sameCampusPerDay: formatResult('sameCampusPerDay', null),
  };
}
