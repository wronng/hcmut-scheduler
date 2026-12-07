import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOCAL_STORAGE_KEY } from '../constants/scheduleConstants';
import { SAMPLE_DKMH_TEXT } from '../data/sampleDkmhData';
import { mergeCourses, parseDkmhText } from '../parser/dkmhParser';
import { generateQuickSuggestions } from '../scheduler/autoScheduler';
import {
  computeSessionConflictMap,
  evaluateCandidateGroup,
} from '../scheduler/conflictEngine';
import {
  calculateScheduleStats,
  collectAvailableWeeks,
  getSelectedSessions,
} from '../scheduler/statsCalculator';
import type {
  ClassGroup,
  Course,
  DragState,
  GroupConflictSummary,
  ImportMode,
  ParseResult,
  SuggestionMode,
} from '../types/schedule';

interface PersistedScheduleState {
  courses: Course[];
  selectedGroupByCourse: Record<string, string>;
}

function loadInitialState(): PersistedScheduleState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedScheduleState>;
      if (Array.isArray(parsed.courses) && parsed.courses.length > 0) {
        return {
          courses: parsed.courses,
          selectedGroupByCourse: parsed.selectedGroupByCourse ?? {},
        };
      }
    }
  } catch {
    // Fall back to sample dataset when localStorage is unavailable or corrupted.
  }

  const sampleResult = parseDkmhText(SAMPLE_DKMH_TEXT);
  const suggestions = generateQuickSuggestions(sampleResult.courses);
  const initialSelection = suggestions.preferMorning.feasible
    ? suggestions.preferMorning.selection
    : {};

  return {
    courses: sampleResult.courses,
    selectedGroupByCourse: initialSelection,
  };
}

/**
 * Manage courses, selected class groups, drag/hover state, week filtering,
 * localStorage persistence, and derived conflict/suggestion calculations.
 */
