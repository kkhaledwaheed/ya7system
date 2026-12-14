import 'package:flutter/material.dart';

class AppConstants {
  AppConstants._();

  static const String apiBaseUrl =
      'http://107.173.52.132/social/social1/mimi/api.php';

  static const String appTitle = 'YA EDU - نظام التسجيل';

  // Design tokens aligned with YA EDU web system
  static const Color primary = Color(0xFF091426);
  static const Color primaryContainer = Color(0xFF1E293B);
  static const Color secondary = Color(0xFF0051D5);
  static const Color secondaryContainer = Color(0xFF316BF3);
  static const Color secondaryFixed = Color(0xFFDBE1FF);
  static const Color surface = Color(0xFFF8F9FF);
  static const Color surfaceLow = Color(0xFFEFF4FF);
  static const Color surfaceContainer = Color(0xFFE5EEFF);
  static const Color onSurface = Color(0xFF0B1C30);
  static const Color onSurfaceVariant = Color(0xFF45474C);
  static const Color outlineVariant = Color(0xFFC5C6CD);
  static const Color error = Color(0xFFBA1A1A);
  static const Color emerald = Color(0xFF059669);
  static const Color amber = Color(0xFFD97706);

  static const Map<int, String> gradeNames = {
    1: 'الصف الأول الإعدادي',
    2: 'الصف الثاني الإعدادي',
    3: 'الصف الثالث الإعدادي',
  };

  static const Map<String, String> dayNames = {
    'sun': 'الأحد',
    'mon': 'الإثنين',
    'tue': 'الثلاثاء',
    'wed': 'الأربعاء',
    'thu': 'الخميس',
    'fri': 'الجمعة',
    'sat': 'السبت',
  };

  static String gradeLabel(int grade) {
    return gradeNames[grade] ?? 'الصف $grade';
  }

  static String formatGroupDays(String days) {
    if (days.trim().isEmpty) return '';
    return days
        .split(',')
        .map((d) => dayNames[d.trim()] ?? d.trim())
        .where((d) => d.isNotEmpty)
        .join(' - ');
  }

  static String attendanceStatusLabel(String status) {
    switch (status) {
      case 'present':
        return 'حاضر';
      case 'absent':
        return 'غائب';
      case 'excused':
        return 'بإذن غياب';
      default:
        return status;
    }
  }
}
