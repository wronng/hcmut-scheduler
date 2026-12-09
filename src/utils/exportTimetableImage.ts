import {
  ABSOLUTE_MAX_PERIOD,
  ABSOLUTE_MIN_PERIOD,
  ALL_DAYS_ORDER,
  COURSE_CANVAS_COLORS,
  DAY_LABELS,
  DEFAULT_MAX_PERIOD,
  DEFAULT_MIN_PERIOD,
  DEFAULT_WEEKDAYS,
  MORNING_LAST_PERIOD,
  PERIOD_TIME_RANGES,
} from '../constants/scheduleConstants';
import { formatWeeks } from '../parser/weekFormatter';
import { layoutDaySessions } from '../scheduler/conflictEngine';
import type {
  Course,
  CourseColorKey,
  PositionedSession,
  ScheduleStats,
  Session,
  SessionConflict,
} from '../types/schedule';

export interface ExportTimetableImageParams {
  courses: Course[];
  activeSessions: Session[];
  activeConflictMap: Map<string, SessionConflict[]>;
  stats: ScheduleStats;
  weekFilter: number | null;
}

const CANVAS_PADDING = 24;
const HEADER_HEIGHT = 70;
const DAY_HEADER_HEIGHT = 38;
const FOOTER_HEIGHT = 36;
const TIME_COL_WIDTH = 92;
const DAY_COL_WIDTH = 205;
const ROW_HEIGHT = 54;
const HI_DPI_SCALE = 2;

/**
 * Render the active timetable grid onto an offscreen HiDPI HTML5 canvas and
 * trigger a PNG file download.
 */
export function exportTimetableToPng(params: ExportTimetableImageParams): string {
  const { courses, activeSessions, activeConflictMap, stats, weekFilter } = params;
  const visibleDays = computeVisibleDays(activeSessions);
  const { minPeriod, maxPeriod } = computePeriodBounds(activeSessions);
  const periodCount = maxPeriod - minPeriod + 1;

  const width = CANVAS_PADDING * 2 + TIME_COL_WIDTH + visibleDays.length * DAY_COL_WIDTH;
  const height =
    CANVAS_PADDING * 2 + HEADER_HEIGHT + DAY_HEADER_HEIGHT + periodCount * ROW_HEIGHT + FOOTER_HEIGHT;

  const canvas = document.createElement('canvas');
  canvas.width = width * HI_DPI_SCALE;
  canvas.height = height * HI_DPI_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas 2D để xuất hình ảnh.');
  }

  ctx.scale(HI_DPI_SCALE, HI_DPI_SCALE);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  drawHeader(ctx, width, stats, weekFilter);

  const gridTop = CANVAS_PADDING + HEADER_HEIGHT;
  const gridLeft = CANVAS_PADDING;
  const gridWidth = TIME_COL_WIDTH + visibleDays.length * DAY_COL_WIDTH;
  const gridHeight = DAY_HEADER_HEIGHT + periodCount * ROW_HEIGHT;

  drawGridShell(ctx, gridLeft, gridTop, gridWidth, gridHeight, visibleDays, minPeriod, maxPeriod);
  drawSessionsOnCanvas(ctx, courses, activeSessions, activeConflictMap, visibleDays, gridLeft, gridTop, minPeriod);
  drawFooter(ctx, gridLeft, gridTop + gridHeight + 12, gridWidth);

  const filename =
    weekFilter === null
      ? 'thoi-khoa-bieu-hcmut.png'
      : `thoi-khoa-bieu-hcmut-tuan-${weekFilter}.png`;

  triggerPngDownload(canvas, filename);
  return filename;
}

function computeVisibleDays(sessions: Session[]): number[] {
  const daySet = new Set<number>(DEFAULT_WEEKDAYS);
  for (const session of sessions) {
    daySet.add(session.dayOfWeek);
  }
  return ALL_DAYS_ORDER.filter((day) => daySet.has(day));
}

