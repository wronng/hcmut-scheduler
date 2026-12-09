import { useEffect, useState } from 'react';
import { CourseSidebar } from './components/CourseSidebar';
import { HistoryModal } from './components/HistoryModal';
import { ImportModal } from './components/ImportModal';
import { StatsBar } from './components/StatsBar';
import { TimetableGrid } from './components/TimetableGrid';
import { TopBar } from './components/TopBar';
import { useScheduleState } from './hooks/useScheduleState';
import { exportTimetableToPng } from './utils/exportTimetableImage';

/**
 * Root application component coordinating the registration dialog on fresh visit,
 * A/CC class filtering, undo/redo, schedule history, PNG export, and interactive grid.
 */
export function App() {
  const {
    courses,
    rawCourseCount,
    selectedGroupByCourse,
    classFilters,
    classACount,
    classCCCount,
    toggleExcludeA,
    toggleExcludeCC,
    weekFilter,
    setWeekFilter,
    availableWeeks,
    activeSessions,
    allSelectedSessions,
    activeConflictMap,
    candidateConflictsByGroupId,
    stats,
    suggestions,
    hoveredGroupKey,
    setHoveredGroupKey,
    dragState,
    startSidebarDrag,
    startGridDrag,
    clearDragState,
    selectGroup,
    toggleGroup,
    deselectCourse,
    removeCourse,
    clearSelection,
    applySuggestion,
    canUndo,
    canRedo,
    undo,
    redo,
    historyEntries,
    saveCurrentToHistory,
    restoreHistoryEntry,
    deleteHistoryEntry,
    clearHistory,
    importDkmhText,
    formatSelectedCodes,
  } = useScheduleState();

  const [isImportOpen, setIsImportOpen] = useState(() => rawCourseCount === 0);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
        return;
      }
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
      } else if (key === 'z') {
        event.preventDefault();
        undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2600);
  };

  const handleCopyCodes = async () => {
    const text = formatSelectedCodes();
    if (!text) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Đã copy danh sách mã lớp vào clipboard!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Không thể truy cập clipboard — hãy kiểm tra quyền trình duyệt.');
    }
  };

  const handleExportImage = () => {
    try {
      const filename = exportTimetableToPng({
        courses,
        activeSessions,
        activeConflictMap,
        stats,
        weekFilter,
      });
      showToast(`Đã lưu ảnh thời khóa biểu (${filename})!`);
    } catch {
      showToast('Không thể xuất ảnh thời khóa biểu trên trình duyệt này.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-100/70 text-slate-900">
      <TopBar
        suggestions={suggestions}
        hasSelectedGroups={stats.selectedCourseCount > 0}
        canUndo={canUndo}
        canRedo={canRedo}
        historyCount={historyEntries.length}
        copied={copied}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onApplySuggestion={applySuggestion}
        onUndo={undo}
        onRedo={redo}
        onClearAll={clearSelection}
        onExportImage={handleExportImage}
        onCopyCodes={handleCopyCodes}
      />

      <StatsBar
        stats={stats}
        availableWeeks={availableWeeks}
        weekFilter={weekFilter}
        onWeekFilterChange={setWeekFilter}
      />

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 p-3 lg:flex-row lg:p-4">
        <CourseSidebar
          courses={courses}
          selectedGroupByCourse={selectedGroupByCourse}
          classFilters={classFilters}
          classACount={classACount}
          classCCCount={classCCCount}
          candidateConflictsByGroupId={candidateConflictsByGroupId}
          onToggleExcludeA={toggleExcludeA}
          onToggleExcludeCC={toggleExcludeCC}
          onToggleGroup={toggleGroup}
          onRemoveCourse={removeCourse}
          onHoverGroup={setHoveredGroupKey}
          onDragStartGroup={startSidebarDrag}
          onDragEndGroup={clearDragState}
        />

        <TimetableGrid
          courses={courses}
          activeSessions={activeSessions}
          allSelectedSessions={allSelectedSessions}
          activeConflictMap={activeConflictMap}
          hoveredGroupKey={hoveredGroupKey}
          dragState={dragState}
          onHoverGroup={setHoveredGroupKey}
          onStartGridDrag={startGridDrag}
          onEndGridDrag={clearDragState}
          onDropGroup={(group) => {
            selectGroup(group.courseCode, group.id);
          }}
          onDeselectCourse={deselectCourse}
        />
      </main>

      <ImportModal
        isOpen={isImportOpen}
        hasExistingCourses={rawCourseCount > 0}
        onClose={() => setIsImportOpen(false)}
        onImport={(rawText, mode) => {
          const result = importDkmhText(rawText, mode);
          if (result.courses.length > 0) {
            showToast(
              `Đã nạp ${result.courses.length} môn (${result.totalGroups} nhóm lớp)`,
            );
          }
          return result;
        }}
      />

      <HistoryModal
        isOpen={isHistoryOpen}
        historyEntries={historyEntries}
        hasSelectedGroups={stats.selectedCourseCount > 0}
        onClose={() => setIsHistoryOpen(false)}
        onSaveSnapshot={(label) => {
          const saved = saveCurrentToHistory(label);
          if (saved) {
            showToast('Đã lưu phương án vào lịch sử!');
          }
          return saved;
        }}
        onRestoreSnapshot={(entryId) => {
          restoreHistoryEntry(entryId);
          showToast('Đã khôi phục phương án từ lịch sử!');
        }}
        onDeleteSnapshot={deleteHistoryEntry}
        onClearHistory={clearHistory}
      />

      {toastMessage ? (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}

export default App;
