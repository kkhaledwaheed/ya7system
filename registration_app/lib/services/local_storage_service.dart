import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/app_models.dart';

class LocalStorageService {
  static const String _userKey = 'ya_edu_user';
  static const String _selectedYearKey = 'ya_edu_selected_year';
  static const String _selectedTermKey = 'ya_edu_selected_term';
  static const String _cachedYearsKey = 'ya_edu_cached_years';
  static const String _cachedGroupsKey = 'ya_edu_cached_groups';
  static const String _cachedStudentsKey = 'ya_edu_cached_students';
  static const String _pendingStudentsKey = 'ya_edu_pending_students';
  static const String _pendingAttendanceKey = 'ya_edu_pending_attendance';
  static const String _lastSyncTimeKey = 'ya_edu_last_sync_time';
  static const String _manualOfflineKey = 'ya_edu_manual_offline';
  static const String _apiBaseUrlKey = 'ya_edu_api_base_url';

  Future<SharedPreferences> get _prefs => SharedPreferences.getInstance();

  Future<String?> loadApiBaseUrl() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_apiBaseUrlKey)?.trim();
    if (raw == null || raw.isEmpty) return null;
    return raw;
  }

  Future<void> saveApiBaseUrl(String? url) async {
    final prefs = await _prefs;
    final trimmed = url?.trim();
    if (trimmed == null || trimmed.isEmpty) {
      await prefs.remove(_apiBaseUrlKey);
    } else {
      await prefs.setString(_apiBaseUrlKey, trimmed);
    }
  }

  Future<AppUser?> loadUser() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_userKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return AppUser.fromJson(
        Map<String, dynamic>.from(jsonDecode(raw) as Map),
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> saveUser(AppUser? user) async {
    final prefs = await _prefs;
    if (user == null) {
      await prefs.remove(_userKey);
    } else {
      await prefs.setString(_userKey, jsonEncode(user.toJson()));
    }
  }

  Future<String?> loadSelectedYear() async {
    final prefs = await _prefs;
    return prefs.getString(_selectedYearKey);
  }

  Future<void> saveSelectedYear(String? year) async {
    final prefs = await _prefs;
    if (year == null || year.isEmpty) {
      await prefs.remove(_selectedYearKey);
    } else {
      await prefs.setString(_selectedYearKey, year);
    }
  }

  Future<String> loadSelectedTerm() async {
    final prefs = await _prefs;
    return prefs.getString(_selectedTermKey) ?? '1';
  }

  Future<void> saveSelectedTerm(String term) async {
    final prefs = await _prefs;
    await prefs.setString(_selectedTermKey, term);
  }

  Future<bool> loadManualOfflineMode() async {
    final prefs = await _prefs;
    return prefs.getBool(_manualOfflineKey) ?? false;
  }

  Future<void> saveManualOfflineMode(bool value) async {
    final prefs = await _prefs;
    await prefs.setBool(_manualOfflineKey, value);
  }

  Future<DateTime?> loadLastSyncTime() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_lastSyncTimeKey);
    if (raw == null || raw.isEmpty) return null;
    return DateTime.tryParse(raw);
  }

  Future<void> saveLastSyncTime(DateTime time) async {
    final prefs = await _prefs;
    await prefs.setString(_lastSyncTimeKey, time.toIso8601String());
  }

  Future<DatabaseSnapshot> loadCachedSnapshot() async {
    final prefs = await _prefs;

    final years = prefs.getStringList(_cachedYearsKey) ?? <String>[];

    final groupsRaw = prefs.getString(_cachedGroupsKey);
    List<StudyGroup> groups = [];
    if (groupsRaw != null && groupsRaw.isNotEmpty) {
      try {
        final decoded = jsonDecode(groupsRaw) as List;
        groups = decoded
            .whereType<Map>()
            .map((g) => StudyGroup.fromJson(Map<String, dynamic>.from(g)))
            .toList();
      } catch (_) {}
    }

    final studentsRaw = prefs.getString(_cachedStudentsKey);
    List<StudentRecord> students = [];
    if (studentsRaw != null && studentsRaw.isNotEmpty) {
      try {
        final decoded = jsonDecode(studentsRaw) as List;
        students = decoded
            .whereType<Map>()
            .map((s) => StudentRecord.fromJson(Map<String, dynamic>.from(s)))
            .toList();
      } catch (_) {}
    }

    return DatabaseSnapshot(years: years, groups: groups, students: students);
  }

  Future<void> saveCachedSnapshot(DatabaseSnapshot snapshot) async {
    final prefs = await _prefs;
    await prefs.setStringList(_cachedYearsKey, snapshot.years);
    await prefs.setString(
      _cachedGroupsKey,
      jsonEncode(snapshot.groups.map((g) => g.toJson()).toList()),
    );
    await prefs.setString(
      _cachedStudentsKey,
      jsonEncode(snapshot.students.map((s) => s.toJson()).toList()),
    );
  }

  Future<List<PendingStudentRegistration>> loadPendingStudents() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_pendingStudentsKey);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw) as List;
      return decoded
          .whereType<Map>()
          .map(
            (e) => PendingStudentRegistration.fromJson(
              Map<String, dynamic>.from(e),
            ),
          )
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> savePendingStudents(
    List<PendingStudentRegistration> items,
  ) async {
    final prefs = await _prefs;
    await prefs.setString(
      _pendingStudentsKey,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
  }

  Future<List<PendingAttendanceRecord>> loadPendingAttendance() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_pendingAttendanceKey);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw) as List;
      return decoded
          .whereType<Map>()
          .map(
            (e) => PendingAttendanceRecord.fromJson(
              Map<String, dynamic>.from(e),
            ),
          )
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> savePendingAttendance(
    List<PendingAttendanceRecord> items,
  ) async {
    final prefs = await _prefs;
    await prefs.setString(
      _pendingAttendanceKey,
      jsonEncode(items.map((e) => e.toJson()).toList()),
    );
  }

  Future<void> clearSessionAndCache() async {
    final prefs = await _prefs;
    await prefs.remove(_userKey);
    await prefs.remove(_selectedYearKey);
    await prefs.remove(_selectedTermKey);
    await prefs.remove(_cachedYearsKey);
    await prefs.remove(_cachedGroupsKey);
    await prefs.remove(_cachedStudentsKey);
    await prefs.remove(_lastSyncTimeKey);
    await prefs.remove(_manualOfflineKey);
  }
}
