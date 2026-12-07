import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, RotateCcw, X } from 'lucide-react';
import { SAMPLE_DKMH_TEXT } from '../data/sampleDkmhData';
import { parseDkmhText } from '../parser/dkmhParser';
import type { ImportMode, ParseResult } from '../types/schedule';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (rawText: string, mode: ImportMode) => ParseResult;
  onResetSample: () => void;
}

/**
 * Modal dialog for pasting raw HCMUT ĐKMH course tables, previewing filtered CC/A counts,
 * and choosing whether to merge into or replace the current course list.
 */
export function ImportModal({
  isOpen,
  onClose,
  onImport,
  onResetSample,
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

  const totalKeptGroups = preview
    ? preview.courses.reduce((sum, course) => sum + course.groups.length, 0)
    : 0;

  const handleSubmit = () => {
    if (!rawText.trim()) {
      setSubmitError('Vui lòng dán nội dung thời khóa biểu từ trang ĐKMH trước khi áp dụng.');
      return;
    }
    const result = onImport(rawText, mode);
    if (result.courses.length === 0) {
      setSubmitError(
        result.warnings[0] ??
          'Không nhận diện được môn học hợp lệ. Hãy kiểm tra lại định dạng bảng ĐKMH.',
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
                Nhập dữ liệu lớp học phần từ ĐKMH
              </h2>
              <p className="text-xs text-slate-500">
                Tự động loại bỏ các nhóm lớp CC và A, giữ lại lớp L, TT, TN, CN...
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ nhập dữ liệu"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="accent-indigo-600"
                />
                Thêm / cập nhật vào danh sách hiện tại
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_DKMH_TEXT);
                  setSubmitError(null);
                }}
                className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Dán dữ liệu mẫu
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSample();
                  onClose();
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                Khôi phục TKB mẫu
              </button>
            </div>
          </div>

          <textarea
            value={rawText}
            onChange={(event) => {
              setRawText(event.target.value);
              setSubmitError(null);
            }}
            rows={11}
            placeholder={`Dán nguyên bảng từ trang ĐKMH (có thể dán nhiều môn cùng lúc), ví dụ:\nTR2041 - Kỹ thuật Cơ lưu chất - Nhiệt\nNhóm lớp\tDK/ Sĩ số\t...\nL01_L01\t43/80\tV\tL01\t...`}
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
                  Giữ lại: <strong>{totalKeptGroups}</strong> nhóm lớp
                </span>
                <span>
                  Đã bỏ lọc CC/A: <strong>{preview.totalFilteredOut}</strong> nhóm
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
            Hủy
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
