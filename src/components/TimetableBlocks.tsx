import { ArrowRightLeft, Link2, X } from 'lucide-react';
import {
  COURSE_COLOR_PALETTES,
  PERIOD_ROW_HEIGHT_PX,
} from '../constants/scheduleConstants';
import { formatWeeks } from '../parser/weekFormatter';
import type {
  ClassGroup,
  ConflictKind,
  CourseColorKey,
  PositionedSession,
  Session,
  SessionConflict,
} from '../types/schedule';

/** Compute pixel vertical bounds for a session block within the period grid. */
export function computeBlockVerticalBounds(periods: number[], minPeriod: number) {
  const startPeriod = periods[0];
  const spanCount = periods[periods.length - 1] - startPeriod + 1;
  return {
    spanCount,
    topPx: (startPeriod - minPeriod) * PERIOD_ROW_HEIGHT_PX + 2,
    heightPx: spanCount * PERIOD_ROW_HEIGHT_PX - 4,
  };
}

interface SessionGridBlockProps {
  positioned: PositionedSession;
  minPeriod: number;
  colorKey: CourseColorKey;
  isPaired: boolean;
  canSwitchGroup: boolean;
  isBeingDraggedCourse: boolean;
  conflicts: SessionConflict[];
  isHoveredGroup: boolean;
  isDimmed: boolean;
  onHoverGroup: (groupKey: string | null) => void;
  onStartGridDrag: () => void;
  onEndGridDrag: () => void;
  onRemoveCourse: () => void;
}

/**
 * Placed timetable session block supporting paired-session hover highlight,
 * conflict indicators, and dragging to switch to an alternative group of the same course.
 */