function computePeriodBounds(sessions: Session[]): { minPeriod: number; maxPeriod: number } {
  let min = DEFAULT_MIN_PERIOD;
  let max = DEFAULT_MAX_PERIOD;
  for (const session of sessions) {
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
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  stats: ScheduleStats,
  weekFilter: number | null,
): void {
  const x = CANVAS_PADDING;
  const y = CANVAS_PADDING;

  drawRoundedRect(ctx, x, y + 4, 40, 40, 10, '#4f46e5');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TKB', x + 20, y + 24);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText('Thời khóa biểu đầu buồi rẻ rách', x + 52, y + 24);

  const weekLabel = weekFilter === null ? 'Tất cả các tuần' : `Tuần ${weekFilter}`;
  const conflictLabel =
    stats.hardConflictCount > 0
      ? `Trùng cứng: ${stats.hardConflictCount}`
      : stats.softConflictCount > 0
        ? `Trùng khác tuần: ${stats.softConflictCount}`
        : 'Không trùng lịch';

  ctx.fillStyle = '#475569';
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${weekLabel}  •  Môn: ${stats.selectedCourseCount}/${stats.totalCourseCount}  •  Số ngày: ${stats.studyDaysCount}  •  Sáng: ${stats.morningSessionCount} / Chiều: ${stats.afternoonSessionCount}  •  ${conflictLabel}`,
    x + 52,
    y + 44,
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 11px Inter, system-ui, sans-serif';
  const dateText = new Date().toLocaleDateString('vi-VN');
  ctx.fillText(`Xuất ngày ${dateText}`, canvasWidth - CANVAS_PADDING, y + 24);
  ctx.textAlign = 'left';
}

function drawGridShell(
  ctx: CanvasRenderingContext2D,
  gridLeft: number,
  gridTop: number,
  gridWidth: number,
  gridHeight: number,
  visibleDays: number[],
  minPeriod: number,
  maxPeriod: number,
): void {
  drawRoundedRect(ctx, gridLeft, gridTop, gridWidth, gridHeight, 12, '#ffffff', '#cbd5e1', 1);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(gridLeft + 1, gridTop + 1, gridWidth - 2, DAY_HEADER_HEIGHT - 1);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(gridLeft, gridTop + DAY_HEADER_HEIGHT);
  ctx.lineTo(gridLeft + gridWidth, gridTop + DAY_HEADER_HEIGHT);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Tiết', gridLeft + TIME_COL_WIDTH / 2, gridTop + DAY_HEADER_HEIGHT / 2);

  visibleDays.forEach((day, index) => {
    const colX = gridLeft + TIME_COL_WIDTH + index * DAY_COL_WIDTH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(colX, gridTop);
    ctx.lineTo(colX, gridTop + gridHeight);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText(
      DAY_LABELS[day] ?? `Thứ ${day}`,
      colX + DAY_COL_WIDTH / 2,
      gridTop + DAY_HEADER_HEIGHT / 2,
    );
  });

  for (let period = minPeriod; period <= maxPeriod; period += 1) {
    const rowTop = gridTop + DAY_HEADER_HEIGHT + (period - minPeriod) * ROW_HEIGHT;
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillText(`Tiết ${period}`, gridLeft + TIME_COL_WIDTH / 2, rowTop + ROW_HEIGHT / 2 - 7);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 10px Inter, system-ui, sans-serif';
    ctx.fillText(
      PERIOD_TIME_RANGES[period] ?? '',
      gridLeft + TIME_COL_WIDTH / 2,
      rowTop + ROW_HEIGHT / 2 + 8,
    );

    if (period < maxPeriod) {
      const borderY = rowTop + ROW_HEIGHT;
      ctx.save();
      ctx.strokeStyle = period === MORNING_LAST_PERIOD ? '#94a3b8' : '#f1f5f9';
      ctx.lineWidth = period === MORNING_LAST_PERIOD ? 1.5 : 1;
      if (period === MORNING_LAST_PERIOD) {
        ctx.setLineDash([5, 4]);
      }
      ctx.beginPath();
      ctx.moveTo(gridLeft, borderY);
      ctx.lineTo(gridLeft + gridWidth, borderY);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawSessionsOnCanvas(
  ctx: CanvasRenderingContext2D,
  courses: Course[],
  activeSessions: Session[],
  activeConflictMap: Map<string, SessionConflict[]>,
  visibleDays: number[],
  gridLeft: number,
  gridTop: number,
  minPeriod: number,
): void {
  const colorByCourse = new Map<string, CourseColorKey>();
  for (const course of courses) {
    colorByCourse.set(course.code, course.color);
  }

  visibleDays.forEach((day, dayIndex) => {
    const daySessions = activeSessions.filter((session) => session.dayOfWeek === day);
    const positioned = layoutDaySessions(daySessions);
    const colLeft = gridLeft + TIME_COL_WIDTH + dayIndex * DAY_COL_WIDTH;

    for (const item of positioned) {
      drawSessionCard(
        ctx,
        item,
        colorByCourse.get(item.session.courseCode) ?? 'sky',
        activeConflictMap.get(item.session.id) ?? [],
        colLeft,
        gridTop + DAY_HEADER_HEIGHT,
        minPeriod,
      );
    }
  });
}

function drawSessionCard(
  ctx: CanvasRenderingContext2D,
  item: PositionedSession,
  colorKey: CourseColorKey,
  conflicts: SessionConflict[],
  colLeft: number,
  bodyTop: number,
  minPeriod: number,
): void {
  const { session, laneIndex, totalLanes } = item;
  const startPeriod = session.periods[0];
  const span = session.periods[session.periods.length - 1] - startPeriod + 1;

  const laneWidth = DAY_COL_WIDTH / totalLanes;
  const x = colLeft + laneIndex * laneWidth + 4;
  const y = bodyTop + (startPeriod - minPeriod) * ROW_HEIGHT + 3;
  const w = laneWidth - 8;
  const h = span * ROW_HEIGHT - 6;

  const palette = COURSE_CANVAS_COLORS[colorKey];
  const hasHard = conflicts.some((conflict) => conflict.kind === 'hard');
  const hasSoft = !hasHard && conflicts.some((conflict) => conflict.kind === 'soft');
  const borderColor = hasHard ? '#f43f5e' : hasSoft ? '#f59e0b' : palette.border;
  const borderWidth = hasHard || hasSoft ? 2 : 1.25;

  drawRoundedRect(ctx, x, y, w, h, 10, palette.bg, borderColor, borderWidth);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 6, y + 6, w - 12, h - 12);
  ctx.clip();

  ctx.fillStyle = palette.title;
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.fillText(`${session.courseCode} (${session.type})`, x + 9, y + 19);

  ctx.fillStyle = '#334155';
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.fillText(session.groupCode, x + 9, y + 35);

  const campusText = session.campus ? ` • CS${session.campus}` : '';
  ctx.fillStyle = session.campus === 1 ? '#e11d48' : '#4f46e5';
  ctx.font = '600 10.5px Inter, system-ui, sans-serif';
  ctx.fillText(`${session.room || '—'}${campusText}`, x + 9, y + h - 22);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 10px Inter, system-ui, sans-serif';
  ctx.fillText(`Tuần: ${formatWeeks(session.weeks)}`, x + 9, y + h - 8);
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
): void {
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11px Inter, system-ui, sans-serif';
  ctx.fillText('Cam: Trùng tiết khác tuần (chẵn/lẻ)  •  Đỏ: Trùng cứng cùng tuần', left, top + 10);

  ctx.textAlign = 'right';
  ctx.fillText('CS1: Quận 10  •  CS2: Thủ Đức', left + width, top + 10);
  ctx.textAlign = 'left';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
  lineWidth = 1,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function triggerPngDownload(canvas: HTMLCanvasElement, filename: string): void {
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
