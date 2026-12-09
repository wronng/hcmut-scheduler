import { LOCAL_STORAGE_KEY } from '../constants/scheduleConstants';
import { isClassAGroup, isClassCCGroup } from '../parser/dkmhParser';
import type {
  ClassFilterState,
  ClassGroup,
  Course,
  ScheduleHistoryEntry,
} from '../types/schedule';

export interface PersistedScheduleState {
  courses: Course[];
  selectedGroupByCourse: Record<string, string>;
  classFilters: ClassFilterState;
  historyEntries: ScheduleHistoryEntry[];
}

/** Load persisted schedule state from localStorage, falling back to an empty workspace. */
export function loadPersistedScheduleState(): PersistedScheduleState {
  const emptyState: PersistedScheduleState = {
    courses: [],
    selectedGroupByCourse: {},
    classFilters: { excludeA: false, excludeCC: false },
    historyEntries: [],
  };

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return emptyState;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedScheduleState>;
    return {
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      selectedGroupByCourse: parsed.selectedGroupByCourse ?? {},
      classFilters: {
        excludeA: Boolean(parsed.classFilters?.excludeA),
        excludeCC: Boolean(parsed.classFilters?.excludeCC),
      },
      historyEntries: Array.isArray(parsed.historyEntries) ? parsed.historyEntries : [],
    };
  } catch {
    return emptyState;
  }
}

/** Save schedule state into localStorage, ignoring quota or private-mode errors. */
export function savePersistedScheduleState(state: PersistedScheduleState): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function areSelectionsEqual(a: Record<string, string>, b: Record<string, string>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  return keysA.every((key) => a[key] === b[key]);
}

export function pruneInvalidSelections(
  currentSelection: Record<string, string>,
  updatedCourses: Course[],
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [courseCode, groupId] of Object.entries(currentSelection)) {
    const course = updatedCourses.find((item) => item.code === courseCode);
    if (course?.groups.some((group) => group.id === groupId)) {
      next[courseCode] = groupId;
    }
  }
  return next;
}

export function pruneHiddenSelections(
  currentSelection: Record<string, string>,
  allCourses: Course[],
  excludeA: boolean,
  excludeCC: boolean,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [courseCode, groupId] of Object.entries(currentSelection)) {
    const course = allCourses.find((item) => item.code === courseCode);
    const group = course?.groups.find((item) => item.id === groupId);
    if (!group) {
      continue;
    }
    if (excludeA && isClassAGroup(group)) {
      continue;
    }
    if (excludeCC && isClassCCGroup(group)) {
      continue;
    }
    next[courseCode] = groupId;
  }
  return next;
}

export function findGroupsByIds(allCourses: Course[], ids: string[]): ClassGroup[] {
  const idSet = new Set(ids);
  const matched: ClassGroup[] = [];
  for (const course of allCourses) {
    for (const group of course.groups) {
      if (idSet.has(group.id)) {
        matched.push(group);
      }
    }
  }
  return matched;
}

export function formatSelectionCodesList(
  courses: Course[],
  selection: Record<string, string>,
): string[] {
  const lines: string[] = [];
  for (const course of courses) {
    const groupId = selection[course.code];
    if (!groupId) {
      continue;
    }
    const group = course.groups.find((item) => item.id === groupId);
    if (group) {
      lines.push(`${course.code}: ${group.groupCode}`);
    }
  }
  return lines;
}
