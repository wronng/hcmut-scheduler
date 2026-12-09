import { describe, expect, it } from 'vitest';
import { parseDkmhText } from '../../parser/dkmhParser';
import { generateQuickSuggestions } from '../autoScheduler';
import {
  detectSessionOverlap,
  evaluateCandidateGroup,
  getAlternativeGroupsForCourse,
} from '../conflictEngine';
import { calculateScheduleStats } from '../statsCalculator';

const SCHEDULER_FIXTURE_RAW = `TR2013 - Kết cấu ô tô
L01_L01\t21/25\tV\tL01\t\tL01\t\t50\t
Thứ 4\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - 8 9 - - - - - - -\tBK.B1-308\t2\tLT\t123--6789-12345678------------
L01_L02\t21/25\tV\tL01\t\tL02\t\t50\t
Thứ 5\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - 8 9 - - - - - - -\tBK.B1-308\t2\tLT\t123--6789-12345678------------
L02_L03\t21/25\tV\tL02\t\tL03\t\t50\t
Thứ 5\t- - - - - - - - 9 10 11 12 - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\tLT\t123--6789-12345678------------
L02_L04\t21/25\tV\tL02\t\tL04\t\t50\t
Thứ 2\t- - - - - - - 8 9 10 11 - - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\tLT\t123--6789-12345678------------

MT1009 - Phương pháp tính
L07\t58/80\tV\tL07\t\t\t\t80\t
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------
L08\t44/80\tV\tL08\t\t\t\t80\t
Thứ 5\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------

TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
L01_L01\t43/80\tV\tL01\t\tL01\t\t80\t
Thứ 3\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-102\t2\t\t123--6789-12345678------------
Thứ 4\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\t\t-23--6789-123456--------------
L02_L02\t42/80\tV\tL02\t\tL02\t\t80\t
Thứ 3\t- - - - - - - - - 10 11 - - - - -\tBK.B1-308\t2\t\t-23--6789-123456--------------
Thứ 4\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-107\t2\t\t123--6789-12345678------------

ME1005 - Thực tập cơ khí
L01\t25/30\tV\tL01\t\tL01\t\t30\t
Thứ 3\t- 2 3 4 5 6 - - - - - - - - - -\tC1-XCK\t1\tTT\t--------9012-45---------------
L02\t24/30\tV\tL02\t\tL02\t\t30\t
Thứ 4\t- 2 3 4 5 6 - - - - - - - - - -\tC1-XCK\t1\tTT\t--------9012-45---------------

TR2007 - Thí nghiệm kỹ thuật ô tô
L01_L01\t18/20\tV\tL01\t\tL01\t\t40\t
Thứ 2\t- - - 4 5 - - - - - - - - - - -\tBK.B1-306\t2\tLT\t123--6789-12345678------------
Thứ 5\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t-----------2-4-6-8------------
L02_L02\t19/20\tV\tL02\t\tL02\t\t40\t
Thứ 3\t- - - 4 5 - - - - - - - - - - -\tBK.B1-306\t2\tLT\t123--6789-12345678------------
Thứ 6\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t-----------2-4-6-8------------`;

