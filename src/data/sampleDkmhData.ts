/**
 * Sample HCMUT ĐKMH paste data combining the user's TR2041 input with realistic
 * courses matching the reference timetable layout (paired sessions, CC/A filtering,
 * campus transitions CS1-CS2, and alternating even/odd week schedules).
 */
export const SAMPLE_DKMH_TEXT = `TR2013 - Kết cấu ô tô
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
CC01_CC01\t40/45\tTA\tCC01\t\tCC01\t\t45\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- 2 3 4 - - - - - - - - - - - -\tB1-204\t1\tLT\t123--6789-12345678------------
A01_A01\t32/40\tV\tA01\t\tA01\t\t40\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- 2 3 - - - - - - - - - - - - -\tB4-301\t1\tLT\t123--6789-12345678------------
L01_L01\t21/25\tV\tL01\t\tL01\t\t50\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 4\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - 8 9 - - - - - - -\tBK.B1-308\t2\tLT\t123--6789-12345678------------
L01_L02\t21/25\tV\tL01\t\tL02\t\t50\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 5\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - 8 9 - - - - - - -\tBK.B1-308\t2\tLT\t123--6789-12345678------------
L02_L03\t21/25\tV\tL02\t\tL03\t\t50\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 5\t- - - - - - - - 9 10 11 12 - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\tLT\t123--6789-12345678------------
L02_L04\t21/25\tV\tL02\t\tL04\t\t50\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- - - - - - - 8 9 10 11 - - - - -\tC3-109.4\t1\tTN\t--------9-1-3-5-7-------------
Thứ 6\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\tLT\t123--6789-12345678------------

MT1009 - Phương pháp tính
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
CC01_CC01\t65/70\tTA\tCC01\t\tCC01\t\t70\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tB1-305\t1\tLT\t123--6789-12345678------------
L07\t58/80\tV\tL07\t\t\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------
L08\t44/80\tV\tL08\t\t\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 5\t- 2 3 - - - - - - - - - - - - -\tBK.B1-211\t2\tLT\t123--6789-12345678------------

TR2041 - Kỹ thuật Cơ lưu chất - Nhiệt
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
CC01_CC01\t63/80\tTA\tCC01\t\tCC01\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- 2 3 - - - - - - - - - - - - -\tB1-212\t1\t\t-23--6789-123456--------------
Thứ 4\t- 2 3 4 - - - - - - - - - - - -\tC4-502\t1\t\t123--6789-12345678------------
L01_L01\t43/80\tV\tL01\t\tL01\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-102\t2\t\t123--6789-12345678------------
Thứ 4\t- - - - - - - - - 10 11 - - - - -\tBK.B1-309\t2\t\t-23--6789-123456--------------
L02_L02\t42/80\tV\tL02\t\tL02\t\t80\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- - - - - - - - - 10 11 - - - - -\tBK.B1-308\t2\t\t-23--6789-123456--------------
Thứ 4\t- - - - - - - - - 10 11 12 - - - -\tBK.B3-107\t2\t\t123--6789-12345678------------

ME1005 - Thực tập cơ khí
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
L01\t25/30\tV\tL01\t\tL01\t\t30\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- 2 3 4 5 6 - - - - - - - - - -\tC1-XCK\t1\tTT\t--------9012-45---------------
L02\t24/30\tV\tL02\t\tL02\t\t30\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 4\t- 2 3 4 5 6 - - - - - - - - - -\tC1-XCK\t1\tTT\t--------9012-45---------------

TR2007 - Thí nghiệm kỹ thuật ô tô
Nhóm lớp\tDK/ Sĩ số\tNgôn ngữ\tNhóm LT\tGiảng viên\tNhóm BT\tGiảng viên BT/TN\tSĩ số LT\t#
L01_L01\t18/20\tV\tL01\t\tL01\t\t40\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 2\t- - - 4 5 - - - - - - - - - - -\tBK.B1-306\t2\tLT\t123--6789-12345678------------
Thứ 5\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t-----------2-4-6-8------------
L02_L02\t19/20\tV\tL02\t\tL02\t\t40\t
Thứ\tTiết\tPhòng\tCS\tBT/TN\tTuần học
Thứ 3\t- - - 4 5 - - - - - - - - - - -\tBK.B1-306\t2\tLT\t123--6789-12345678------------
Thứ 6\t- 2 3 4 5 - - - - - - - - - - -\tC3-109.3\t1\tTN\t-----------2-4-6-8------------`;