export function SessionGridBlock({
  positioned,
  minPeriod,
  colorKey,
  isPaired,
  canSwitchGroup,
  isBeingDraggedCourse,
  conflicts,
  isHoveredGroup,
  isDimmed,
  onHoverGroup,
  onStartGridDrag,
  onEndGridDrag,
  onRemoveCourse,
}: SessionGridBlockProps) {
  const { session, laneIndex, totalLanes } = positioned;
  const { topPx, heightPx, spanCount } = computeBlockVerticalBounds(session.periods, minPeriod);

  const widthPct = 100 / totalLanes;
  const leftPct = laneIndex * widthPct;

  const palette = COURSE_COLOR_PALETTES[colorKey];
  const hasHardConflict = conflicts.some((conflict) => conflict.kind === 'hard');
  const hasSoftConflict = !hasHardConflict && conflicts.some((conflict) => conflict.kind === 'soft');

  let borderClass = `${palette.cardBorder} border`;
  if (hasHardConflict) {
    borderClass = 'border-2 border-rose-500 ring-1 ring-rose-300';
  } else if (hasSoftConflict) {
    borderClass = 'border-2 border-amber-500 ring-1 ring-amber-200';
  }

  const groupKey = `${session.courseCode}:${session.groupCode}`;
  const isCompact = spanCount <= 2;

  let opacityClass = 'opacity-100';
  if (isBeingDraggedCourse) {
    opacityClass = 'opacity-35';
  } else if (isDimmed) {
    opacityClass = 'opacity-70';
  }

  return (
    <div
      data-testid={`session-block-${session.courseCode}-${session.groupCode}-${session.type}`}
      draggable={canSwitchGroup}
      title={canSwitchGroup ? 'Kéo sang khung giờ khác để đổi lớp cùng môn' : undefined}
      onMouseEnter={() => onHoverGroup(groupKey)}
      onMouseLeave={() => onHoverGroup(null)}
      onDragStart={(event) => {
        if (!canSwitchGroup) {
          event.preventDefault();
          return;
        }
        event.dataTransfer.setData(
          'text/plain',
          JSON.stringify({
            kind: 'grid-switch',
            courseCode: session.courseCode,
            sourceGroupId: groupKey,
          }),
        );
        event.dataTransfer.effectAllowed = 'all';
        onStartGridDrag();
      }}
      onDragEnd={onEndGridDrag}
      style={{
        top: `${topPx}px`,
        height: `${heightPx}px`,
        left: `calc(${leftPct}% + 3px)`,
        width: `calc(${widthPct}% - 6px)`,
      }}
      className={`absolute z-10 flex flex-col justify-between overflow-hidden rounded-xl p-2 shadow-2xs transition-all ${palette.cardBg} ${borderClass} ${
        canSwitchGroup ? 'cursor-grab active:cursor-grabbing' : ''
      } ${isHoveredGroup && !isBeingDraggedCourse ? 'z-20 scale-[1.01] shadow-md ring-2 ring-indigo-500' : ''} ${opacityClass}`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <div className={`truncate text-xs font-bold leading-tight ${palette.accentText}`}>
            {session.courseCode} ({session.type})
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-700">
            <span className="truncate">{session.groupCode}</span>
            {isPaired ? <Link2 className="h-3 w-3 shrink-0 text-slate-400" /> : null}
          </div>
        </div>

        <button
          type="button"
          draggable={false}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onRemoveCourse();
          }}
          title={`Bỏ chọn ${session.courseCode}`}
          className="cursor-pointer rounded-md p-0.5 text-slate-400 transition hover:bg-white/80 hover:text-rose-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-1 space-y-0.5 text-[10px] leading-tight text-slate-600">
        <div className="truncate font-medium">
          <span>{session.room || '—'}</span>
          {session.campus ? (
            <span className={session.campus === 1 ? ' font-bold text-rose-600' : ' font-bold text-indigo-600'}>
              {' '}
              • CS{session.campus}
            </span>
          ) : null}
        </div>

        {!isCompact || conflicts.length > 0 ? (
          <div className="truncate text-slate-500">Tuần: {formatWeeks(session.weeks)}</div>
        ) : null}

        {hasHardConflict ? (
          <div className="truncate font-bold text-rose-700">
            Trùng cứng với {conflicts[0].withCourseCode}
          </div>
        ) : hasSoftConflict ? (
          <div className="truncate font-semibold text-amber-700">
            Khác tuần với {conflicts[0].withCourseCode}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Dashed preview block shown across all target periods while dragging a class group from the sidebar.
 */
export function DragPreviewBlock({
  session,
  minPeriod,
  worstKind,
}: {
  session: Session;
  minPeriod: number;
  worstKind: ConflictKind | null;
}) {
  if (session.periods.length === 0) {
    return null;
  }

  const { topPx, heightPx } = computeBlockVerticalBounds(session.periods, minPeriod);

  let styleClasses = 'border-emerald-500 bg-emerald-100/75 text-emerald-900';
  let statusText = 'Thả để chọn';

  if (worstKind === 'hard') {
    styleClasses = 'border-rose-500 bg-rose-100/80 text-rose-900';
    statusText = 'Trùng cứng cùng tuần';
  } else if (worstKind === 'soft') {
    styleClasses = 'border-amber-500 bg-amber-100/80 text-amber-900';
    statusText = 'Trùng tiết khác tuần';
  }

  return (
    <div
      style={{
        top: `${topPx}px`,
        height: `${heightPx}px`,
        left: '4px',
        right: '4px',
      }}
      className={`pointer-events-none absolute z-30 flex flex-col justify-between rounded-xl border-2 border-dashed p-2 shadow-sm ${styleClasses}`}
    >
      <div className="text-xs font-bold">
        {session.courseCode} ({session.type}) • {session.groupCode}
      </div>
      <div className="text-[11px] font-semibold">{statusText}</div>
    </div>
  );
}

interface SwitchTargetBlockProps {
  positioned: PositionedSession;
  targetGroup: ClassGroup;
  minPeriod: number;
  worstKind: ConflictKind | null;
  isHighlightedTarget: boolean;
  onHoverTarget: (groupId: string | null) => void;
  onDropTarget: (group: ClassGroup) => void;
}

/**
 * Interactive drop-target ghost rendered at alternative class-group slots when
 * dragging a placed block within the timetable grid.
 */
export function SwitchTargetBlock({
  positioned,
  targetGroup,
  minPeriod,
  worstKind,
  isHighlightedTarget,
  onHoverTarget,
  onDropTarget,
}: SwitchTargetBlockProps) {
  const { session, laneIndex, totalLanes } = positioned;
  if (session.periods.length === 0) {
    return null;
  }

  const { topPx, heightPx, spanCount } = computeBlockVerticalBounds(session.periods, minPeriod);
  const widthPct = 100 / totalLanes;
  const leftPct = laneIndex * widthPct;

  let toneClasses = 'border-emerald-500 bg-emerald-50/90 text-emerald-900';
  let statusText = `Đổi → ${targetGroup.groupCode}`;

  if (worstKind === 'hard') {
    toneClasses = 'border-rose-500 bg-rose-50/90 text-rose-900';
    statusText = `Trùng cứng • ${targetGroup.groupCode}`;
  } else if (worstKind === 'soft') {
    toneClasses = 'border-amber-500 bg-amber-50/90 text-amber-900';
    statusText = `Khác tuần • ${targetGroup.groupCode}`;
  }

  return (
    <div
      data-testid={`switch-target-${session.courseCode}-${targetGroup.groupCode}-${session.dayOfWeek}-${session.periods[0]}`}
      onDragEnter={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        onHoverTarget(targetGroup.id);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        if (!isHighlightedTarget) {
          onHoverTarget(targetGroup.id);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onHoverTarget(null);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onHoverTarget(null);
        onDropTarget(targetGroup);
      }}
      style={{
        top: `${topPx}px`,
        height: `${heightPx}px`,
        left: `calc(${leftPct}% + 3px)`,
        width: `calc(${widthPct}% - 6px)`,
      }}
      className={`absolute z-30 flex flex-col justify-between overflow-hidden rounded-xl border-2 border-dashed p-2 shadow-sm transition-all ${toneClasses} ${
        isHighlightedTarget ? 'z-40 scale-[1.02] shadow-lg ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[11px] font-bold leading-tight">
          {session.courseCode} ({session.type})
        </span>
        <ArrowRightLeft className="h-3 w-3 shrink-0 opacity-75" />
      </div>

      <div className="space-y-0.5 text-[10px] leading-tight">
        <div className="truncate font-bold">{statusText}</div>
        {spanCount >= 2 ? (
          <div className="truncate opacity-80">
            {session.room || '—'}
            {session.campus ? ` • CS${session.campus}` : ''}
          </div>
        ) : null}
      </div>
    </div>
  );
}
