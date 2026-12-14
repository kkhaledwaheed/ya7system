import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/constants.dart';
import '../models/app_models.dart';

class ApiException implements Exception {
  final String message;
  final bool isNetworkError;

  const ApiException(this.message, {this.isNetworkError = false});

  @override
  String toString() => message;
}

class ApiService {
  final http.Client _client;
  String baseUrl;

  ApiService({
    http.Client? client,
    String baseUrl = AppConstants.apiBaseUrl,
  })  : _client = client ?? http.Client(),
        baseUrl = normalizeBaseUrl(baseUrl);

  static String normalizeBaseUrl(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return AppConstants.apiBaseUrl;
    return trimmed;
  }

  static String? validateBaseUrl(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) {
      return 'رابط الخادم مطلوب';
    }
    final uri = Uri.tryParse(trimmed);
    if (uri == null ||
        !uri.hasScheme ||
        (uri.scheme != 'http' && uri.scheme != 'https') ||
        uri.host.trim().isEmpty) {
      return 'أدخل رابطاً صحيحاً يبدأ بـ https:// أو http://';
    }
    return null;
  }

  Uri _buildUri([Map<String, String>? query]) {
    final uri = Uri.parse(baseUrl);
    if (query == null || query.isEmpty) return uri;
    return uri.replace(queryParameters: {
      ...uri.queryParameters,
      ...query,
    });
  }

  String _describeNetworkFailure(String baseMessage, Object error) {
    final host = Uri.tryParse(baseUrl)?.host;
    final hostSuffix = (host != null && host.isNotEmpty) ? ' ($host)' : '';
    final detail = error.toString().toLowerCase();

    if (error is TimeoutException || detail.contains('timeout')) {
      return '$baseMessage$hostSuffix: انتهت مهلة الاستجابة';
    }
    if (detail.contains('failed host lookup') ||
        detail.contains('name or service not known') ||
        detail.contains('no address associated')) {
      return '$baseMessage$hostSuffix: تعذر العثور على النطاق (DNS)';
    }
    if (detail.contains('connection refused')) {
      return '$baseMessage$hostSuffix: الخادم غير متاح أو النطاق موقوف';
    }
    if (detail.contains('handshake') ||
        detail.contains('certificate') ||
        detail.contains('tls')) {
      return '$baseMessage$hostSuffix: فشل التحقق من شهادة الأمان (SSL)';
    }
    if (detail.contains('failed to fetch') ||
        detail.contains('xmlhttprequest') ||
        detail.contains('cors')) {
      return '$baseMessage$hostSuffix: تعذر الوصول للخادم من المتصفح (تحقق من CORS أو حالة الخادم)';
    }
    return '$baseMessage$hostSuffix';
  }

  /// Lightweight reachability check compatible with Android, iOS, and Web.
  Future<bool> checkServerReachable() async {
    final error = await testConnection();
    return error == null;
  }

  /// Returns null if the server API responds with valid JSON, or an Arabic error description.
  Future<String?> testConnection() async {
    try {
      final response = await _client
          .get(_buildUri({'teacherUsername': '_ping_'}))
          .timeout(const Duration(seconds: 8));

      if (response.statusCode < 200 || response.statusCode >= 400) {
        final decoded = _decodeJson(response.body);
        return (decoded['error'] ??
                'استجاب الخادم برمز خطأ (${response.statusCode})')
            .toString();
      }

      final decoded = _decodeJson(response.body);
      if (decoded.containsKey('error')) {
        return decoded['error'].toString();
      }
      return null;
    } catch (e) {
      return _describeNetworkFailure('تعذر الاتصال بالخادم', e);
    }
  }

  Future<AppUser> login(String username, String password) async {
    try {
      final response = await _client
          .post(
            _buildUri(),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({
              'action': 'login',
              'username': username.trim(),
              'password': password,
            }),
          )
          .timeout(const Duration(seconds: 15));

      final decoded = _decodeJson(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        if (decoded.containsKey('error')) {
          throw ApiException(decoded['error'].toString());
        }
        final user = AppUser.fromJson(decoded);
        if (user.username.trim().isEmpty) {
          throw const ApiException('استجابة تسجيل الدخول غير صالحة من الخادم');
        }
        return user;
      }
      throw ApiException(
        (decoded['error'] ?? 'فشل تسجيل الدخول').toString(),
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(
        _describeNetworkFailure(
          'تعذر الاتصال بالخادم، تأكد من اتصالك بالإنترنت أو رابط الخادم',
          e,
        ),
        isNetworkError: true,
      );
    }
  }

  Future<DatabaseSnapshot> fetchDatabase(String teacherScope) async {
    try {
      final uri = teacherScope.trim().isNotEmpty
          ? _buildUri({'teacherUsername': teacherScope.trim()})
          : _buildUri();

      final response =
          await _client.get(uri).timeout(const Duration(seconds: 20));
      final decoded = _decodeJson(response.body);

      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(
          (decoded['error'] ?? 'تعذر تحميل بيانات السيستم').toString(),
        );
      }

      if (decoded.containsKey('error')) {
        throw ApiException(decoded['error'].toString());
      }

      final yearsRaw = decoded['years'];
      final years = yearsRaw is List
          ? yearsRaw.map((e) => e.toString()).toList()
          : <String>[];

      final groupsRaw = decoded['groups'];
      final groups = groupsRaw is List
          ? groupsRaw
              .whereType<Map>()
              .map((g) => StudyGroup.fromJson(Map<String, dynamic>.from(g)))
              .toList()
          : <StudyGroup>[];

      final studentsRaw = decoded['students'];
      final students = studentsRaw is List
          ? studentsRaw
              .whereType<Map>()
              .map((s) => StudentRecord.fromJson(Map<String, dynamic>.from(s)))
              .toList()
          : <StudentRecord>[];

      return DatabaseSnapshot(
        years: years,
        groups: groups,
        students: students,
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(
        _describeNetworkFailure('تعذر الاتصال بالخادم لتحديث البيانات', e),
        isNetworkError: true,
      );
    }
  }

  Future<StudentRecord> addStudent(PendingStudentRegistration draft) async {
    try {
      final response = await _client
          .post(
            _buildUri(),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({
              'action': 'addStudent',
              'student': {
                'name': draft.name.trim(),
                'phone': draft.phone.trim(),
                'guardianPhone': draft.guardianPhone.trim(),
                'grade': draft.grade,
                'year': draft.year,
                'subscriptionFee': draft.subscriptionFee,
                'groupId': draft.groupId,
                'teacherUsername': draft.teacherUsername,
              },
            }),
          )
          .timeout(const Duration(seconds: 15));

      final decoded = _decodeJson(response.body);
      if (response.statusCode >= 200 &&
          response.statusCode < 300 &&
          decoded['student'] is Map) {
        return StudentRecord.fromJson(
          Map<String, dynamic>.from(decoded['student'] as Map),
        );
      }

      throw ApiException(
        (decoded['error'] ?? 'فشل تسجيل الطالب على السيرفر').toString(),
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(
        _describeNetworkFailure('انقطع الاتصال أثناء تسجيل الطالب', e),
        isNetworkError: true,
      );
    }
  }

  Future<void> markAttendance(
    PendingAttendanceRecord record, {
    String? overrideStudentId,
  }) async {
    try {
      final response = await _client
          .post(
            _buildUri(),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({
              'action': 'markAttendance',
              'studentId': overrideStudentId ?? record.studentId,
              'year': record.year,
              'term': record.term,
              'date': record.date,
              'status': record.status,
              'notes': record.notes,
            }),
          )
          .timeout(const Duration(seconds: 15));

      final decoded = _decodeJson(response.body);
      if (response.statusCode >= 200 &&
          response.statusCode < 300 &&
          decoded['success'] == true) {
        return;
      }

      throw ApiException(
        (decoded['error'] ?? 'فشل تسجيل الحضور على السيرفر').toString(),
      );
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(
        _describeNetworkFailure('انقطع الاتصال أثناء تسجيل الحضور', e),
        isNetworkError: true,
      );
    }
  }

  Map<String, dynamic> _decodeJson(String raw) {
    if (raw.trim().isEmpty) return {};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) return decoded;
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
      return {'error': 'استجابة غير صالحة من الخادم'};
    } catch (_) {
      return {'error': 'استجابة غير صالحة من الخادم'};
    }
  }
}
