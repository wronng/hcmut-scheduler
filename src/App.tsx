import { useState } from 'react';
import { CourseSidebar } from './components/CourseSidebar';
import { ImportModal } from './components/ImportModal';
import { StatsBar } from './components/StatsBar';
import { TimetableGrid } from './components/TimetableGrid';
import { TopBar } from './components/TopBar';
import { useScheduleState } from './hooks/useScheduleState';

/**
 * Root application component coordinating the header, stats bar, sidebar,
 * interactive timetable grid, ĐKMH import modal, and clipboard toast.
 */
export function App() {
  const {
    courses,
    selectedGroupByCourse,
    weekFilter,
    setWeekFilter,
    availableWeeks,
    activeSessions,
    allSelectedSessions,
    activeConflictMap,
    candidateConflictsByGroupId,
    stats,
    suggestions,
    totalFilteredOut,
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
    importDkmhText,
    resetToSample,
    formatSelectedCodes,
  } = useScheduleState();

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  return (
    <div className="flex min-h-screen flex-col bg-slate-100/70 text-slate-900">
      <TopBar
        suggestions={suggestions}
        hasSelectedGroups={stats.selectedCourseCount > 0}
        copied={copied}
        onOpenImport={() => setIsImportOpen(true)}
        onApplySuggestion={applySuggestion}
        onClearAll={clearSelection}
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
          totalFilteredOut={totalFilteredOut}
          candidateConflictsByGroupId={candidateConflictsByGroupId}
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
        onClose={() => setIsImportOpen(false)}
        onImport={(rawText, mode) => {
          const result = importDkmhText(rawText, mode);
          if (result.courses.length > 0) {
            showToast(
              `Đã nạp ${result.courses.length} môn (bỏ ${result.totalFilteredOut} lớp CC/A)`,
            );
          }
          return result;
        }}
        onResetSample={() => {
          resetToSample();
          showToast('Đã khôi phục dữ liệu mẫu HCMUT');
        }}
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
