/** Campus identifier: 1 = Quận 10, 2 = Thủ Đức (Dĩ An). */
export type Campus = 1 | 2;

/** Session category label displayed on cards and grid blocks. */
export type SessionType = 'LT' | 'BT' | 'TN' | 'TT';

/** Color palette key assigned to each course for consistent visual distinction. */
export type CourseColorKey =
  | 'emerald'
  | 'sky'
  | 'rose'
  | 'violet'
  | 'amber'
  | 'teal'
  | 'indigo'
  | 'orange';

/** A single scheduled class meeting belonging to a class group. */
export interface Session {
  /** Unique identifier across the timetable. */
  id: string;
  courseCode: string;
  courseName: string;
  groupCode: string;
  /** Day of week: 2 (Mon) .. 7 (Sat), 8 (Sun). */
  dayOfWeek: number;
  /** Sorted 1-based class periods (e.g., [10, 11, 12]). */
  periods: number[];
  room: string;
  campus: Campus | null;
  type: SessionType;
  /** 1-based week numbers when this session meets. */
  weeks: number[];
  rawWeeks: string;
}

/** A selectable registration unit (single session or paired sessions that move together). */
export interface ClassGroup {
  id: string;
  courseCode: string;
  groupCode: string;
  enrolled: number;
  capacity: number;
  language: string;
  ltGroup: string;
  lecturer: string;
  btGroup: string;
  btLecturer: string;
  sessions: Session[];
  /** True when the group consists of 2 or more linked sessions. */
  isPaired: boolean;
}

/** A parsed university course containing its kept class groups. */
export interface Course {
  code: string;
  name: string;
  color: CourseColorKey;
  groups: ClassGroup[];
  /** Count of excluded CC/A class groups filtered out during parsing. */
  filteredOutCount: number;
}

/** Conflict severity: 'hard' = same period & overlapping week; 'soft' = same period & disjoint weeks. */
export type ConflictKind = 'hard' | 'soft';

/** Conflict descriptor between two sessions. */
export interface SessionConflict {
  withSessionId: string;
  withCourseCode: string;
  withGroupCode: string;
  kind: ConflictKind;
  overlappingPeriods: number[];
  overlappingWeeks: number[];
}

/** Summary of conflicts if a candidate class group were added to the active timetable. */
export interface GroupConflictSummary {
  hardConflicts: SessionConflict[];
  softConflicts: SessionConflict[];
  worstKind: ConflictKind | null;
}

/** Aggregated metrics displayed in the top stats bar. */
export interface ScheduleStats {
  selectedCourseCount: number;
  totalCourseCount: number;
  studyDaysCount: number;
  morningSessionCount: number;
  afternoonSessionCount: number;
  campusSwitchDays: number[];
  hardConflictCount: number;
  softConflictCount: number;
}

/** Built-in auto-scheduling optimization goals. */
export type SuggestionMode =
  | 'preferMorning'
  | 'zeroOverlap'
  | 'fewestDays'
  | 'sameCampusPerDay';

/** Result of running an auto-suggestion search across active courses. */
export interface SuggestionResult {
  mode: SuggestionMode;
  feasible: boolean;
  selection: Record<string, string>;
  studyDaysCount: number;
  afternoonSessionCount: number;
  softConflictCount: number;
  campusSwitchCount: number;
}

/** Output of parsing raw ĐKMH text. */
export interface ParseResult {
  courses: Course[];
  totalGroups: number;
  classACount: number;
  classCCCount: number;
  warnings: string[];
}

/** How pasted ĐKMH courses are applied to the current workspace. */
export type ImportMode = 'merge' | 'replace';

/** Toggle filters allowing users to hide A and/or CC class groups from the sidebar and suggestions. */
export interface ClassFilterState {
  excludeA: boolean;
  excludeCC: boolean;
}

/** Saved or auto-recorded snapshot of a timetable selection. */
export interface ScheduleHistoryEntry {
  id: string;
  label: string;
  createdAt: string;
  selectedGroupByCourse: Record<string, string>;
  summary: {
    selectedCourseCount: number;
    totalCourseCount: number;
    studyDaysCount: number;
    hardConflictCount: number;
    codes: string[];
  };
}

/** Layout metadata for rendering overlapping sessions side by side within a day column. */
export interface PositionedSession {
  session: Session;
  laneIndex: number;
  totalLanes: number;
}

/** Active drag operation originating either from the sidebar or a placed grid session. */
export type DragState =
  | { kind: 'sidebar-group'; group: ClassGroup }
  | { kind: 'grid-switch'; courseCode: string; sourceGroupId: string; sourceSessionId: string };
