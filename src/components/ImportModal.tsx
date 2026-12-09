import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardPaste, FileText, X } from 'lucide-react';
import { parseDkmhText } from '../parser/dkmhParser';
import type { ImportMode, ParseResult } from '../types/schedule';

interface ImportModalProps {
  isOpen: boolean;
  hasExistingCourses: boolean;
  onClose: () => void;
  onImport: (rawText: string, mode: ImportMode) => ParseResult;
}

/**
 * Course registration data import dialog supporting direct Ctrl+A / Ctrl+C
 * paste from MyBK ĐKMH pages, preserving all class groups (A, CC, L, TT, TN, ...).
 */
export function ImportModal({
  isOpen,
  hasExistingCourses,
  onClose,
  onImport,
}: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<ImportMode>('merge');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) {
      return null;
    }
    return parseDkmhText(rawText);
  }, [rawText]);

  if (!isOpen) {
    return null;
  }

  const otherGroupsCount = preview
    ? Math.max(0, preview.totalGroups - preview.classACount - preview.classCCCount)
    : 0;

  const handleSubmit = () => {
    if (!rawText.trim()) {
      setSubmitError('Vui lòng dán nội dung từ trang ĐĂNG KÝ MÔN HỌC (MyBK) trước khi áp dụng.');
      return;
    }
    const result = onImport(rawText, hasExistingCourses ? mode : 'replace');
    if (result.courses.length === 0) {
      setSubmitError(
        result.warnings[0] ??
          'Không nhận diện được môn học hợp lệ. Bạn hãy Ctrl+A rồi Ctrl+C toàn bộ trang ĐKMH và dán lại.',
      );
      return;
    }
    setSubmitError(null);
    setRawText('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 id="import-modal-title" className="text-sm font-bold text-slate-900">
                Đăng ký môn học — Nhập dữ liệu MyBK
              </h2>
              <p className="text-xs text-slate-500">
                Dán dữ liệu từ trang ĐKMH MyBK (giữ lại tất cả lớp A, CC, L...).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại đăng ký môn học"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          {hasExistingCourses ? (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="accent-indigo-600"
                />
                Thêm / gộp nhóm lớp vào danh sách hiện tại
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="accent-indigo-600"
                />
                Thay thế toàn bộ danh sách
              </label>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-800">
              <ClipboardPaste className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Cách nhập:</strong> Mở trang ĐKMH trên MyBK → nhấn{' '}
                <kbd className="rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-900 shadow-2xs">Ctrl+A</kbd> →{' '}
                <kbd className="rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-900 shadow-2xs">Ctrl+C</kbd> → nhấn vào ô bên dưới rồi{' '}
                <kbd className="rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-900 shadow-2xs">Ctrl+V</kbd> (dán).
              </span>
            </div>
          )}

          <textarea
            value={rawText}
            onChange={(event) => {
              setRawText(event.target.value);
              setSubmitError(null);
            }}
            rows={12}
            autoFocus
            placeholder={`Dán nội dung copy từ trang ĐKMH MyBK vào đây...\nCó thể dán nhiều môn hoặc nhiều trang liên tiếp, hệ thống tự lọc phần thừa và giữ lại tất cả các lớp A, CC, L, TT, TN.`}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />

          {preview ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-medium text-slate-700">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Nhận diện: <strong>{preview.courses.length}</strong> môn
                </span>
                <span>
                  Tổng nhóm lớp: <strong>{preview.totalGroups}</strong>
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600">
                  Lớp L/khác: <strong>{otherGroupsCount}</strong>
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600">
                  Lớp A: <strong>{preview.classACount}</strong>
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600">
                  Lớp CC: <strong>{preview.classCCCount}</strong>
                </span>
              </div>

              {preview.warnings.length > 0 ? (
                <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-amber-700">
                  {preview.warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {submitError ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Áp dụng vào TKB
          </button>
        </div>
      </div>
    </div>
  );
}
