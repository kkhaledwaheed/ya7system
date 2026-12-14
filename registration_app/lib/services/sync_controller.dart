import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';
import '../core/constants.dart';
import '../models/app_models.dart';
import 'api_service.dart';
import 'local_storage_service.dart';

class ActionOutcome {
  final bool savedOnline;
  final String message;
  final String? assignedStudentId;

  const ActionOutcome({
    required this.savedOnline,
    required this.message,
    this.assignedStudentId,
  });
}

class SyncController extends ChangeNotifier {
  final ApiService _api;
  final LocalStorageService _storage;
  final Connectivity _connectivity;

  SyncController({
    ApiService? api,
    LocalStorageService? storage,
    Connectivity? connectivity,
  })  : _api = api ?? ApiService(),
        _storage = storage ?? LocalStorageService(),
        _connectivity = connectivity ?? Connectivity();

  bool _initialized = false;
  bool _isLoading = false;
  bool _isSyncing = false;
  bool _isCheckingConnection = false;
  bool _isOnline = false;
  bool _manualOfflineMode = false;
  bool _promptQueued = false;

  AppUser? _user;
  String? _selectedYear;
  String _selectedTerm = '1';
  DateTime? _lastSyncTime;

  List<String> _years = [];
  List<StudyGroup> _groups = [];
  List<StudentRecord> _serverStudents = [];
  List<PendingStudentRegistration> _pendingStudents = [];
  List<PendingAttendanceRecord> _pendingAttendance = [];

  StreamSubscription<List<ConnectivityResult>>? _connectivitySub;

  /// Fired whenever the app starts/resumes or regains internet with pending items.
  final StreamController<void> _syncPromptController =
      StreamController<void>.broadcast();
  Stream<void> get onSyncPromptNeeded => _syncPromptController.stream;

  bool get initialized => _initialized;
  bool get isLoading => _isLoading;
  bool get isSyncing => _isSyncing;
  bool get isCheckingConnection => _isCheckingConnection;
  bool get isOnline => _isOnline;
  bool get manualOfflineMode => _manualOfflineMode;
  bool get canUseNetwork => _isOnline && !_manualOfflineMode;
  String get apiBaseUrl => _api.baseUrl;

  AppUser? get user => _user;
  bool get isLoggedIn => _user != null;
  String? get selectedYear => _selectedYear;
  String get selectedTerm => _selectedTerm;
  DateTime? get lastSyncTime => _lastSyncTime;

  List<String> get years => List.unmodifiable(_years);
  List<StudyGroup> get groups => List.unmodifiable(_groups);
  List<PendingStudentRegistration> get pendingStudents =>
      List.unmodifiable(_pendingStudents);
  List<PendingAttendanceRecord> get pendingAttendance =>
      List.unmodifiable(_pendingAttendance);

  int get pendingCount => _pendingStudents.length + _pendingAttendance.length;
  bool get hasPendingData => pendingCount > 0;

  /// Combines server-cached students with locally queued (not yet synced) students.
  List<StudentRecord> get allStudents {
    final localOnes =
        _pendingStudents.map((p) => p.toLocalStudentRecord()).toList();
    return [...localOnes, ..._serverStudents];
  }

  List<StudentRecord> studentsForCurrentYear() {
    final yr = _selectedYear;
    if (yr == null || yr.isEmpty) return allStudents;
    return allStudents.where((s) => s.year == yr).toList();
  }

  List<StudyGroup> groupsForCurrentYear({int? grade}) {
    final yr = _selectedYear;
    return _groups.where((g) {
      final matchesYear = yr == null || yr.isEmpty || g.year == yr;
      final matchesGrade = grade == null || g.grade == grade;
      return matchesYear && matchesGrade;
    }).toList();
  }

  String groupNameById(int? groupId) {
    if (groupId == null) return 'بدون مجموعة';
    for (final g in _groups) {
      if (g.id == groupId) return g.name;
    }
    return 'مجموعة #$groupId';
  }

