import { useState } from 'react';
import { ChevronDown, ChevronUp, FilterX, GripVertical, Link2, Trash2 } from 'lucide-react';
import { COURSE_COLOR_PALETTES, SHORT_DAY_LABELS } from '../constants/scheduleConstants';
import type {
  ClassFilterState,
  ClassGroup,
  Course,
  GroupConflictSummary,
  Session,
} from '../types/schedule';

interface CourseSidebarProps {
  courses: Course[];
  selectedGroupByCourse: Record<string, string>;
  classFilters: ClassFilterState;
  classACount: number;
  classCCCount: number;
  candidateConflictsByGroupId: Map<string, GroupConflictSummary>;
  onToggleExcludeA: () => void;
  onToggleExcludeCC: () => void;
  onToggleGroup: (courseCode: string, groupId: string) => void;
  onRemoveCourse: (courseCode: string) => void;
  onHoverGroup: (groupKey: string | null) => void;
  onDragStartGroup: (group: ClassGroup) => void;
  onDragEndGroup: () => void;
}

/**
 * Left sidebar listing parsed courses, interactive A/CC class filter toggles,
 * and draggable/clickable class group cards.
 */
export function CourseSidebar({
  courses,
  selectedGroupByCourse,
  classFilters,
  classACount,
  classCCCount,
  candidateConflictsByGroupId,
  onToggleExcludeA,
  onToggleExcludeCC,
  onToggleGroup,
  onRemoveCourse,
  onHoverGroup,
  onDragStartGroup,
  onDragEndGroup,
}: CourseSidebarProps) {
  const [collapsedCourses, setCollapsedCourses] = useState<Record<string, boolean>>({});

  const toggleCollapse = (courseCode: string) => {
    setCollapsedCourses((prev) => ({
      ...prev,
      [courseCode]: !prev[courseCode],
    }));
  };

  return (
    <aside className="flex w-full shrink-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:w-[340px] xl:w-[360px]">
      <div className="space-y-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Danh sách môn &amp; nhóm lớp</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Kéo thả vào lưới hoặc bấm trực tiếp để chọn
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <FilterToggleButton
            active={classFilters.excludeA}
            label={`Loại lớp A (${classACount})`}
            onClick={onToggleExcludeA}
          />
          <FilterToggleButton
            active={classFilters.excludeCC}
            label={`Loại lớp CC (${classCCCount})`}
            onClick={onToggleExcludeCC}
          />
        </div>
      </div>

      <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-3 lg:max-h-[calc(100vh-205px)]">
        {courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            Chưa có môn học nào. Hãy bấm <strong>Đăng ký môn học</strong> để dán dữ liệu từ MyBK.
          </div>
        ) : null}

        {courses.map((course) => {
          const palette = COURSE_COLOR_PALETTES[course.color];
          const selectedId = selectedGroupByCourse[course.code];
          const selectedGroup = course.groups.find((group) => group.id === selectedId);
          const isCollapsed = Boolean(collapsedCourses[course.code]);

          return (
            <section
              key={course.code}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-slate-50">
                <button
                  type="button"
                  onClick={() => toggleCollapse(course.code)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${palette.dot}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {course.code} — {course.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {selectedGroup ? (
                        <span className="font-medium text-indigo-600">
                          Đã chọn: {selectedGroup.groupCode}
                        </span>
                      ) : (
                        <span>Chưa chọn ({course.groups.length} nhóm)</span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRemoveCourse(course.code)}
                    title={`Xóa môn ${course.code}`}
                    className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCollapse(course.code)}
                    aria-label={isCollapsed ? `Mở rộng ${course.code}` : `Thu gọn ${course.code}`}
                    className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {!isCollapsed ? (
                <div className="space-y-2 border-t border-slate-100 bg-slate-50/50 p-2.5">
                  {course.groups.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500">
                      Tất cả nhóm lớp đang bị ẩn bởi bộ lọc A / CC.
                    </div>
                  ) : (
                    course.groups.map((group) => (
                      <GroupCard
                        key={group.id}
                        group={group}
                        isSelected={selectedId === group.id}
                        selectedBorderClass={palette.selectedCardBorder}
                        selectedBgClass={palette.selectedCardBg}
                        conflictSummary={candidateConflictsByGroupId.get(group.id)}
                        onToggle={() => onToggleGroup(course.code, group.id)}
                        onHover={onHoverGroup}
                        onDragStart={() => onDragStartGroup(group)}
                        onDragEnd={onDragEndGroup}
                      />
                    ))
                  )}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </aside>
  );
}

function FilterToggleButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
        active
          ? 'border-rose-300 bg-rose-50 text-rose-700 shadow-2xs'
          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
      }`}
    >
      <FilterX className="h-3 w-3" />
      <span>{label}</span>
    </button>
  );
}

interface GroupCardProps {
  group: ClassGroup;
  isSelected: boolean;
  selectedBorderClass: string;
  selectedBgClass: string;
  conflictSummary?: GroupConflictSummary;
  onToggle: () => void;
  onHover: (groupKey: string | null) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

function GroupCard({
  group,
  isSelected,
  selectedBorderClass,
  selectedBgClass,
  conflictSummary,
  onToggle,
  onHover,
  onDragStart,
  onDragEnd,
}: GroupCardProps) {
  const conflictBadge = !isSelected ? renderConflictBadge(conflictSummary) : null;

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onToggle();
        }
      }}
      onMouseEnter={() => onHover(group.id)}
      onMouseLeave={() => onHover(null)}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', group.id);
        event.dataTransfer.effectAllowed = 'all';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`group cursor-grab rounded-xl border bg-white p-2.5 text-xs transition active:cursor-grabbing ${
        isSelected
          ? `${selectedBorderClass} ${selectedBgClass} shadow-xs`
          : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-400" />
          <span className="font-bold text-slate-900">{group.groupCode}</span>
          {group.isPaired ? (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
              <Link2 className="h-2.5 w-2.5" />
              Cặp {group.sessions.length} buổi
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {conflictBadge}
          <span className="text-[11px] font-medium text-slate-400">
            {group.enrolled}/{group.capacity}
          </span>
        </div>
      </div>

      <div className="mt-1.5 space-y-1 pl-5">
        {group.sessions.map((session) => (
          <SessionSummaryLine key={session.id} session={session} />
        ))}
      </div>
    </div>
  );
}

function SessionSummaryLine({ session }: { session: Session }) {
  const dayLabel = SHORT_DAY_LABELS[session.dayOfWeek] ?? `T${session.dayOfWeek}`;
  const periodRange = formatPeriodRange(session.periods);
  const campusClass = session.campus === 1 ? 'text-rose-600' : 'text-indigo-600';

  return (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="truncate text-slate-700">
        <strong>{dayLabel}</strong> • Tiết {periodRange}{' '}
        <span className="text-slate-400">({session.type})</span>
      </span>
      <span className={`shrink-0 font-semibold ${campusClass}`}>
        {session.campus ? `CS${session.campus}` : 'CS?'} • {session.room || '—'}
      </span>
    </div>
  );
}

function renderConflictBadge(summary?: GroupConflictSummary) {
  if (!summary || !summary.worstKind) {
    return null;
  }
  if (summary.worstKind === 'hard') {
    return (
      <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
        Trùng cứng
      </span>
    );
  }
  return (
    <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
      Khác tuần
    </span>
  );
}

function formatPeriodRange(periods: number[]): string {
  if (periods.length === 0) {
    return '?';
  }
  if (periods.length === 1) {
    return String(periods[0]);
  }
  return `${periods[0]}-${periods[periods.length - 1]}`;
}
