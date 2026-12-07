# Xếp Thời Khóa Biểu HCMUT — Design Document

## 1. Understanding Summary

- **Product:** A client-side web application (**Xếp Thời Khóa Biểu HCMUT**) closely matching the reference UI for interactive course timetable planning.
- **Purpose:** Allow HCMUT students to paste raw course registration data (ĐKMH / MyBK), automatically filter out `CC` and `A` class groups while keeping `L`, `TT`, `TN`, `CN`, etc., visualize sessions on a weekly period grid, drag-and-drop or click to select paired classes (`🔗 Cặp 2 buổi`), detect schedule conflicts (hard same-week vs. soft even/odd week), monitor campus transitions (`CS1`–`CS2`), and generate optimal schedules automatically.
- **Target Users:** HCMUT students planning personal course registration on desktop/laptop browsers.
- **Key Constraints:**
  - 100% client-side execution (no backend, no login, no scraping of MyBK).
  - Handles decomposed Unicode (NFD, e.g. `Thứ 3`, `Nhóm lớp`) from MyBK copy-paste.
  - Excludes only class groups starting with `CC` or `A`; keeps all remaining groups (`L`, `TT`, `TN`, `CN`, etc.).
  - Supports pasting multiple courses at once or merging/updating courses into the existing list.
- **Explicit Non-Goals:** No automated registration submission to MyBK, no cloud multi-device sync, no multi-plan tab comparison or PNG export in this release.

## 2. Assumptions & Non-Functional Requirements

- **Performance:** Parsing and UI updates complete in `< 50 ms`; branch-and-bound auto-suggestions complete in `< 300 ms` with a bounded search node cap (`100,000` nodes).
- **Scale & Persistence:** Single-user personal planning; courses and active selections persist in `localStorage` under `hcmut_scheduler_state_v1` with safe error handling.
- **Security & Privacy:** All text parsing and scheduling run locally in the browser; React JSX rendering prevents XSS.
- **Conflict Behavior:** Users may place conflicting classes on the timetable to compare options (side-by-side layout with red borders for hard conflicts and amber borders for soft even/odd week overlaps). Quick suggestions strictly forbid hard conflicts.
- **Session Type Inference:** Uses explicit `BT/TN` values when present; for paired groups without explicit tags, infers `LT` for the session with more weeks/periods (tie-breaking on the first row) and `BT` for the companion session.

## 3. Decision Log

| # | Decision | Alternatives Considered | Rationale |
|---|----------|------------------------|-----------|
| 1 | **Feature Scope:** Full screenshot parity + ĐKMH paste modal + `localStorage` | Minimal grid-only MVP; Full app + multi-plan comparison + PNG export | Matches all features visible in the reference screenshot while avoiding unnecessary scope creep. |
| 2 | **Class Filter & Import:** Exclude only `CC*` and `A*` groups; support multi-course paste and merge/replace | Keep only `L*` strictly; Replace-only import | Preserves lab/internship groups (`TT`, `TN`, `CN`) alongside `L` groups and lets students build their semester incrementally. |
| 3 | **Architecture:** Vite + React + TypeScript + Tailwind CSS + Vitest | Vanilla HTML/CSS/JS; Next.js | Strong static typing for parser/scheduler correctness, fast Vitest unit tests, and clean component separation without backend overhead. |

## 4. Final Architecture

- `src/types/schedule.ts` — Domain models for courses, class groups, sessions, conflicts, stats, and auto-suggestion results.
- `src/constants/scheduleConstants.ts` — Period time ranges, day labels, color palettes, filter regex, storage keys, and scheduler limits.
- `src/data/sampleDkmhData.ts` — Built-in sample dataset incorporating `TR2041` plus 4 realistic HCMUT courses.
- `src/parser/` — `weekFormatter.ts` and `dkmhParser.ts` for NFC normalization, multi-course parsing, `CC`/`A` filtering, week decoding, and `LT`/`BT`/`TN`/`TT` assignment.
- `src/scheduler/` — `conflictEngine.ts`, `statsCalculator.ts`, and `autoScheduler.ts` for conflict detection, overlap column layout, CS1–CS2 switch metrics, and 3-mode branch-and-bound suggestions.
- `src/hooks/useScheduleState.ts` — Centralized state + `localStorage` persistence.
- `src/components/` — `TopBar`, `StatsBar`, `CourseSidebar`, `TimetableGrid`, and `ImportModal`.

## 5. Verification Strategy

- **Unit Tests (Vitest):** Parser edge cases (NFD accents, `CC`/`A` exclusion, `Tuần học` decoding, `LT`/`BT` inference, merging) and scheduler algorithms (hard vs. soft overlaps, campus switches, 3 suggestion modes).
- **Build & Code Quality:** TypeScript strict compilation (`tsc --noEmit` / `vite build`) and `code-quality-verification` audit across source modules.
- **Live Browser Verification:** End-to-end verification in Chrome DevTools against the running Vite dev server.