export function useScheduleState() {
  const [initial] = useState<PersistedScheduleState>(() => loadInitialState());
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [selectedGroupByCourse, setSelectedGroupByCourse] = useState<Record<string, string>>(
    initial.selectedGroupByCourse,
  );
  const [weekFilter, setWeekFilter] = useState<number | null>(null);
  const [hoveredGroupKey, setHoveredGroupKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const pendingDragFrameRef = useRef<number | null>(null);

  const cancelPendingDragFrame = useCallback(() => {
    if (pendingDragFrameRef.current !== null) {
      window.cancelAnimationFrame(pendingDragFrameRef.current);
      pendingDragFrameRef.current = null;
    }
  }, []);

  const scheduleDragState = useCallback(
    (nextState: DragState) => {
      cancelPendingDragFrame();
      pendingDragFrameRef.current = window.requestAnimationFrame(() => {
        pendingDragFrameRef.current = null;
        setDragState(nextState);
      });
    },
    [cancelPendingDragFrame],
  );

  useEffect(() => {
    try {
      const payload: PersistedScheduleState = { courses, selectedGroupByCourse };
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors gracefully.
    }
  }, [courses, selectedGroupByCourse]);

  const availableWeeks = useMemo(() => collectAvailableWeeks(courses), [courses]);

  const activeSessions = useMemo(
    () => getSelectedSessions(courses, selectedGroupByCourse, weekFilter),
    [courses, selectedGroupByCourse, weekFilter],
  );

  const allSelectedSessions = useMemo(
    () => getSelectedSessions(courses, selectedGroupByCourse, null),
    [courses, selectedGroupByCourse],
  );

  const activeConflictMap = useMemo(
    () => computeSessionConflictMap(activeSessions),
    [activeSessions],
  );

  const stats = useMemo(
    () => calculateScheduleStats(courses, selectedGroupByCourse, weekFilter),
    [courses, selectedGroupByCourse, weekFilter],
  );

  const suggestions = useMemo(() => generateQuickSuggestions(courses), [courses]);

  const totalFilteredOut = useMemo(
    () => courses.reduce((sum, course) => sum + course.filteredOutCount, 0),
    [courses],
  );

  const candidateConflictsByGroupId = useMemo(() => {
    const map = new Map<string, GroupConflictSummary>();
    for (const course of courses) {
      for (const group of course.groups) {
        map.set(group.id, evaluateCandidateGroup(group, allSelectedSessions));
      }
    }
    return map;
  }, [courses, allSelectedSessions]);

  const startSidebarDrag = useCallback(
    (group: ClassGroup) => {
      scheduleDragState({ kind: 'sidebar-group', group });
    },
    [scheduleDragState],
  );

  const startGridDrag = useCallback(
    (courseCode: string, sourceGroupId: string, sourceSessionId: string) => {
      scheduleDragState({
        kind: 'grid-switch',
        courseCode,
        sourceGroupId,
        sourceSessionId,
      });
    },
    [scheduleDragState],
  );

  const clearDragState = useCallback(() => {
    cancelPendingDragFrame();
    setDragState(null);
  }, [cancelPendingDragFrame]);

  const selectGroup = useCallback(
    (courseCode: string, groupId: string) => {
      setSelectedGroupByCourse((prev) => ({
        ...prev,
        [courseCode]: groupId,
      }));
      clearDragState();
    },
    [clearDragState],
  );

  const toggleGroup = useCallback(
    (courseCode: string, groupId: string) => {
      setSelectedGroupByCourse((prev) => {
        if (prev[courseCode] === groupId) {
          const next = { ...prev };
          delete next[courseCode];
          return next;
        }
        return {
          ...prev,
          [courseCode]: groupId,
        };
      });
      clearDragState();
    },
    [clearDragState],
  );

  const deselectCourse = useCallback(
    (courseCode: string) => {
      setSelectedGroupByCourse((prev) => {
        if (!(courseCode in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[courseCode];
        return next;
      });
      clearDragState();
    },
    [clearDragState],
  );

  const removeCourse = useCallback(
    (courseCode: string) => {
      setCourses((prev) => prev.filter((course) => course.code !== courseCode));
      setSelectedGroupByCourse((prev) => {
        if (!(courseCode in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[courseCode];
        return next;
      });
      clearDragState();
    },
    [clearDragState],
  );

  const clearSelection = useCallback(() => {
    setSelectedGroupByCourse({});
    clearDragState();
  }, [clearDragState]);

  const applySuggestion = useCallback(
    (mode: SuggestionMode) => {
      const suggestion = suggestions[mode];
      if (suggestion.feasible) {
        setSelectedGroupByCourse(suggestion.selection);
      }
      clearDragState();
    },
    [suggestions, clearDragState],
  );

  const importDkmhText = useCallback(
    (rawText: string, mode: ImportMode): ParseResult => {
      const parsed = parseDkmhText(rawText, mode === 'merge' ? courses.length : 0);
      if (parsed.courses.length === 0) {
        return parsed;
      }

      if (mode === 'replace') {
        setCourses(parsed.courses);
        setSelectedGroupByCourse({});
        setWeekFilter(null);
      } else {
        setCourses((prev) => mergeCourses(prev, parsed.courses));
        setSelectedGroupByCourse((prev) => pruneInvalidSelections(prev, parsed.courses));
      }

      return parsed;
    },
    [courses.length],
  );

  const resetToSample = useCallback(() => {
    const sampleResult = parseDkmhText(SAMPLE_DKMH_TEXT);
    const sampleSuggestions = generateQuickSuggestions(sampleResult.courses);
    setCourses(sampleResult.courses);
    setSelectedGroupByCourse(
      sampleSuggestions.preferMorning.feasible ? sampleSuggestions.preferMorning.selection : {},
    );
    setWeekFilter(null);
  }, []);

  const formatSelectedCodes = useCallback((): string => {
    const lines: string[] = [];
    for (const course of courses) {
      const groupId = selectedGroupByCourse[course.code];
      if (!groupId) {
        continue;
      }
      const group = course.groups.find((item) => item.id === groupId);
      if (group) {
        lines.push(`${course.code}: ${group.groupCode}`);
      }
    }
    return lines.join('\n');
  }, [courses, selectedGroupByCourse]);

  return {
    courses,
    selectedGroupByCourse,
    weekFilter,
    setWeekFilter,
    availableWeeks,
    activeSessions,
    allSelectedSessions,
    activeConflictMap,
    candidateConflictsByGroupId,
    stats,
    suggestions,
    totalFilteredOut,
    hoveredGroupKey,
    setHoveredGroupKey,
    dragState,
    startSidebarDrag,
    startGridDrag,
    clearDragState,
    selectGroup,
    toggleGroup,
    deselectCourse,
    removeCourse,
    clearSelection,
    applySuggestion,
    importDkmhText,
    resetToSample,
    formatSelectedCodes,
  };
}

function pruneInvalidSelections(
  currentSelection: Record<string, string>,
  updatedCourses: Course[],
): Record<string, string> {
  const next = { ...currentSelection };
  for (const course of updatedCourses) {
    const chosenId = next[course.code];
    if (chosenId && !course.groups.some((group) => group.id === chosenId)) {
      delete next[course.code];
    }
  }
  return next;
}
