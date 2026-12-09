import type { CourseColorKey } from '../types/schedule';

/** Start and end clock labels for periods 1 through 16 at HCMUT. */
export const PERIOD_TIME_RANGES: Readonly<Record<number, string>> = {
  1: '06:00 - 06:50',
  2: '07:00 - 07:50',
  3: '08:00 - 08:50',
  4: '09:00 - 09:50',
  5: '10:00 - 10:50',
  6: '11:00 - 11:50',
  7: '12:00 - 12:50',
  8: '13:00 - 13:50',
  9: '14:00 - 14:50',
  10: '15:00 - 15:50',
  11: '16:00 - 16:50',
  12: '17:00 - 17:50',
  13: '18:00 - 18:50',
  14: '19:00 - 19:50',
  15: '20:00 - 20:50',
  16: '21:00 - 21:50',
};

export const MORNING_LAST_PERIOD = 6;
export const AFTERNOON_FIRST_PERIOD = 7;
export const DEFAULT_MIN_PERIOD = 2;
export const DEFAULT_MAX_PERIOD = 12;
export const ABSOLUTE_MIN_PERIOD = 1;
export const ABSOLUTE_MAX_PERIOD = 16;

export const DEFAULT_WEEKDAYS = [2, 3, 4, 5, 6] as const;
export const ALL_DAYS_ORDER = [2, 3, 4, 5, 6, 7, 8] as const;

export const DAY_LABELS: Readonly<Record<number, string>> = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ nhật',
};

export const SHORT_DAY_LABELS: Readonly<Record<number, string>> = {
  2: 'T2',
  3: 'T3',
  4: 'T4',
  5: 'T5',
  6: 'T6',
  7: 'T7',
  8: 'CN',
};

/** Matches class groups belonging to A track (e.g. A01, A01_A01). */
export const CLASS_A_PREFIX_REGEX = /^A(?:\d|$|_)/i;

/** Matches class groups belonging to CC track (e.g. CC01, CC01_CC01). */
export const CLASS_CC_PREFIX_REGEX = /^CC(?:\d|$|_)/i;

export const LOCAL_STORAGE_KEY = 'hcmut_scheduler_state_v2';
export const AUTO_SCHEDULER_MAX_NODES = 100_000;
export const MAX_UNDO_STEPS = 40;
export const MAX_HISTORY_ENTRIES = 30;
export const PERIOD_ROW_HEIGHT_PX = 54;

export interface ColorPaletteStyle {
  dot: string;
  cardBg: string;
  cardBorder: string;
  cardBorderStrong: string;
  accentText: string;
  selectedCardBorder: string;
  selectedCardBg: string;
}

export const COURSE_COLOR_ORDER: readonly CourseColorKey[] = [
  'amber',
  'emerald',
  'violet',
  'sky',
  'rose',
  'teal',
  'indigo',
  'orange',
];

export const COURSE_COLOR_PALETTES: Readonly<Record<CourseColorKey, ColorPaletteStyle>> = {
  emerald: {
    dot: 'bg-emerald-500',
    cardBg: 'bg-emerald-50/95',
    cardBorder: 'border-emerald-300',
    cardBorderStrong: 'border-emerald-500',
    accentText: 'text-emerald-800',
    selectedCardBorder: 'border-emerald-500 ring-2 ring-emerald-200',
    selectedCardBg: 'bg-emerald-50/60',
  },
  sky: {
    dot: 'bg-sky-500',
    cardBg: 'bg-sky-50/95',
    cardBorder: 'border-sky-300',
    cardBorderStrong: 'border-sky-500',
    accentText: 'text-sky-800',
    selectedCardBorder: 'border-sky-500 ring-2 ring-sky-200',
    selectedCardBg: 'bg-sky-50/60',
  },
  rose: {
    dot: 'bg-rose-500',
    cardBg: 'bg-rose-50/95',
    cardBorder: 'border-rose-300',
    cardBorderStrong: 'border-rose-500',
    accentText: 'text-rose-800',
    selectedCardBorder: 'border-rose-500 ring-2 ring-rose-200',
    selectedCardBg: 'bg-rose-50/60',
  },
  violet: {
    dot: 'bg-violet-500',
    cardBg: 'bg-violet-50/95',
    cardBorder: 'border-violet-300',
    cardBorderStrong: 'border-violet-500',
    accentText: 'text-violet-800',
    selectedCardBorder: 'border-violet-500 ring-2 ring-violet-200',
    selectedCardBg: 'bg-violet-50/60',
  },
  amber: {
    dot: 'bg-amber-500',
    cardBg: 'bg-amber-50/95',
    cardBorder: 'border-amber-300',
    cardBorderStrong: 'border-amber-500',
    accentText: 'text-amber-900',
    selectedCardBorder: 'border-amber-500 ring-2 ring-amber-200',
    selectedCardBg: 'bg-amber-50/60',
  },
  teal: {
    dot: 'bg-teal-500',
    cardBg: 'bg-teal-50/95',
    cardBorder: 'border-teal-300',
    cardBorderStrong: 'border-teal-500',
    accentText: 'text-teal-800',
    selectedCardBorder: 'border-teal-500 ring-2 ring-teal-200',
    selectedCardBg: 'bg-teal-50/60',
  },
  indigo: {
    dot: 'bg-indigo-500',
    cardBg: 'bg-indigo-50/95',
    cardBorder: 'border-indigo-300',
    cardBorderStrong: 'border-indigo-500',
    accentText: 'text-indigo-800',
    selectedCardBorder: 'border-indigo-500 ring-2 ring-indigo-200',
    selectedCardBg: 'bg-indigo-50/60',
  },
  orange: {
    dot: 'bg-orange-500',
    cardBg: 'bg-orange-50/95',
    cardBorder: 'border-orange-300',
    cardBorderStrong: 'border-orange-500',
    accentText: 'text-orange-800',
    selectedCardBorder: 'border-orange-500 ring-2 ring-orange-200',
    selectedCardBg: 'bg-orange-50/60',
  },
};

export const COURSE_CANVAS_COLORS: Readonly<
  Record<CourseColorKey, { bg: string; border: string; title: string }>
> = {
  emerald: { bg: '#ecfdf5', border: '#6ee7b7', title: '#065f46' },
  sky: { bg: '#f0f9ff', border: '#7dd3fc', title: '#075985' },
  rose: { bg: '#fff1f2', border: '#fda4af', title: '#9f1239' },
  violet: { bg: '#f5f3ff', border: '#c4b5fd', title: '#5b21b6' },
  amber: { bg: '#fffbeb', border: '#fcd34d', title: '#78350f' },
  teal: { bg: '#f0fdfa', border: '#5eead4', title: '#115e59' },
  indigo: { bg: '#eef2ff', border: '#a5b4fc', title: '#3730a3' },
  orange: { bg: '#fff7ed', border: '#fdba74', title: '#9a3412' },
};
