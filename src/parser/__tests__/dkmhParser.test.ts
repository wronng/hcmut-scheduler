import { describe, expect, it } from 'vitest';
import { mergeCourses, parseDkmhText } from '../dkmhParser';
import { formatWeeks, parseWeekString } from '../weekFormatter';

const USER_TR2041_RAW = `TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
CC01_CC01\t63/80\tTA\tCC01\t\tCC01\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- 2 3 - - - - - - - - - - - - -\tB1-212\t1\t\t-23--6789-123456--------------
Thứ 4\t- 2 3 4 - - - - - - - - - - - -\tC4-502\t1\t\t123--6789-12345678------------
A01_A01\t20/40\tV\tA01\t\tA01\t\t40\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tB1-101\t1\t\t123--6789-12345678------------
L01_L01\t43/80\tV\tL01\t\tL01\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-102\t2\t\t123--6789-12345678------------
Thứ 4\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\t\t-23--6789-123456--------------
L02_L02\t42/80\tV\tL02\t\tL02\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- - - - - - - - - 10 11 - - - - -\tBK.B1-308\t2\t\t-23--6789-123456--------------
Thứ 4\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-107\t2\t\t123--6789-12345678------------
TT01\t15/20\tV\tTT01\t\tTT01\t\t20\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 5\t- 2 3 4 - - - - - - - - - - - -\tC1-102\t1\tTT\t123--6789-12345678------------`;

describe('weekFormatter', () => {
  it('decodes HCMUT week strings into 1-based week numbers', () => {
    expect(parseWeekString('123--6789-12345678------------')).toEqual([
      1, 2, 3, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18,
    ]);
    expect(parseWeekString('-23--6789-123456--------------')).toEqual([
      2, 3, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16,
    ]);
  });

  it('formats week arrays into readable compact ranges', () => {
    expect(formatWeeks([1, 2, 3, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18])).toBe(
      '1-3, 6-9, 11-18',
    );
    expect(formatWeeks([12, 14, 16, 18])).toBe('12, 14, 16, 18');
  });
});

describe('dkmhParser', () => {
  it('parses NFD Unicode input, excludes CC and A groups, and keeps L and TT groups', () => {
    const result = parseDkmhText(USER_TR2041_RAW);

    expect(result.courses).toHaveLength(1);
    expect(result.totalFilteredOut).toBe(2);

    const course = result.courses[0];
    expect(course.code).toBe('TR2041');
    expect(course.name).toBe('Kỹ thuật Cơ lưu chất - Nhiệt');
    expect(course.filteredOutCount).toBe(2);
    expect(course.groups.map((group) => group.groupCode)).toEqual([
      'L01_L01',
      'L02_L02',
      'TT01',
    ]);
  });

  it('infers LT and BT roles for paired sessions without explicit BT/TN column', () => {
    const result = parseDkmhText(USER_TR2041_RAW);
    const [l01, l02, tt01] = result.courses[0].groups;

    expect(l01.isPaired).toBe(true);
    expect(l01.sessions[0]).toMatchObject({
      dayOfWeek: 3,
      periods: [10, 11, 12],
      room: 'BK.B3-102',
      campus: 2,
      type: 'LT',
    });
    expect(l01.sessions[1]).toMatchObject({
      dayOfWeek: 4,
      periods: [10, 11],
      room: 'BK.B1-309',
      campus: 2,
      type: 'BT',
    });

    expect(l02.sessions[0].type).toBe('BT');
    expect(l02.sessions[1].type).toBe('LT');
    expect(tt01.isPaired).toBe(false);
    expect(tt01.sessions[0].type).toBe('TT');
  });

  it('emits warnings for unscheduled rows and merges courses preserving color', () => {
    const withUnknown = `CO1005 - Nhập môn điện toán
L01\t50/60\tV\tL01\t\tL01\t\t60\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
--\t- - - - - - - - - - - - - - - -\t\t1\tLT\t12345`;

    const badResult = parseDkmhText(withUnknown);
    expect(badResult.courses).toHaveLength(0);
    expect(badResult.warnings.length).toBeGreaterThan(0);

    const base = parseDkmhText(USER_TR2041_RAW).courses;
    const second = parseDkmhText(
      `MT1009 - Phương pháp tính
L07\t58/80\tV\tL07\t\t\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------`,
    ).courses;

    const merged = mergeCourses(base, second);
    expect(merged.map((course) => course.code)).toEqual(['TR2041', 'MT1009']);
    expect(merged[0].color).not.toBe(merged[1].color);
  });
});
