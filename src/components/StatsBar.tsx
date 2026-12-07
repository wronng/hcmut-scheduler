import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Filter,
  Moon,
  Route,
  Sun,
} from 'lucide-react';
import { SHORT_DAY_LABELS } from '../constants/scheduleConstants';
import type { ScheduleStats } from '../types/schedule';

interface StatsBarProps {
  stats: ScheduleStats;
  availableWeeks: number[];
  weekFilter: number | null;
  onWeekFilterChange: (week: number | null) => void;
}

/**
 * Secondary toolbar displaying live schedule metrics, campus transition alerts,
 * conflict status, and the week filter dropdown.
 */
export function StatsBar({
  stats,
  availableWeeks,
  weekFilter,
  onWeekFilterChange,
}: StatsBarProps) {
  const switchDayLabels = stats.campusSwitchDays
    .map((day) => SHORT_DAY_LABELS[day] ?? `T${day}`)
    .join(', ');

  return (
    <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-2">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-2xs">
            <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
            <span>Môn:</span>
            <strong className="text-slate-900">
              {stats.selectedCourseCount}/{stats.totalCourseCount}
            </strong>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-2xs">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            <span>Số ngày học:</span>
            <strong className="text-slate-900">{stats.studyDaysCount} ngày</strong>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-2xs">
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            <span>Sáng:</span>
            <strong className="text-slate-900">{stats.morningSessionCount}</strong>
            <span className="text-slate-300">•</span>
            <Moon className="h-3.5 w-3.5 text-indigo-500" />
            <span>Chiều:</span>
            <strong className="text-slate-900">{stats.afternoonSessionCount}</strong>
          </span>

          <span
            title={
              switchDayLabels
                ? `Có cả CS1 và CS2 trong cùng ngày: ${switchDayLabels}`
                : 'Không có ngày nào phải di chuyển giữa CS1 và CS2'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium shadow-2xs ${
              stats.campusSwitchDays.length > 0
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Route className="h-3.5 w-3.5" />
            <span>Đổi CS (1–2):</span>
            <strong>{stats.campusSwitchDays.length} ngày</strong>
            {switchDayLabels ? <span className="text-[11px] opacity-80">({switchDayLabels})</span> : null}
          </span>

          <ConflictStatusBadge
            hardConflictCount={stats.hardConflictCount}
            softConflictCount={stats.softConflictCount}
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label
            htmlFor="week-filter-select"
            className="inline-flex items-center gap-1 font-medium text-slate-600"
          >
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            Lọc tuần:
          </label>
          <select
            id="week-filter-select"
            value={weekFilter === null ? 'all' : String(weekFilter)}
            onChange={(event) => {
              const value = event.target.value;
              onWeekFilterChange(value === 'all' ? null : Number.parseInt(value, 10));
            }}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Tất cả các tuần (Tổng quan)</option>
            {availableWeeks.map((week) => (
              <option key={week} value={week}>
                Tuần {week}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function ConflictStatusBadge({
  hardConflictCount,
  softConflictCount,
}: {
  hardConflictCount: number;
  softConflictCount: number;
}) {
  if (hardConflictCount > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
        <AlertTriangle className="h-3.5 w-3.5" />
        Trùng cứng: {hardConflictCount} cặp
      </span>
    );
  }

  if (softConflictCount > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
        <AlertTriangle className="h-3.5 w-3.5" />
        Trùng tiết khác tuần: {softConflictCount} cặp
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Không trùng lịch
    </span>
  );
}
