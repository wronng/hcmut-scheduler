import {
  Check,
  ClipboardCopy,
  FilePlus2,
  History,
  ImageDown,
  Redo2,
  Route,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react';
import type { SuggestionMode, SuggestionResult } from '../types/schedule';

interface TopBarProps {
  suggestions: Record<SuggestionMode, SuggestionResult>;
  hasSelectedGroups: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  copied: boolean;
  onOpenImport: () => void;
  onOpenHistory: () => void;
  onApplySuggestion: (mode: SuggestionMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  onExportImage: () => void;
  onCopyCodes: () => void;
}

/**
 * Application header containing branding, registration import dialog trigger,
 * quick suggestion modes, undo/redo, history, PNG export, clear-all, and copy actions.
 */
export function TopBar({
  suggestions,
  hasSelectedGroups,
  canUndo,
  canRedo,
  historyCount,
  copied,
  onOpenImport,
  onOpenHistory,
  onApplySuggestion,
  onUndo,
  onRedo,
  onClearAll,
  onExportImage,
  onCopyCodes,
}: TopBarProps) {
  return (
    <header className="border-b border-slate-200 bg-white px-4 py-2.5 shadow-xs">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-extrabold tracking-tight text-white shadow-xs">
            BK
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-slate-900">
              Xếp Thời Khóa Biểu HCMUT
            </h1>
            <p className="text-[11px] text-slate-500">Kéo thả hoặc click để chọn lớp</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Đăng ký môn học
          </button>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <SuggestionButton
            result={suggestions.preferMorning}
            activeClass="bg-indigo-600 text-white hover:bg-indigo-700 border-indigo-600 shadow-xs"
            icon={<Sun className="h-3.5 w-3.5 text-amber-300" />}
            label="Ưu tiên sáng"
            onClick={() => onApplySuggestion('preferMorning')}
          />

          <SuggestionButton
            result={suggestions.zeroOverlap}
            activeClass="bg-white text-slate-700 hover:bg-slate-50 border-slate-300"
            icon={<Sparkles className="h-3.5 w-3.5 text-emerald-600" />}
            label="0 trùng tiết"
            onClick={() => onApplySuggestion('zeroOverlap')}
          />

          <SuggestionButton
            result={suggestions.fewestDays}
            activeClass="bg-white text-slate-700 hover:bg-slate-50 border-slate-300"
            icon={<Zap className="h-3.5 w-3.5 text-amber-500" />}
            label="Ít ngày nhất"
            onClick={() => onApplySuggestion('fewestDays')}
          />

          <SuggestionButton
            result={suggestions.sameCampusPerDay}
            activeClass="bg-white text-slate-700 hover:bg-slate-50 border-slate-300"
            icon={<Route className="h-3.5 w-3.5 text-teal-600" />}
            label="Cùng CS/ngày"
            suffixText={
              suggestions.sameCampusPerDay.feasible
                ? ` (${suggestions.sameCampusPerDay.campusSwitchCount} đổi CS)`
                : ''
            }
            onClick={() => onApplySuggestion('sameCampusPerDay')}
          />

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Hoàn tác (Ctrl+Z)"
              aria-label="Hoàn tác"
              className="cursor-pointer rounded-md p-1 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Làm lại (Ctrl+Y)"
              aria-label="Làm lại"
              className="cursor-pointer rounded-md p-1 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <History className="h-3.5 w-3.5 text-slate-500" />
            <span>Lịch sử</span>
            {historyCount > 0 ? (
              <span className="rounded-full bg-indigo-100 px-1.5 text-[10px] font-bold text-indigo-700">
                {historyCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={onExportImage}
            disabled={!hasSelectedGroups}
            title="Lưu thời khóa biểu dưới dạng hình ảnh PNG"
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ImageDown className="h-3.5 w-3.5" />
            Lưu ảnh
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasSelectedGroups}
            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa tất cả
          </button>

          <button
            type="button"
            onClick={onCopyCodes}
            disabled={!hasSelectedGroups}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copied ? 'Đã copy!' : 'Copy mã lớp'}
          </button>
        </div>
      </div>
    </header>
  );
}

interface SuggestionButtonProps {
  result: SuggestionResult;
  activeClass: string;
  icon: React.ReactNode;
  label: string;
  suffixText?: string;
  onClick: () => void;
}

function SuggestionButton({
  result,
  activeClass,
  icon,
  label,
  suffixText,
  onClick,
}: SuggestionButtonProps) {
  const defaultSuffix = result.feasible ? ` (${result.studyDaysCount} ngày)` : '';
  const displaySuffix = suffixText !== undefined ? suffixText : defaultSuffix;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!result.feasible}
      title={
        result.feasible
          ? `${label}: ${result.studyDaysCount} ngày học, ${result.afternoonSessionCount} buổi chiều, ${result.campusSwitchCount} ngày đổi CS`
          : 'Chưa có phương án không trùng cứng cho danh sách môn hiện tại'
      }
      className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 ${
        result.feasible ? activeClass : ''
      }`}
    >
      {icon}
      <span>
        {label}
        {displaySuffix}
      </span>
    </button>
  );
}