  Future<void> initialize() async {
    if (_initialized) return;
    _isLoading = true;
    notifyListeners();

    final savedBaseUrl = await _storage.loadApiBaseUrl();
    if (savedBaseUrl != null && savedBaseUrl.isNotEmpty) {
      _api.baseUrl = ApiService.normalizeBaseUrl(savedBaseUrl);
    }

    _user = await _storage.loadUser();
    _selectedYear = await _storage.loadSelectedYear();
    _selectedTerm = await _storage.loadSelectedTerm();
    _manualOfflineMode = await _storage.loadManualOfflineMode();
    _lastSyncTime = await _storage.loadLastSyncTime();

    final cached = await _storage.loadCachedSnapshot();
    _years = cached.years;
    _groups = cached.groups;
    _serverStudents = cached.students;

    if (_selectedYear == null && _years.isNotEmpty) {
      _selectedYear = _years.first;
    }

    _pendingStudents = await _storage.loadPendingStudents();
    _pendingAttendance = await _storage.loadPendingAttendance();

    _initialized = true;
    _isLoading = false;
    notifyListeners();

    _listenConnectivity();
    await checkConnectionAndPromptIfNeeded(forceServerRefresh: true);
  }

  void _listenConnectivity() {
    _connectivitySub?.cancel();
    _connectivitySub = _connectivity.onConnectivityChanged.listen((results) async {
      final hasTransport =
          results.any((r) => r != ConnectivityResult.none);
      if (!hasTransport) {
        if (_isOnline) {
          _isOnline = false;
          notifyListeners();
        }
        return;
      }
      await checkConnectionAndPromptIfNeeded(forceServerRefresh: false);
    });
  }

  Future<bool> checkConnectionAndPromptIfNeeded({
    bool forceServerRefresh = false,
  }) async {
    _isCheckingConnection = true;
    notifyListeners();

    final wasOnline = _isOnline;
    bool reachable = false;
    try {
      final results = await _connectivity.checkConnectivity();
      final hasTransport = results.any((r) => r != ConnectivityResult.none);
      if (hasTransport) {
        reachable = await _api.checkServerReachable();
      }
    } catch (_) {
      reachable = false;
    }

    _isOnline = reachable;
    _isCheckingConnection = false;
    notifyListeners();

    if (_isOnline && !_manualOfflineMode && isLoggedIn) {
      if (forceServerRefresh || !wasOnline) {
        // Refresh cached years/groups/students quietly if possible
        try {
          await refreshDatabase(silent: true);
        } catch (_) {}
      }
      if (hasPendingData && !_promptQueued) {
        _promptQueued = true;
        _syncPromptController.add(null);
      }
    }

    return _isOnline;
  }

  void markPromptHandled() {
    _promptQueued = false;
  }

  Future<void> setManualOfflineMode(bool value) async {
    _manualOfflineMode = value;
    await _storage.saveManualOfflineMode(value);
    notifyListeners();
    if (!value) {
      await checkConnectionAndPromptIfNeeded(forceServerRefresh: false);
    }
  }

  Future<String?> testServerConnection(String url) {
    final normalized = ApiService.normalizeBaseUrl(url);
    return ApiService(baseUrl: normalized).testConnection();
  }

  Future<void> updateApiBaseUrl(String newUrl) async {
    final normalized = ApiService.normalizeBaseUrl(newUrl);
    _api.baseUrl = normalized;
    await _storage.saveApiBaseUrl(
      normalized == AppConstants.apiBaseUrl ? null : normalized,
    );
    notifyListeners();
    await checkConnectionAndPromptIfNeeded(forceServerRefresh: true);
  }

