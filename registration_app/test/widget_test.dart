import 'dart:async';
import 'dart:convert';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ya_edu_registration/core/constants.dart';
import 'package:ya_edu_registration/main.dart';
import 'package:ya_edu_registration/models/app_models.dart';
import 'package:ya_edu_registration/services/api_service.dart';
import 'package:ya_edu_registration/services/local_storage_service.dart';
import 'package:ya_edu_registration/services/sync_controller.dart';

class FakeConnectivity implements Connectivity {
  List<ConnectivityResult> results;
  final StreamController<List<ConnectivityResult>> _controller =
      StreamController<List<ConnectivityResult>>.broadcast();

  FakeConnectivity({
    this.results = const [ConnectivityResult.none],
  });

  @override
  Future<List<ConnectivityResult>> checkConnectivity() async => results;

  @override
  Stream<List<ConnectivityResult>> get onConnectivityChanged =>
      _controller.stream;

  void emit(List<ConnectivityResult> next) {
    results = next;
    _controller.add(next);
  }
}

class FakeApiService extends ApiService {
  bool serverReachable;
  int nextId = 1001;
  final List<PendingStudentRegistration> uploadedStudents = [];
  final List<Map<String, String>> uploadedAttendance = [];

  FakeApiService({this.serverReachable = false});

  @override
  Future<bool> checkServerReachable() async => serverReachable;

  @override
  Future<AppUser> login(String username, String password) async {
    return AppUser(
      username: username,
      name: 'مستر محمد حامد',
      role: 'admin',
    );
  }

  @override
  Future<DatabaseSnapshot> fetchDatabase(String teacherScope) async {
    return const DatabaseSnapshot(
      years: ['2026'],
      groups: [
        StudyGroup(
          id: 10,
          name: 'مجموعة السبت',
          time: '16:00',
          grade: 1,
          year: '2026',
          days: 'sat',
        ),
      ],
      students: [
        StudentRecord(
          id: '1000',
          name: 'طالب تجريبي',
          phone: '01000000000',
          guardianPhone: '01100000000',
          grade: 1,
          year: '2026',
          isSuspended: false,
          subscriptionFee: 150,
          groupId: 10,
        ),
      ],
    );
  }

  @override
  Future<StudentRecord> addStudent(PendingStudentRegistration draft) async {
    if (!serverReachable) {
      throw const ApiException('offline', isNetworkError: true);
    }
    uploadedStudents.add(draft);
    final id = (nextId++).toString();
    return StudentRecord(
      id: id,
      name: draft.name,
      phone: draft.phone,
      guardianPhone: draft.guardianPhone,
      grade: draft.grade,
      year: draft.year,
      isSuspended: false,
      subscriptionFee: draft.subscriptionFee,
      groupId: draft.groupId,
      teacherUsername: draft.teacherUsername,
    );
  }

