import { useMemo, useState } from 'react';
import {
  ABSOLUTE_MAX_PERIOD,
  ABSOLUTE_MIN_PERIOD,
  ALL_DAYS_ORDER,
  DAY_LABELS,
  DEFAULT_MAX_PERIOD,
  DEFAULT_MIN_PERIOD,
  DEFAULT_WEEKDAYS,
  MORNING_LAST_PERIOD,
  PERIOD_ROW_HEIGHT_PX,
  PERIOD_TIME_RANGES,
} from '../constants/scheduleConstants';
import {
  evaluateCandidateGroup,
  getAlternativeGroupsForCourse,
  layoutDaySessions,
} from '../scheduler/conflictEngine';
import type {
  ClassGroup,
  Course,
  CourseColorKey,
  DragState,
  GroupConflictSummary,
  PositionedSession,
  Session,
  SessionConflict,
} from '../types/schedule';
import {
  DragPreviewBlock,
  SessionGridBlock,
  SwitchTargetBlock,
} from './TimetableBlocks';

interface TimetableGridProps {
  courses: Course[];
  activeSessions: Session[];
  allSelectedSessions: Session[];
  activeConflictMap: Map<string, SessionConflict[]>;
  hoveredGroupKey: string | null;
  dragState: DragState | null;
  onHoverGroup: (groupKey: string | null) => void;
  onStartGridDrag: (courseCode: string, sourceGroupId: string, sourceSessionId: string) => void;
  onEndGridDrag: () => void;
  onDropGroup: (group: ClassGroup) => void;
  onDeselectCourse: (courseCode: string) => void;
}

/**
 * Interactive weekly timetable grid supporting sidebar drag-and-drop, in-grid
 * drag-to-switch across alternative groups of the same course, side-by-side
 * conflict lanes, linked-pair hover highlights, and week legends.
 */