describe('conflictEngine & statsCalculator', () => {
  const sampleCourses = parseDkmhText(SCHEDULER_FIXTURE_RAW).courses;

  it('distinguishes hard conflicts (overlapping weeks) from soft conflicts (disjoint weeks)', () => {
    const tr2013 = sampleCourses.find((course) => course.code === 'TR2013')!;
    const tr2007 = sampleCourses.find((course) => course.code === 'TR2007')!;

    const tr2013T5 = tr2013.groups.find((group) => group.groupCode === 'L01_L02')!.sessions[0];
    const tr2007T5 = tr2007.groups.find((group) => group.groupCode === 'L01_L01')!.sessions[1];

    const softOverlap = detectSessionOverlap(tr2013T5, tr2007T5);
    expect(softOverlap?.kind).toBe('soft');
    expect(softOverlap?.overlappingPeriods).toEqual([2, 3, 4, 5]);
    expect(softOverlap?.overlappingWeeks).toEqual([]);

    const me1005 = sampleCourses.find((course) => course.code === 'ME1005')!;
    const me1005L01 = me1005.groups.find((group) => group.groupCode === 'L01')!.sessions[0];
    const tr2007L02 = tr2007.groups.find((group) => group.groupCode === 'L02_L02')!.sessions[0];

    const hardOverlap = detectSessionOverlap(me1005L01, tr2007L02);
    expect(hardOverlap?.kind).toBe('hard');
    expect(hardOverlap?.overlappingPeriods).toEqual([4, 5]);
    expect(hardOverlap?.overlappingWeeks.length).toBeGreaterThan(0);
  });

  it('ignores same-course sessions when evaluating candidate group', () => {
    const tr2041 = sampleCourses.find((course) => course.code === 'TR2041')!;
    const l01 = tr2041.groups[0];
    const l02 = tr2041.groups[1];

    const summary = evaluateCandidateGroup(l02, l01.sessions);
    expect(summary.worstKind).toBeNull();
    expect(summary.hardConflicts).toHaveLength(0);
    expect(summary.softConflicts).toHaveLength(0);
  });

  it('detects CS1-CS2 campus switches within the same day', () => {
    const tr2013 = sampleCourses.find((course) => course.code === 'TR2013')!;
    const tr2013Group = tr2013.groups.find((group) => group.groupCode === 'L02_L03')!;

    const tr2007 = sampleCourses.find((course) => course.code === 'TR2007')!;
    const tr2007Group = tr2007.groups.find((group) => group.groupCode === 'L02_L02')!;

    const stats = calculateScheduleStats(sampleCourses, {
      TR2013: tr2013Group.id,
      TR2007: tr2007Group.id,
    });

    expect(stats.campusSwitchDays).toContain(6);
  });

  it('lists alternative class groups for switching any selected course', () => {
    const tr2007 = sampleCourses.find((course) => course.code === 'TR2007')!;
    const tr2013 = sampleCourses.find((course) => course.code === 'TR2013')!;

    const tr2007Alts = getAlternativeGroupsForCourse(sampleCourses, 'TR2007', tr2007.groups[0].id);
    expect(tr2007Alts.map((group) => group.groupCode)).toEqual(['L02_L02']);

    const tr2013Alts = getAlternativeGroupsForCourse(sampleCourses, 'TR2013', tr2013.groups[0].id);
    expect(tr2013Alts.map((group) => group.groupCode)).toEqual(['L01_L02', 'L02_L03', 'L02_L04']);

    const singleCourseOnly = [{ ...tr2007, groups: [tr2007.groups[0]] }];
    expect(getAlternativeGroupsForCourse(singleCourseOnly, 'TR2007', tr2007.groups[0].id)).toEqual([]);
  });
});

describe('autoScheduler', () => {
  it('generates conflict-free suggestions across all 4 optimization modes', () => {
    const sampleCourses = parseDkmhText(SCHEDULER_FIXTURE_RAW).courses;
    const suggestions = generateQuickSuggestions(sampleCourses);

    expect(suggestions.preferMorning.feasible).toBe(true);
    expect(suggestions.zeroOverlap.feasible).toBe(true);
    expect(suggestions.fewestDays.feasible).toBe(true);
    expect(suggestions.sameCampusPerDay.feasible).toBe(true);

    expect(suggestions.zeroOverlap.softConflictCount).toBe(0);
    expect(suggestions.sameCampusPerDay.campusSwitchCount).toBeLessThanOrEqual(
      suggestions.preferMorning.campusSwitchCount,
    );
    expect(suggestions.sameCampusPerDay.campusSwitchCount).toBeLessThanOrEqual(
      suggestions.fewestDays.campusSwitchCount,
    );
    expect(suggestions.fewestDays.studyDaysCount).toBeLessThanOrEqual(
      suggestions.preferMorning.studyDaysCount,
    );
    expect(suggestions.preferMorning.afternoonSessionCount).toBeLessThanOrEqual(
      suggestions.fewestDays.afternoonSessionCount,
    );
  });
});
