import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_HISTORY_ENTRIES,
  MAX_UNDO_STEPS,
} from '../constants/scheduleConstants';
import {
  isClassAGroup,
  isClassCCGroup,
  mergeCourses,
  parseDkmhText,
} from '../parser/dkmhParser';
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
  ClassFilterState,
  ClassGroup,
  Course,
  DragState,
  GroupConflictSummary,
  ImportMode,
  ParseResult,
  ScheduleHistoryEntry,
  SuggestionMode,
} from '../types/schedule';
import {
  areSelectionsEqual,
  findGroupsByIds,
  formatSelectionCodesList,
  loadPersistedScheduleState,
  pruneHiddenSelections,
  pruneInvalidSelections,
  savePersistedScheduleState,
  type PersistedScheduleState,
} from './scheduleStorage';

/**
 * Manage courses, class A/CC visibility filters, selections, undo/redo stacks,
 * schedule history snapshots, drag/hover state, week filtering, and localStorage.
 */
export function useScheduleState() {
  const [initial] = useState<PersistedScheduleState>(() => loadPersistedScheduleState());
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [selectedGroupByCourse, setSelectedGroupByCourse] = useState<Record<string, string>>(
    initial.selectedGroupByCourse,
  );
  const [classFilters, setClassFilters] = useState<ClassFilterState>(initial.classFilters);
  const [historyEntries, setHistoryEntries] = useState<ScheduleHistoryEntry[]>(
    initial.historyEntries,
  );
  const [pastSelections, setPastSelections] = useState<Record<string, string>[]>([]);
  const [futureSelections, setFutureSelections] = useState<Record<string, string>[]>([]);

  const [weekFilter, setWeekFilter] = useState<number | null>(null);
  const [hoveredGroupKey, setHoveredGroupKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const pendingDragFrameRef = useRef<number | null>(null);

  useEffect(() => {
    savePersistedScheduleState({
      courses,
      selectedGroupByCourse,
      classFilters,
      historyEntries,
    });
  }, [courses, selectedGroupByCourse, classFilters, historyEntries]);

  const { classACount, classCCCount } = useMemo(() => {
    let countA = 0;
    let countCC = 0;
    for (const course of courses) {
      for (const group of course.groups) {
        if (isClassAGroup(group)) {
          countA += 1;
        }
        if (isClassCCGroup(group)) {
          countCC += 1;
        }
      }
    }
    return { classACount: countA, classCCCount: countCC };
  }, [courses]);

  const visibleCourses = useMemo(
    () =>
      courses.map((course) => ({
        ...course,
        groups: course.groups.filter((group) => {
          if (classFilters.excludeA && isClassAGroup(group)) {
            return false;
          }
          if (classFilters.excludeCC && isClassCCGroup(group)) {
            return false;
          }
          return true;
        }),
      })),
    [courses, classFilters],
  );

  const availableWeeks = useMemo(() => collectAvailableWeeks(visibleCourses), [visibleCourses]);

  const activeSessions = useMemo(
    () => getSelectedSessions(visibleCourses, selectedGroupByCourse, weekFilter),
    [visibleCourses, selectedGroupByCourse, weekFilter],
  );

  const allSelectedSessions = useMemo(
    () => getSelectedSessions(visibleCourses, selectedGroupByCourse, null),
    [visibleCourses, selectedGroupByCourse],
  );

  const activeConflictMap = useMemo(
    () => computeSessionConflictMap(activeSessions),
    [activeSessions],
  );

  const stats = useMemo(
    () => calculateScheduleStats(visibleCourses, selectedGroupByCourse, weekFilter),
    [visibleCourses, selectedGroupByCourse, weekFilter],
  );

  const suggestions = useMemo(() => generateQuickSuggestions(visibleCourses), [visibleCourses]);

  const candidateConflictsByGroupId = useMemo(() => {
    const map = new Map<string, GroupConflictSummary>();
    for (const course of visibleCourses) {
      for (const group of course.groups) {
        map.set(group.id, evaluateCandidateGroup(group, allSelectedSessions));
      }
    }
    return map;
  }, [visibleCourses, allSelectedSessions]);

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

  const clearDragState = useCallback(() => {
    cancelPendingDragFrame();
    setDragState(null);
  }, [cancelPendingDragFrame]);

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

  const commitSelection = useCallback((nextSelection: Record<string, string>) => {
    setSelectedGroupByCourse((prev) => {
      if (areSelectionsEqual(prev, nextSelection)) {
        return prev;
      }
      setPastSelections((stack) => [...stack.slice(-(MAX_UNDO_STEPS - 1)), prev]);
      setFutureSelections([]);
      return nextSelection;
    });
  }, []);

  const recordHistorySnapshot = useCallback(
    (selection: Record<string, string>, customLabel?: string) => {
      if (Object.keys(selection).length === 0) {
        return false;
      }

      const snapshotStats = calculateScheduleStats(visibleCourses, selection, null);
      const codes = formatSelectionCodesList(visibleCourses, selection);

      setHistoryEntries((prev) => {
        const latest = prev[0];
        if (!customLabel && latest && areSelectionsEqual(latest.selectedGroupByCourse, selection)) {
          return prev;
        }

        const label = customLabel?.trim() || `Phương án #${prev.length + 1}`;
        const entry: ScheduleHistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          label,
          createdAt: new Date().toISOString(),
          selectedGroupByCourse: { ...selection },
          summary: {
            selectedCourseCount: snapshotStats.selectedCourseCount,
            totalCourseCount: snapshotStats.totalCourseCount,
            studyDaysCount: snapshotStats.studyDaysCount,
            hardConflictCount: snapshotStats.hardConflictCount,
            codes,
          },
        };
        return [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES);
      });

      return true;
    },
    [visibleCourses],
  );

  const undo = useCallback(() => {
    setPastSelections((past) => {
      if (past.length === 0) {
        return past;
      }
      const previous = past[past.length - 1];
      setSelectedGroupByCourse((current) => {
        setFutureSelections((future) => [current, ...future.slice(0, MAX_UNDO_STEPS - 1)]);
        return previous;
      });
      return past.slice(0, -1);
    });
    clearDragState();
  }, [clearDragState]);

  const redo = useCallback(() => {
    setFutureSelections((future) => {
      if (future.length === 0) {
        return future;
      }
      const next = future[0];
      setSelectedGroupByCourse((current) => {
        setPastSelections((past) => [...past.slice(-(MAX_UNDO_STEPS - 1)), current]);
        return next;
      });
      return future.slice(1);
    });
    clearDragState();
  }, [clearDragState]);

  const toggleExcludeA = useCallback(() => {
    setClassFilters((prev) => {
      const nextExcludeA = !prev.excludeA;
      if (nextExcludeA) {
        setSelectedGroupByCourse((sel) =>
          pruneHiddenSelections(sel, courses, nextExcludeA, prev.excludeCC),
        );
      }
      return { ...prev, excludeA: nextExcludeA };
    });
    clearDragState();
  }, [courses, clearDragState]);

  const toggleExcludeCC = useCallback(() => {
    setClassFilters((prev) => {
      const nextExcludeCC = !prev.excludeCC;
      if (nextExcludeCC) {
        setSelectedGroupByCourse((sel) =>
          pruneHiddenSelections(sel, courses, prev.excludeA, nextExcludeCC),
        );
      }
      return { ...prev, excludeCC: nextExcludeCC };
    });
    clearDragState();
  }, [courses, clearDragState]);

  const selectGroup = useCallback(
    (courseCode: string, groupId: string) => {
      commitSelection({ ...selectedGroupByCourse, [courseCode]: groupId });
      clearDragState();
    },
    [selectedGroupByCourse, commitSelection, clearDragState],
  );

  const toggleGroup = useCallback(
    (courseCode: string, groupId: string) => {
      if (selectedGroupByCourse[courseCode] === groupId) {
        const next = { ...selectedGroupByCourse };
        delete next[courseCode];
        commitSelection(next);
      } else {
        commitSelection({ ...selectedGroupByCourse, [courseCode]: groupId });
      }
      clearDragState();
    },
    [selectedGroupByCourse, commitSelection, clearDragState],
  );

  const deselectCourse = useCallback(
    (courseCode: string) => {
      if (!(courseCode in selectedGroupByCourse)) {
        return;
      }
      const next = { ...selectedGroupByCourse };
      delete next[courseCode];
      commitSelection(next);
      clearDragState();
    },
    [selectedGroupByCourse, commitSelection, clearDragState],
  );

  const removeCourse = useCallback(
    (courseCode: string) => {
      setCourses((prev) => prev.filter((course) => course.code !== courseCode));
      if (courseCode in selectedGroupByCourse) {
        const next = { ...selectedGroupByCourse };
        delete next[courseCode];
        commitSelection(next);
      }
      clearDragState();
    },
    [selectedGroupByCourse, commitSelection, clearDragState],
  );

  const clearSelection = useCallback(() => {
    if (Object.keys(selectedGroupByCourse).length > 0) {
      recordHistorySnapshot(selectedGroupByCourse);
    }
    commitSelection({});
    clearDragState();
  }, [selectedGroupByCourse, recordHistorySnapshot, commitSelection, clearDragState]);

  const applySuggestion = useCallback(
    (mode: SuggestionMode) => {
      const suggestion = suggestions[mode];
      if (!suggestion.feasible) {
        return;
      }
      if (
        Object.keys(selectedGroupByCourse).length > 0 &&
        !areSelectionsEqual(selectedGroupByCourse, suggestion.selection)
      ) {
        recordHistorySnapshot(selectedGroupByCourse);
      }
      commitSelection(suggestion.selection);
      clearDragState();
    },
    [suggestions, selectedGroupByCourse, recordHistorySnapshot, commitSelection, clearDragState],
  );

  const saveCurrentToHistory = useCallback(
    (label?: string) => recordHistorySnapshot(selectedGroupByCourse, label),
    [selectedGroupByCourse, recordHistorySnapshot],
  );

  const restoreHistoryEntry = useCallback(
    (entryId: string) => {
      const entry = historyEntries.find((item) => item.id === entryId);
      if (!entry) {
        return;
      }
      const validSelection = pruneInvalidSelections(entry.selectedGroupByCourse, courses);
      const restoredGroups = findGroupsByIds(courses, Object.values(validSelection));
      setClassFilters((prev) => ({
        excludeA: restoredGroups.some(isClassAGroup) ? false : prev.excludeA,
        excludeCC: restoredGroups.some(isClassCCGroup) ? false : prev.excludeCC,
      }));
      commitSelection(validSelection);
      clearDragState();
    },
    [historyEntries, courses, commitSelection, clearDragState],
  );

  const deleteHistoryEntry = useCallback((entryId: string) => {
    setHistoryEntries((prev) => prev.filter((item) => item.id !== entryId));
  }, []);

  const clearHistory = useCallback(() => {
    setHistoryEntries([]);
  }, []);

  const importDkmhText = useCallback(
    (rawText: string, mode: ImportMode): ParseResult => {
      const parsed = parseDkmhText(rawText, mode === 'merge' ? courses.length : 0);
      if (parsed.courses.length === 0) {
        return parsed;
      }

      if (mode === 'replace') {
        setCourses(parsed.courses);
        setSelectedGroupByCourse({});
        setPastSelections([]);
        setFutureSelections([]);
        setWeekFilter(null);
      } else {
        const merged = mergeCourses(courses, parsed.courses);
        setCourses(merged);
        setSelectedGroupByCourse((prev) => pruneInvalidSelections(prev, merged));
      }

      return parsed;
    },
    [courses],
  );

  const formatSelectedCodes = useCallback(
    () => formatSelectionCodesList(visibleCourses, selectedGroupByCourse).join('\n'),
    [visibleCourses, selectedGroupByCourse],
  );

  return {
    courses: visibleCourses,
    rawCourseCount: courses.length,
    selectedGroupByCourse,
    classFilters,
    classACount,
    classCCCount,
    toggleExcludeA,
    toggleExcludeCC,
    weekFilter,
    setWeekFilter,
    availableWeeks,
    activeSessions,
    allSelectedSessions,
    activeConflictMap,
    candidateConflictsByGroupId,
    stats,
    suggestions,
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
    canUndo: pastSelections.length > 0,
    canRedo: futureSelections.length > 0,
    undo,
    redo,
    historyEntries,
    saveCurrentToHistory,
    restoreHistoryEntry,
    deleteHistoryEntry,
    clearHistory,
    importDkmhText,
    formatSelectedCodes,
  };
}