  Future<void> login(String username, String password) async {
    _isLoading = true;
    notifyListeners();
    try {
      final loggedUser = await _api.login(username, password);
      _user = loggedUser;
      _isOnline = true;
      await _storage.saveUser(loggedUser);
      await refreshDatabase(silent: true);
      if (hasPendingData) {
        _promptQueued = true;
        _syncPromptController.add(null);
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    _user = null;
    _years = [];
    _groups = [];
    _serverStudents = [];
    _selectedYear = null;
    await _storage.clearSessionAndCache();
    notifyListeners();
  }

  Future<void> selectYear(String year) async {
    _selectedYear = year;
    await _storage.saveSelectedYear(year);
    notifyListeners();
  }

  Future<void> selectTerm(String term) async {
    _selectedTerm = term;
    await _storage.saveSelectedTerm(term);
    notifyListeners();
  }

  Future<void> refreshDatabase({bool silent = false}) async {
    final currentUser = _user;
    if (currentUser == null) return;

    if (!silent) {
      _isLoading = true;
      notifyListeners();
    }

    try {
      final snapshot = await _api.fetchDatabase(currentUser.teacherScope);
      _years = snapshot.years;
      _groups = snapshot.groups;
      _serverStudents = snapshot.students;
      _isOnline = true;
      _lastSyncTime = DateTime.now();

      if (_selectedYear == null ||
          (_years.isNotEmpty && !_years.contains(_selectedYear))) {
        _selectedYear = _years.isNotEmpty
            ? _years.first
            : DateTime.now().year.toString();
        await _storage.saveSelectedYear(_selectedYear);
      }

      await _storage.saveCachedSnapshot(snapshot);
      await _storage.saveLastSyncTime(_lastSyncTime!);
    } on ApiException catch (e) {
      if (e.isNetworkError) {
        _isOnline = false;
      }
      if (!silent) rethrow;
    } finally {
      if (!silent) {
        _isLoading = false;
      }
      notifyListeners();
    }
  }

  Future<ActionOutcome> registerStudent({
    required String name,
    required String phone,
    required String guardianPhone,
    required int grade,
    required int subscriptionFee,
    int? groupId,
  }) async {
    final currentUser = _user;
    final year = _selectedYear ??
        (_years.isNotEmpty ? _years.first : DateTime.now().year.toString());

    final draft = PendingStudentRegistration(
      localId: 'LOCAL-${DateTime.now().microsecondsSinceEpoch}',
      name: name.trim(),
      phone: phone.trim(),
      guardianPhone: guardianPhone.trim(),
      grade: grade,
      year: year,
      subscriptionFee: subscriptionFee,
      groupId: groupId,
      teacherUsername: currentUser?.effectiveTeacherUsername,
      createdAt: DateTime.now(),
    );

    if (canUseNetwork) {
      try {
        final created = await _api.addStudent(draft);
        _serverStudents = [created, ..._serverStudents];
        await _storage.saveCachedSnapshot(
          DatabaseSnapshot(
            years: _years,
            groups: _groups,
            students: _serverStudents,
          ),
        );
        notifyListeners();
        return ActionOutcome(
          savedOnline: true,
          assignedStudentId: created.id,
          message:
              'تم تسجيل الطالب "${created.name}" بنجاح على قاعدة البيانات (كود: ${created.id})',
        );
      } on ApiException catch (e) {
        if (!e.isNetworkError) {
          rethrow;
        }
        _isOnline = false;
      }
    }

    _pendingStudents = [..._pendingStudents, draft];
    await _storage.savePendingStudents(_pendingStudents);
    notifyListeners();

    return ActionOutcome(
      savedOnline: false,
      assignedStudentId: draft.localId,
      message:
          'تم تسجيل الطالب "${draft.name}" أوفلاين، وسيتم رفعه عند عودة الإنترنت',
    );
  }

  Future<ActionOutcome> recordAttendance({
    required StudentRecord student,
    required String date,
    required String status,
    String notes = '',
  }) async {
    final year = _selectedYear ?? student.year;
    final term = _selectedTerm;

    final record = PendingAttendanceRecord(
      localId: 'ATT-${DateTime.now().microsecondsSinceEpoch}',
      studentId: student.id,
      studentName: student.name,
      year: year,
      term: term,
      date: date,
      status: status,
      notes: notes.trim(),
      createdAt: DateTime.now(),
    );

    // If student is local-only (not yet uploaded), attendance MUST wait in offline queue too.
    if (canUseNetwork && !student.isLocalOnly) {
      try {
        await _api.markAttendance(record);
        _applyAttendanceToLocalCache(
          studentId: student.id,
          term: term,
          entry: AttendanceEntry(
            date: date,
            status: status,
            notes: notes.trim(),
          ),
        );
        await _storage.saveCachedSnapshot(
          DatabaseSnapshot(
            years: _years,
            groups: _groups,
            students: _serverStudents,
          ),
        );
        notifyListeners();
        return ActionOutcome(
          savedOnline: true,
          message: 'تم تسجيل حضور "${student.name}" على قاعدة البيانات',
        );
      } on ApiException catch (e) {
        if (!e.isNetworkError) {
          rethrow;
        }
        _isOnline = false;
      }
    }

    // Replace existing pending attendance for the same student + day prefix + term
    final dayPrefix = date.split(' ').first;
    final updatedQueue = _pendingAttendance
        .where(
          (item) => !(item.studentId == student.id &&
              item.term == term &&
              item.date.split(' ').first == dayPrefix),
        )
        .toList()
      ..add(record);

    _pendingAttendance = updatedQueue;
    await _storage.savePendingAttendance(_pendingAttendance);
    notifyListeners();

    return ActionOutcome(
      savedOnline: false,
      message:
          'تم حفظ حضور "${student.name}" أوفلاين، وسيتم رفعه عند عودة الإنترنت',
    );
  }

  void _applyAttendanceToLocalCache({
    required String studentId,
    required String term,
    required AttendanceEntry entry,
  }) {
    final idx = _serverStudents.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = _serverStudents[idx];
    final updatedMap = Map<String, List<AttendanceEntry>>.from(
      student.attendanceByTerm,
    );
    final list = List<AttendanceEntry>.from(updatedMap[term] ?? []);
    list.removeWhere(
      (a) => a.date.split(' ').first == entry.date.split(' ').first,
    );
    list.add(entry);
    updatedMap[term] = list;
    _serverStudents[idx] = StudentRecord(
      id: student.id,
      name: student.name,
      phone: student.phone,
      guardianPhone: student.guardianPhone,
      grade: student.grade,
      year: student.year,
      isSuspended: student.isSuspended,
      subscriptionFee: student.subscriptionFee,
      groupId: student.groupId,
      teacherUsername: student.teacherUsername,
      attendanceByTerm: updatedMap,
      isLocalOnly: student.isLocalOnly,
    );
  }

  /// Latest attendance status recorded (server cache or pending offline) for a date prefix (YYYY-MM-DD).
  String? attendanceStatusForDay(StudentRecord student, String dayPrefix) {
    for (final pending in _pendingAttendance.reversed) {
      if (pending.studentId == student.id &&
          pending.term == _selectedTerm &&
          pending.date.split(' ').first == dayPrefix) {
        return pending.status;
      }
    }
    final list = student.attendanceByTerm[_selectedTerm] ?? [];
    for (final entry in list.reversed) {
      if (entry.date.split(' ').first == dayPrefix) {
        return entry.status;
      }
    }
    return null;
  }

  bool hasPendingAttendanceForDay(String studentId, String dayPrefix) {
    return _pendingAttendance.any(
      (p) =>
          p.studentId == studentId &&
          p.term == _selectedTerm &&
          p.date.split(' ').first == dayPrefix,
    );
  }

  Future<void> removePendingStudent(String localId) async {
    _pendingStudents =
        _pendingStudents.where((s) => s.localId != localId).toList();
    // Also remove attendance attached to that un-synced local student
    _pendingAttendance =
        _pendingAttendance.where((a) => a.studentId != localId).toList();
    await _storage.savePendingStudents(_pendingStudents);
    await _storage.savePendingAttendance(_pendingAttendance);
    notifyListeners();
  }

  Future<void> removePendingAttendance(String localId) async {
    _pendingAttendance =
        _pendingAttendance.where((a) => a.localId != localId).toList();
    await _storage.savePendingAttendance(_pendingAttendance);
    notifyListeners();
  }

  Future<SyncResult> syncAllPending() async {
    if (_isSyncing) {
      return const SyncResult(
        studentsSynced: 0,
        studentsFailed: 0,
        attendanceSynced: 0,
        attendanceFailed: 0,
      );
    }

    _isSyncing = true;
    notifyListeners();

    int studentsSynced = 0;
    int studentsFailed = 0;
    int attendanceSynced = 0;
    int attendanceFailed = 0;
    final List<String> assignedCodes = [];
    final List<String> errors = [];
    final Map<String, String> localIdToServerId = {};

    final remainingStudents = <PendingStudentRegistration>[];
    final sortedStudents = [..._pendingStudents]
      ..sort((a, b) => a.createdAt.compareTo(b.createdAt));

    for (final pending in sortedStudents) {
      try {
        final created = await _api.addStudent(pending);
        localIdToServerId[pending.localId] = created.id;
        assignedCodes.add('${created.name}: ${created.id}');
        studentsSynced++;
      } on ApiException catch (e) {
        if (e.isNetworkError) _isOnline = false;
        studentsFailed++;
        errors.add('الطالب (${pending.name}): ${e.message}');
        remainingStudents.add(pending.copyWith(lastError: e.message));
      } catch (e) {
        studentsFailed++;
        errors.add('الطالب (${pending.name}): $e');
        remainingStudents.add(pending.copyWith(lastError: e.toString()));
      }
    }

    final remainingAttendance = <PendingAttendanceRecord>[];
    final sortedAttendance = [..._pendingAttendance]
      ..sort((a, b) => a.createdAt.compareTo(b.createdAt));

    for (final pending in sortedAttendance) {
      final mappedStudentId =
          localIdToServerId[pending.studentId] ?? pending.studentId;

      if (mappedStudentId.startsWith('LOCAL-')) {
        attendanceFailed++;
        const msg = 'بانتظار رفع بيانات الطالب الجديد أولاً';
        errors.add('حضور (${pending.studentName}): $msg');
        remainingAttendance.add(
          pending.copyWith(studentId: mappedStudentId, lastError: msg),
        );
        continue;
      }

      try {
        await _api.markAttendance(
          pending,
          overrideStudentId: mappedStudentId,
        );
        attendanceSynced++;
      } on ApiException catch (e) {
        if (e.isNetworkError) _isOnline = false;
        attendanceFailed++;
        errors.add('حضور (${pending.studentName}): ${e.message}');
        remainingAttendance.add(
          pending.copyWith(studentId: mappedStudentId, lastError: e.message),
        );
      } catch (e) {
        attendanceFailed++;
        errors.add('حضور (${pending.studentName}): $e');
        remainingAttendance.add(
          pending.copyWith(
            studentId: mappedStudentId,
            lastError: e.toString(),
          ),
        );
      }
    }

    _pendingStudents = remainingStudents;
    _pendingAttendance = remainingAttendance;
    await _storage.savePendingStudents(_pendingStudents);
    await _storage.savePendingAttendance(_pendingAttendance);

    if (studentsSynced > 0 || attendanceSynced > 0) {
      try {
        await refreshDatabase(silent: true);
      } catch (_) {}
    }

    _isSyncing = false;
    _promptQueued = false;
    notifyListeners();

    return SyncResult(
      studentsSynced: studentsSynced,
      studentsFailed: studentsFailed,
      attendanceSynced: attendanceSynced,
      attendanceFailed: attendanceFailed,
      assignedStudentCodes: assignedCodes,
      errors: errors,
    );
  }

  @override
  void dispose() {
    _connectivitySub?.cancel();
    _syncPromptController.close();
    super.dispose();
  }
}
