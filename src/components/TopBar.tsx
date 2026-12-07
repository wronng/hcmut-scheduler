import {
  Check,
  ClipboardCopy,
  FilePlus2,
  Link2,
  Sparkles,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import type { SuggestionMode, SuggestionResult } from '../types/schedule';

interface TopBarProps {
  suggestions: Record<SuggestionMode, SuggestionResult>;
  hasSelectedGroups: boolean;
  copied: boolean;
  onOpenImport: () => void;
  onApplySuggestion: (mode: SuggestionMode) => void;
  onClearAll: () => void;
  onCopyCodes: () => void;
}

/**
 * Application header containing branding, ĐKMH import trigger, 3 quick suggestion buttons,
 * clear-all action, and class code copy button.
 */
export function TopBar({
  suggestions,
  hasSelectedGroups,
  copied,
  onOpenImport,
  onApplySuggestion,
  onClearAll,
  onCopyCodes,
}: TopBarProps) {
  return (
    <header className="border-b border-slate-200 bg-white px-4 py-2.5 shadow-xs">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5 xl:flex-nowrap">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-extrabold tracking-tight text-white shadow-xs">
            BK
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-slate-900">
              Xếp Thời Khóa Biểu HCMUT
            </h1>
            <p className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
              <span>Kéo thả hoặc click để chọn lớp</span>
              <span>•</span>
              <span>Các lớp</span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">
                <Link2 className="h-2.5 w-2.5" />
                Cặp 2 buổi
              </span>
              <span>tự động đi cùng nhau</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Nhập ĐKMH
          </button>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <span className="whitespace-nowrap text-xs font-medium text-slate-500">Gợi ý nhanh:</span>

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

          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasSelectedGroups}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa tất cả
          </button>

          <button
            type="button"
            onClick={onCopyCodes}
            disabled={!hasSelectedGroups}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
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
  onClick: () => void;
}

function SuggestionButton({
  result,
  activeClass,
  icon,
  label,
  onClick,
}: SuggestionButtonProps) {
  const daySuffix = result.feasible ? ` (${result.studyDaysCount} ngày)` : ' (Không khả thi)';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!result.feasible}
      title={
        result.feasible
          ? `${label}: ${result.studyDaysCount} ngày học, ${result.afternoonSessionCount} buổi chiều, ${result.campusSwitchCount} ngày đổi CS`
          : 'Không tìm được phương án không trùng cứng cho tập môn hiện tại'
      }
      className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 ${
        result.feasible ? activeClass : ''
      }`}
    >
      {icon}
      <span>
        {label}
        {daySuffix}
      </span>
    </button>
  );
}
