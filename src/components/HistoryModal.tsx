import { useState } from 'react';
import { BookmarkPlus, History, RotateCcw, Trash2, X } from 'lucide-react';
import type { ScheduleHistoryEntry } from '../types/schedule';

interface HistoryModalProps {
  isOpen: boolean;
  historyEntries: ScheduleHistoryEntry[];
  hasSelectedGroups: boolean;
  onClose: () => void;
  onSaveSnapshot: (label?: string) => boolean;
  onRestoreSnapshot: (entryId: string) => void;
  onDeleteSnapshot: (entryId: string) => void;
  onClearHistory: () => void;
}

/**
 * Modal for saving, browsing, and restoring timetable selection history snapshots.
 */
export function HistoryModal({
  isOpen,
  historyEntries,
  hasSelectedGroups,
  onClose,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onClearHistory,
}: HistoryModalProps) {
  const [label, setLabel] = useState('');

  if (!isOpen) {
    return null;
  }

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasSelectedGroups) {
      return;
    }
    const saved = onSaveSnapshot(label);
    if (saved) {
      setLabel('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 id="history-modal-title" className="text-sm font-bold text-slate-900">
                Lịch sử phương án Thời Khóa Biểu
              </h2>
              <p className="text-xs text-slate-500">
                Lưu các phương án để so sánh và khôi phục nhanh bất cứ lúc nào.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng lịch sử"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3"
        >
          <input
            type="text"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Tên phương án (vd: Phương án ưu tiên sáng...)"
            className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!hasSelectedGroups}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Lưu TKB hiện tại
          </button>
        </form>

        <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-5">
          {historyEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              Chưa có lịch sử nào được lưu. Hệ thống tự động ghi lại khi bạn đổi gợi ý nhanh / xóa tất cả, hoặc bạn có thể bấm <strong>Lưu TKB hiện tại</strong> ở trên.
            </div>
          ) : (
            historyEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{entry.label}</span>
                      <span className="text-[11px] text-slate-400">
                        {formatHistoryTime(entry.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                      <span>
                        Môn: <strong>{entry.summary.selectedCourseCount}/{entry.summary.totalCourseCount}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Số ngày: <strong>{entry.summary.studyDaysCount}</strong>
                      </span>
                      <span>•</span>
                      <span
                        className={
                          entry.summary.hardConflictCount > 0
                            ? 'font-semibold text-rose-600'
                            : 'font-semibold text-emerald-700'
                        }
                      >
                        {entry.summary.hardConflictCount > 0
                          ? `Trùng cứng: ${entry.summary.hardConflictCount}`
                          : 'Không trùng cứng'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreSnapshot(entry.id);
                        onClose();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Khôi phục
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(entry.id)}
                      title="Xóa bản lưu này"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {entry.summary.codes.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entry.summary.codes.map((code) => (
                      <span
                        key={code}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
          {historyEntries.length > 0 ? (
            <button
              type="button"
              onClick={onClearHistory}
              className="cursor-pointer text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              Xóa toàn bộ lịch sử
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

function formatHistoryTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return iso;
  }
}