export function TimetableGrid({
  courses,
  activeSessions,
  allSelectedSessions,
  activeConflictMap,
  hoveredGroupKey,
  dragState,
  onHoverGroup,
  onStartGridDrag,
  onEndGridDrag,
  onDropGroup,
  onDeselectCourse,
}: TimetableGridProps) {
  const [isDragOverGrid, setIsDragOverGrid] = useState(false);
  const [hoveredTargetGroupId, setHoveredTargetGroupId] = useState<string | null>(null);

  const { courseColorMap, pairedGroupIds, multiGroupCourses } = useMemo(() => {
    const colorMap = new Map<string, CourseColorKey>();
    const pairedIds = new Set<string>();
    const multiCourses = new Set<string>();

    for (const course of courses) {
      colorMap.set(course.code, course.color);
      if (course.groups.filter((group) => group.sessions.length > 0).length > 1) {
        multiCourses.add(course.code);
      }
      for (const group of course.groups) {
        if (group.isPaired) {
          pairedIds.add(group.id);
        }
      }
    }

    return {
      courseColorMap: colorMap,
      pairedGroupIds: pairedIds,
      multiGroupCourses: multiCourses,
    };
  }, [courses]);

  const sidebarDragGroup = dragState?.kind === 'sidebar-group' ? dragState.group : null;

  const alternativeGroups = useMemo(() => {
    if (dragState?.kind !== 'grid-switch') {
      return [];
    }
    return getAlternativeGroupsForCourse(courses, dragState.courseCode, dragState.sourceGroupId);
  }, [courses, dragState]);

  const alternativePreviewSessions = useMemo(
    () => alternativeGroups.flatMap((group) => group.sessions),
    [alternativeGroups],
  );

  const alternativeGroupBySessionId = useMemo(() => {
    const map = new Map<string, ClassGroup>();
    for (const group of alternativeGroups) {
      for (const session of group.sessions) {
        map.set(session.id, group);
      }
    }
    return map;
  }, [alternativeGroups]);

  const alternativeConflictByGroupId = useMemo(() => {
    const map = new Map<string, GroupConflictSummary>();
    for (const group of alternativeGroups) {
      map.set(group.id, evaluateCandidateGroup(group, allSelectedSessions));
    }
    return map;
  }, [alternativeGroups, allSelectedSessions]);

  const transientSessions = useMemo(() => {
    if (sidebarDragGroup) {
      return sidebarDragGroup.sessions;
    }
    return alternativePreviewSessions;
  }, [sidebarDragGroup, alternativePreviewSessions]);

  const visibleDays = useMemo(() => {
    const days = new Set<number>(DEFAULT_WEEKDAYS);
    for (const session of activeSessions) {
      days.add(session.dayOfWeek);
    }
    for (const session of transientSessions) {
      days.add(session.dayOfWeek);
    }
    return ALL_DAYS_ORDER.filter((day) => days.has(day));
  }, [activeSessions, transientSessions]);

  const { minPeriod, maxPeriod } = useMemo(() => {
    let min = DEFAULT_MIN_PERIOD;
    let max = DEFAULT_MAX_PERIOD;
    const combined = [...activeSessions, ...transientSessions];

    for (const session of combined) {
      if (session.periods.length === 0) {
        continue;
      }
      min = Math.min(min, session.periods[0]);
      max = Math.max(max, session.periods[session.periods.length - 1]);
    }

    return {
      minPeriod: Math.max(ABSOLUTE_MIN_PERIOD, min),
      maxPeriod: Math.min(ABSOLUTE_MAX_PERIOD, max),
    };
  }, [activeSessions, transientSessions]);

  const periods = useMemo(() => {
    const list: number[] = [];
    for (let period = minPeriod; period <= maxPeriod; period += 1) {
      list.push(period);
    }
    return list;
  }, [minPeriod, maxPeriod]);

  const positionedByDay = useMemo(() => {
    const map = new Map<number, PositionedSession[]>();
    for (const day of visibleDays) {
      const daySessions = activeSessions.filter((session) => session.dayOfWeek === day);
      map.set(day, layoutDaySessions(daySessions));
    }
    return map;
  }, [visibleDays, activeSessions]);

  const positionedTargetsByDay = useMemo(() => {
    const map = new Map<number, PositionedSession[]>();
    if (alternativePreviewSessions.length === 0) {
      return map;
    }
    for (const day of visibleDays) {
      const dayTargets = alternativePreviewSessions.filter((session) => session.dayOfWeek === day);
      map.set(day, layoutDaySessions(dayTargets));
    }
    return map;
  }, [visibleDays, alternativePreviewSessions]);

  const sidebarDragConflictPreview = useMemo(() => {
    if (!sidebarDragGroup) {
      return null;
    }
    return evaluateCandidateGroup(sidebarDragGroup, allSelectedSessions);
  }, [sidebarDragGroup, allSelectedSessions]);

  const gridTotalHeight = periods.length * PERIOD_ROW_HEIGHT_PX;

  return (
    <div
      data-testid="timetable-dropzone"
      onDragEnter={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = dragState?.kind === 'grid-switch' ? 'move' : 'copy';
        if (!isDragOverGrid) {
          setIsDragOverGrid(true);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = dragState?.kind === 'grid-switch' ? 'move' : 'copy';
        if (!isDragOverGrid) {
          setIsDragOverGrid(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDragOverGrid(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragOverGrid(false);
        setHoveredTargetGroupId(null);

        if (dragState?.kind === 'grid-switch') {
          onEndGridDrag();
          return;
        }

        const droppedGroupId = event.dataTransfer.getData('text/plain');
        const resolvedGroup = sidebarDragGroup ?? findGroupById(courses, droppedGroupId);
        if (resolvedGroup) {
          onDropGroup(resolvedGroup);
        }
      }}
      className={`flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition ${
        isDragOverGrid ? 'ring-2 ring-inset ring-indigo-400 bg-indigo-50/15' : ''
      }`}
    >
      <div className="custom-scrollbar relative flex-1 overflow-auto">
        <div className="min-w-[760px]">
          <div
            className="sticky top-0 z-20 grid border-b border-slate-200 bg-slate-50"
            style={{
              gridTemplateColumns: `92px repeat(${visibleDays.length}, minmax(120px, 1fr))`,
            }}
          >
            <div className="border-r border-slate-200 px-2 py-2.5 text-center text-xs font-semibold text-slate-500">
              Tiết
            </div>
            {visibleDays.map((day) => (
              <div
                key={day}
                className="border-r border-slate-200 px-2 py-2.5 text-center text-xs font-bold text-slate-700 last:border-r-0"
              >
                {DAY_LABELS[day] ?? `Thứ ${day}`}
              </div>
            ))}
          </div>

          <div
            className="relative grid"
            style={{
              gridTemplateColumns: `92px repeat(${visibleDays.length}, minmax(120px, 1fr))`,
              height: `${gridTotalHeight}px`,
            }}
          >
            <div className="border-r border-slate-200 bg-slate-50/40">
              {periods.map((period) => (
                <div
                  key={period}
                  style={{ height: `${PERIOD_ROW_HEIGHT_PX}px` }}
                  className={`flex flex-col items-center justify-center border-b px-1 text-center ${
                    period === MORNING_LAST_PERIOD
                      ? 'border-b-2 border-dashed border-slate-300'
                      : 'border-slate-100'
                  }`}
                >
                  <span className="text-[11px] font-bold text-slate-700">Tiết {period}</span>
                  <span className="text-[10px] text-slate-400">
                    {PERIOD_TIME_RANGES[period] ?? ''}
                  </span>
                </div>
              ))}
            </div>

            {visibleDays.map((day) => {
              const positioned = positionedByDay.get(day) ?? [];
              const targetPositioned = positionedTargetsByDay.get(day) ?? [];
              const previewSessions = sidebarDragGroup
                ? sidebarDragGroup.sessions.filter((session) => session.dayOfWeek === day)
                : [];

              return (
                <div
                  key={day}
                  className="relative border-r border-slate-100 last:border-r-0"
                >
                  {periods.map((period) => (
                    <div
                      key={period}
                      style={{ height: `${PERIOD_ROW_HEIGHT_PX}px` }}
                      className={`border-b ${
                        period === MORNING_LAST_PERIOD
                          ? 'border-b-2 border-dashed border-slate-300'
                          : 'border-slate-100'
                      }`}
                    />
                  ))}

                  {positioned.map((item) => {
                    const groupKey = `${item.session.courseCode}:${item.session.groupCode}`;
                    const isDraggedCourse =
                      dragState?.kind === 'grid-switch' &&
                      dragState.courseCode === item.session.courseCode;

                    return (
                      <SessionGridBlock
                        key={item.session.id}
                        positioned={item}
                        minPeriod={minPeriod}
                        colorKey={courseColorMap.get(item.session.courseCode) ?? 'sky'}
                        isPaired={pairedGroupIds.has(groupKey)}
                        canSwitchGroup={multiGroupCourses.has(item.session.courseCode)}
                        isBeingDraggedCourse={isDraggedCourse}
                        conflicts={activeConflictMap.get(item.session.id) ?? []}
                        isHoveredGroup={hoveredGroupKey === groupKey}
                        isDimmed={hoveredGroupKey !== null && hoveredGroupKey !== groupKey}
                        onHoverGroup={onHoverGroup}
                        onStartGridDrag={() =>
                          onStartGridDrag(item.session.courseCode, groupKey, item.session.id)
                        }
                        onEndGridDrag={() => {
                          setIsDragOverGrid(false);
                          setHoveredTargetGroupId(null);
                          onEndGridDrag();
                        }}
                        onRemoveCourse={() => onDeselectCourse(item.session.courseCode)}
                      />
                    );
                  })}

                  {previewSessions.map((session) => (
                    <DragPreviewBlock
                      key={`preview-${session.id}`}
                      session={session}
                      minPeriod={minPeriod}
                      worstKind={sidebarDragConflictPreview?.worstKind ?? null}
                    />
                  ))}

                  {targetPositioned.map((targetItem) => {
                    const targetGroup = alternativeGroupBySessionId.get(targetItem.session.id);
                    if (!targetGroup) {
                      return null;
                    }
                    const conflictSummary = alternativeConflictByGroupId.get(targetGroup.id);

                    return (
                      <SwitchTargetBlock
                        key={`switch-${targetItem.session.id}`}
                        positioned={targetItem}
                        targetGroup={targetGroup}
                        minPeriod={minPeriod}
                        worstKind={conflictSummary?.worstKind ?? null}
                        isHighlightedTarget={hoveredTargetGroupId === targetGroup.id}
                        onHoverTarget={setHoveredTargetGroupId}
                        onDropTarget={(group) => {
                          setIsDragOverGrid(false);
                          setHoveredTargetGroupId(null);
                          onDropGroup(group);
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Kéo buổi trên lịch để đổi lớp cùng môn • Di chuột sáng cả cặp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Trùng tiết khác tuần (chẵn/lẻ)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Trùng cứng cùng tuần
          </span>
        </div>

        <div className="font-medium text-slate-500">CS1: Quận 10 • CS2: Thủ Đức</div>
      </footer>
    </div>
  );
}

function findGroupById(courses: Course[], groupId: string): ClassGroup | null {
  if (!groupId || groupId.startsWith('{')) {
    return null;
  }
  for (const course of courses) {
    const match = course.groups.find((group) => group.id === groupId);
    if (match) {
      return match;
    }
  }
  return null;
}
