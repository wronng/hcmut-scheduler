import { describe, expect, it } from 'vitest';
import {
  isClassAGroup,
  isClassCCGroup,
  mergeCourses,
  parseDkmhText,
} from '../dkmhParser';
import { formatWeeks, parseWeekString } from '../weekFormatter';

const TABULAR_TR2041_RAW = `TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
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

const MYBK_FULLPAGE_SAMPLE = `[ĐĂNG KÝ MÔN HỌC](https://mybk.hcmut.edu.vn/dkmh/dangKyMonHocForm.action)
[Đăng xuất](https://mybk.hcmut.edu.vn/dkmh/dangKyMonHocForm.action#)
Xem Lịch sử đăng ký/Kết quả hậu kiểm
[Nguyễn Phan Minh Hải (2513684)](https://mybk.hcmut.edu.vn/dkmh/dangKyMonHocForm.action#)
ĐĂNG KÝ/ HIỆU CHỈNH (HK262_D2) Đăng ký bổ sung - Hiểu chỉnh môn học học kỳ 2/2026-2027 đợt 2 và Kết quả đợt 1 (Sinh viên - Học viên)
Lịch đăng ký
#
Từ ngày
Đến ngày
08/12/2026 14:00
16/12/2026 07:00
Chọn môn học đăng ký
STT
Mã MH
Tên MH
Số tín chỉ
BB/TC
1
SA0004
Sinh hoạt sinh viên định kỳ
0.0
SA0004 - Sinh hoạt sinh viên định kỳ
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
A01
578/800
V
A01
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 6
- - 3 4 - - - - - - - - - - - -
A5-HTA5
1
----------------7-------------
A04
777/800
V
A04
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 7
- - 3 4 - - - - - - - - - - - -
A5-HTA5
1
----------------7-------------
L03
290/800
V
L03
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 4
- - - - - - - 8 9 - - - - - - -
DHQG-HT.TRANCHID
2
----------------7-------------
Phiếu đăng ký
Danh sách đã đăng ký
1
ME1005 - Thựctập cơkhí đại cương1
1.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L03
25/25
V
L03
25
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 5
- - - - - - - 8 9 10 11 12 - - - -
C1-XCK
1
--------9012-45---------------
2
TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
4.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L01_L01
61/80
V
L01
L01
80
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 3
- - - - - - - - - 10 11 12 - - - -
BK.B3-102
2
123--6789-12345678------------
Thứ 4
- - - - - - - - - 10 11 - - - - -
BK.B1-309
2
-23--6789-123456--------------
3
TR2007 - Kết cấu độngcơ đốt trong
3.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L01_L01
25/25
V
L01
L01
50
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 2
- - - 4 5 - - - - - - - - - - -
BK.B1-306
2
123--6789-12345678------------
Thứ 5
- 2 3 4 5 6 - - - - - - - - - -
C3-109.3
1
-----------2-4-6-8------------
4
TR2013 - Kết cấu ô tô
3.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L01_L02
25/25
V
L01
L02
50
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 5
- 2 3 4 5 - - - - - - - - - - -
C3-109.3
1
--------9-1-3-5-7-------------
Thứ 6
- - - - - - - 8 9 - - - - - - -
BK.B1-308
2
123--6789-12345678------------
5
MT1009 - Phương pháp tính
3.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L02
74/120
V
L02
120
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 6
- - - - - - - - - 10 11 - - - - -
BK.B6-412
2
123--6789-12345678------------
6
SP1033 - K/tế Chính Trị Mac-lênin
2.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L06
300/300
V
L06
300
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 2
- - - - - - - 8 9 - - - - - - -
BK.B1-GDBK.B1
2
123--6789-12345---------------
7
SA0004 - Sinh hoạt sinh viên định kỳ
0.0
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
L03
290/800
V
L03
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 4
- - - - - - - 8 9 - - - - - - -
DHQG-HT.TRANCHID
2
----------------7-------------
Tổng số tín chỉ đăng ký: 16.0 (Dự thính: 0)Tổng số môn đăng ký: 7
Version 2.0.2
Copyright © 2014-2016 Phòng đào tạo, Đại học Bách Khoa TP.HCM
Chọn môn học đăng ký
STT
Mã MH
Tên MH
Số tín chỉ
BB/TC
1
ME1005
Thựctập cơkhí đại cương1
1.0
ME1005 - Thựctập cơkhí đại cương1
Nhóm lớp
DK/ Sĩ số
Ngôn ngữ
Nhóm LT
Giảng viên
Nhóm BT
Giảng viên BT/TN
Sĩ số LT
#
CC01
10/25
TA
CC01
25
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 4
- - - - - - - 8 9 10 11 12 - - - -
C1-XCK
1
---------------678901---------
L01
25/25
V
L01
25
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 6
- - - - - - - 8 9 10 11 12 - - - -
C1-XCK
1
--------9012-45---------------
L03
25/25
V
L03
25
Thứ
Tiết
Phòng
CS
BT/TN
Tuần học
Thứ 5
- - - - - - - 8 9 10 11 12 - - - -
C1-XCK
1
--------9012-45---------------`;

describe('weekFormatter', () => {
  it('decodes HCMUT week strings including 20+ weeks and single weeks', () => {
    expect(parseWeekString('123--6789-12345678------------')).toEqual([
      1, 2, 3, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18,
    ]);
    expect(parseWeekString('----------------7-------------')).toEqual([17]);
    expect(parseWeekString('---------------678901---------')).toEqual([
      16, 17, 18, 19, 20, 21,
    ]);
  });

  it('formats week arrays into readable compact ranges', () => {
    expect(formatWeeks([1, 2, 3, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18])).toBe(
      '1-3, 6-9, 11-18',
    );
    expect(formatWeeks([17])).toBe('17');
  });
});

describe('dkmhParser', () => {
  it('keeps ALL class groups (CC, A, L, TT) and classifies A and CC accurately', () => {
    const result = parseDkmhText(TABULAR_TR2041_RAW);

    expect(result.courses).toHaveLength(1);
    expect(result.classACount).toBe(1);
    expect(result.classCCCount).toBe(1);
    expect(result.totalGroups).toBe(5);

    const course = result.courses[0];
    expect(course.code).toBe('TR2041');
    expect(course.groups.map((group) => group.groupCode)).toEqual([
      'CC01_CC01',
      'A01_A01',
      'L01_L01',
      'L02_L02',
      'TT01',
    ]);
    expect(isClassCCGroup(course.groups[0])).toBe(true);
    expect(isClassAGroup(course.groups[1])).toBe(true);
    expect(isClassAGroup(course.groups[2])).toBe(false);
  });

  it('parses full-page newline-separated MyBK paste with deduplication across repeated sections', () => {
    const result = parseDkmhText(MYBK_FULLPAGE_SAMPLE);

    expect(result.courses.map((course) => course.code)).toEqual([
      'SA0004',
      'ME1005',
      'TR2041',
      'TR2007',
      'TR2013',
      'MT1009',
      'SP1033',
    ]);

    const sa0004 = result.courses.find((course) => course.code === 'SA0004')!;
    expect(sa0004.groups.map((group) => group.groupCode)).toEqual(['A01', 'A04', 'L03']);
    expect(sa0004.groups[1].sessions[0]).toMatchObject({
      dayOfWeek: 7,
      periods: [3, 4],
      room: 'A5-HTA5',
      campus: 1,
      weeks: [17],
    });

    const me1005 = result.courses.find((course) => course.code === 'ME1005')!;
    expect(me1005.groups.map((group) => group.groupCode)).toEqual(['L03', 'CC01', 'L01']);
    expect(me1005.groups[1].sessions[0]).toMatchObject({
      dayOfWeek: 4,
      periods: [8, 9, 10, 11, 12],
      room: 'C1-XCK',
      campus: 1,
      type: 'TT',
      weeks: [16, 17, 18, 19, 20, 21],
    });

    const tr2041 = result.courses.find((course) => course.code === 'TR2041')!;
    expect(tr2041.groups[0].isPaired).toBe(true);
    expect(tr2041.groups[0].sessions[0].type).toBe('LT');
    expect(tr2041.groups[0].sessions[1].type).toBe('BT');
  });

  it('merges groups by groupCode when importing additional courses', () => {
    const first = parseDkmhText(`TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
L01_L01\t43/80\tV\tL01\t\tL01\t\t80\t
Thứ 3\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-102\t2\t\t123--6789-12345678------------`).courses;

    const second = parseDkmhText(`TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
L02_L02\t42/80\tV\tL02\t\tL02\t\t80\t
Thứ 4\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-107\t2\t\t123--6789-12345678------------
MT1009 - Phương pháp tính
L07\t58/80\tV\tL07\t\t\t\t80\t
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------`).courses;

    const merged = mergeCourses(first, second);
    expect(merged.map((course) => course.code)).toEqual(['TR2041', 'MT1009']);
    expect(merged[0].groups.map((group) => group.groupCode)).toEqual(['L01_L01', 'L02_L02']);
  });
});
