import { describe, expect, it } from 'vitest';
import { SAMPLE_DKMH_TEXT } from '../../data/sampleDkmhData';
import { parseDkmhText } from '../../parser/dkmhParser';
import { generateQuickSuggestions } from '../autoScheduler';
import {
  detectSessionOverlap,
  evaluateCandidateGroup,
  getAlternativeGroupsForCourse,
} from '../conflictEngine';
import { calculateScheduleStats } from '../statsCalculator';

describe('conflictEngine & statsCalculator', () => {
  const sampleCourses = parseDkmhText(SAMPLE_DKMH_TEXT).courses;

  it('distinguishes hard conflicts (overlapping weeks) from soft conflicts (disjoint weeks)', () => {
    const tr2013 = sampleCourses.find((course) => course.code === 'TR2013')!;
    const tr2007 = sampleCourses.find((course) => course.code === 'TR2007')!;

    // TR2013 L01_L02 has T5 periods 2-5 on odd weeks (9,11,13,15,17)
    // TR2007 L01_L01 has T5 periods 2-5 on even weeks (12,14,16,18)
    const tr2013T5 = tr2013.groups.find((group) => group.groupCode === 'L01_L02')!.sessions[0];
    const tr2007T5 = tr2007.groups.find((group) => group.groupCode === 'L01_L01')!.sessions[1];

    const softOverlap = detectSessionOverlap(tr2013T5, tr2007T5);
    expect(softOverlap?.kind).toBe('soft');
    expect(softOverlap?.overlappingPeriods).toEqual([2, 3, 4, 5]);
    expect(softOverlap?.overlappingWeeks).toEqual([]);

    // ME1005 L01 has T3 periods 2-6 on weeks 9-12, 14-15
    // TR2007 L02_L02 has T3 periods 4-5 on weeks 1-3, 6-9, 11-18 -> overlaps weeks 9,11,12,14,15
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

    // L02_L03 has T6 at CS2 and T5 at CS1; add TR2007 L02_L02 (T6 at CS1) to force CS1+CS2 on T6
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
  it('generates conflict-free suggestions across all 3 optimization modes', () => {
    const sampleCourses = parseDkmhText(SAMPLE_DKMH_TEXT).courses;
    const suggestions = generateQuickSuggestions(sampleCourses);

    expect(suggestions.preferMorning.feasible).toBe(true);
    expect(suggestions.zeroOverlap.feasible).toBe(true);
    expect(suggestions.fewestDays.feasible).toBe(true);

    expect(suggestions.zeroOverlap.softConflictCount).toBe(0);
    expect(suggestions.fewestDays.studyDaysCount).toBeLessThanOrEqual(
      suggestions.preferMorning.studyDaysCount,
    );
    expect(suggestions.preferMorning.afternoonSessionCount).toBeLessThanOrEqual(
      suggestions.fewestDays.afternoonSessionCount,
    );
  });
});