  @override
  Future<void> markAttendance(
    PendingAttendanceRecord record, {
    String? overrideStudentId,
  }) async {
    if (!serverReachable) {
      throw const ApiException('offline', isNetworkError: true);
    }
    uploadedAttendance.add({
      'studentId': overrideStudentId ?? record.studentId,
      'status': record.status,
      'date': record.date,
    });
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Offline queue & sync flow', () {
    test('queues student + attendance offline and remaps ID on sync', () async {
      SharedPreferences.setMockInitialValues({});
      final storage = LocalStorageService();
      await storage.saveUser(
        const AppUser(
          username: 'mimi',
          name: 'مستر محمد حامد',
          role: 'admin',
        ),
      );
      await storage.saveSelectedYear('2026');

      final api = FakeApiService(serverReachable: false);
      final connectivity = FakeConnectivity(
        results: const [ConnectivityResult.none],
      );

      final controller = SyncController(
        api: api,
        storage: storage,
        connectivity: connectivity,
      );
      await controller.initialize();

      final studentOutcome = await controller.registerStudent(
        name: 'أحمد محمود',
        phone: '01011112222',
        guardianPhone: '01233334444',
        grade: 1,
        subscriptionFee: 150,
        groupId: 10,
      );

      expect(studentOutcome.savedOnline, isFalse);
      expect(controller.pendingStudents.length, 1);

      final localStudent = controller.allStudents.firstWhere(
        (s) => s.name == 'أحمد محمود',
      );
      expect(localStudent.isLocalOnly, isTrue);

      final attOutcome = await controller.recordAttendance(
        student: localStudent,
        date: '2026-12-05 (15:00)',
        status: 'present',
      );
      expect(attOutcome.savedOnline, isFalse);
      expect(controller.pendingAttendance.length, 1);

      // Simulate internet restored
      api.serverReachable = true;
      connectivity.emit(const [ConnectivityResult.wifi]);
      await controller.checkConnectionAndPromptIfNeeded();
      expect(controller.canUseNetwork, isTrue);

      final result = await controller.syncAllPending();
      expect(result.studentsSynced, 1);
      expect(result.attendanceSynced, 1);
      expect(result.hasErrors, isFalse);
      expect(controller.hasPendingData, isFalse);
      expect(api.uploadedAttendance.single['studentId'], '1001');

      controller.dispose();
    });
  });

  group('Sync prompt dialog on app launch when online with pending items', () {
    testWidgets('shows upload prompt dialog automatically on launch', (
      WidgetTester tester,
    ) async {
      SharedPreferences.setMockInitialValues({});
      final storage = LocalStorageService();
      await storage.saveUser(
        const AppUser(
          username: 'mimi',
          name: 'مستر محمد حامد',
          role: 'admin',
        ),
      );
      await storage.saveSelectedYear('2026');
      await storage.savePendingStudents([
        PendingStudentRegistration(
          localId: 'LOCAL-1',
          name: 'سارة علي',
          phone: '01099998888',
          guardianPhone: '01199998888',
          grade: 2,
          year: '2026',
          subscriptionFee: 150,
          createdAt: DateTime(2026, 12, 5, 14, 0),
        ),
      ]);

      final api = FakeApiService(serverReachable: true);
      final connectivity = FakeConnectivity(
        results: const [ConnectivityResult.wifi],
      );

      final controller = SyncController(
        api: api,
        storage: storage,
        connectivity: connectivity,
      );
      await controller.initialize();

      await tester.pumpWidget(YaEduRegistrationApp(controller: controller));
      await tester.pumpAndSettle();

      expect(find.text('تم الاتصال بالإنترنت'), findsOneWidget);
      expect(find.text('رفع الآن على قاعدة البيانات'), findsOneWidget);

      await tester.tap(find.text('رفع الآن على قاعدة البيانات'));
      await tester.pumpAndSettle();

      expect(find.text('تم رفع البيانات بنجاح'), findsOneWidget);
      expect(controller.hasPendingData, isFalse);
      expect(api.uploadedStudents.length, 1);

      controller.dispose();
    });
  });

  group('ApiService connection handling & server URL settings', () {
    test('rejects HTML or error JSON on HTTP 200 during login', () async {
      final api = ApiService(
        baseUrl: 'https://example.com/api.php',
        client: MockClient(
          (_) async => http.Response('<html>Suspended Domain</html>', 200),
        ),
      );

      await expectLater(
        () => api.login('mimi', 'pass'),
        throwsA(
          isA<ApiException>().having(
            (e) => e.message,
            'message',
            contains('استجابة غير صالحة من الخادم'),
          ),
        ),
      );
    });

    test('includes failing host and reason on network errors', () async {
      final api = ApiService(
        baseUrl: 'https://phpcolour.com/social/social1/mimi/api.php',
        client: MockClient(
          (_) async => throw Exception('Connection refused'),
        ),
      );

      await expectLater(
        () => api.login('mimi', 'pass'),
        throwsA(
          isA<ApiException>().having(
            (e) => e.message,
            'message',
            allOf(
              contains('تعذر الاتصال بالخادم'),
              contains('phpcolour.com'),
              contains('الخادم غير متاح'),
            ),
          ),
        ),
      );
    });

    test('testConnection succeeds on valid JSON and reports invalid responses',
        () async {
      final okApi = ApiService(
        baseUrl: 'https://example.com/api.php',
        client: MockClient(
          (_) async => http.Response(
            jsonEncode({'years': ['2026'], 'groups': [], 'students': []}),
            200,
          ),
        ),
      );
      expect(await okApi.testConnection(), isNull);

      final htmlApi = ApiService(
        baseUrl: 'https://example.com/api.php',
        client: MockClient((_) async => http.Response('<html>404</html>', 200)),
      );
      expect(
        await htmlApi.testConnection(),
        'استجابة غير صالحة من الخادم',
      );
    });

    test('persists custom server URL across initialize and logout', () async {
      SharedPreferences.setMockInitialValues({});
      final storage = LocalStorageService();
      const customUrl = 'https://backup.example.org/mimi/api.php';

      final controller = SyncController(
        api: FakeApiService(serverReachable: false),
        storage: storage,
        connectivity: FakeConnectivity(),
      );
      await controller.initialize();
      await controller.updateApiBaseUrl(customUrl);
      expect(controller.apiBaseUrl, customUrl);

      await controller.logout();
      controller.dispose();

      final reinitialized = SyncController(
        api: FakeApiService(serverReachable: false),
        storage: storage,
        connectivity: FakeConnectivity(),
      );
      await reinitialized.initialize();
      expect(reinitialized.apiBaseUrl, customUrl);
      reinitialized.dispose();
    });

    testWidgets('allows editing server URL from login screen', (
      WidgetTester tester,
    ) async {
      SharedPreferences.setMockInitialValues({});
      final storage = LocalStorageService();
      final controller = SyncController(
        api: FakeApiService(serverReachable: false),
        storage: storage,
        connectivity: FakeConnectivity(),
      );
      await controller.initialize();

      await tester.pumpWidget(YaEduRegistrationApp(controller: controller));
      await tester.pumpAndSettle();

      expect(
        find.text('إعدادات الخادم (${Uri.parse(AppConstants.apiBaseUrl).host})'),
        findsOneWidget,
      );

      await tester.tap(find.byIcon(Icons.dns_outlined));
      await tester.pumpAndSettle();

      expect(find.text('إعدادات رابط الخادم'), findsOneWidget);

      await tester.enterText(
        find.widgetWithText(TextFormField, 'رابط الخادم (API URL)'),
        'http://192.168.1.50/mimi/api.php',
      );
      await tester.tap(find.text('حفظ'));
      await tester.pumpAndSettle();

      expect(controller.apiBaseUrl, 'http://192.168.1.50/mimi/api.php');
      expect(find.text('إعدادات الخادم (192.168.1.50)'), findsOneWidget);

      controller.dispose();
    });
  });
}
