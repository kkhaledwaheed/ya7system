class AppUser {
  final String username;
  final String name;
  final String role;
  final String? teacherUsername;
  final String? profileImage;

  const AppUser({
    required this.username,
    required this.name,
    required this.role,
    this.teacherUsername,
    this.profileImage,
  });

  String get teacherScope {
    if (role == 'assistant' &&
        teacherUsername != null &&
        teacherUsername!.trim().isNotEmpty) {
      return teacherUsername!.trim();
    }
    return username;
  }

  String get effectiveTeacherUsername {
    if (teacherUsername != null && teacherUsername!.trim().isNotEmpty) {
      return teacherUsername!.trim();
    }
    return username;
  }

  String get roleLabel => role == 'admin' ? 'مدرس (المدير)' : 'مساعد';

  factory AppUser.fromJson(Map<String, dynamic> json) {
    return AppUser(
      username: (json['username'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      role: (json['role'] ?? 'assistant').toString(),
      teacherUsername: json['teacherUsername']?.toString(),
      profileImage: json['profileImage']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'username': username,
        'name': name,
        'role': role,
        'teacherUsername': teacherUsername,
        'profileImage': profileImage,
      };
}

class StudyGroup {
  final int id;
  final String name;
  final String time;
  final int grade;
  final String year;
  final String days;

  const StudyGroup({
    required this.id,
    required this.name,
    required this.time,
    required this.grade,
    required this.year,
    required this.days,
  });

  factory StudyGroup.fromJson(Map<String, dynamic> json) {
    return StudyGroup(
      id: int.tryParse(json['id'].toString()) ?? 0,
      name: (json['name'] ?? '').toString(),
      time: (json['time'] ?? '').toString(),
      grade: int.tryParse(json['grade'].toString()) ?? 1,
      year: (json['year'] ?? '').toString(),
      days: (json['days'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'time': time,
        'grade': grade,
        'year': year,
        'days': days,
      };
}

class AttendanceEntry {
  final String date;
  final String status;
  final String notes;

  const AttendanceEntry({
    required this.date,
    required this.status,
    required this.notes,
  });

  factory AttendanceEntry.fromJson(Map<String, dynamic> json) {
    return AttendanceEntry(
      date: (json['date'] ?? '').toString(),
      status: (json['status'] ?? 'present').toString(),
      notes: (json['notes'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'date': date,
        'status': status,
        'notes': notes,
      };
}

class StudentRecord {
  final String id;
  final String name;
  final String phone;
  final String guardianPhone;
  final int grade;
  final String year;
  final bool isSuspended;
  final int subscriptionFee;
  final int? groupId;
  final String? teacherUsername;
  final Map<String, List<AttendanceEntry>> attendanceByTerm;
  final bool isLocalOnly;

  const StudentRecord({
    required this.id,
    required this.name,
    required this.phone,
    required this.guardianPhone,
    required this.grade,
    required this.year,
    required this.isSuspended,
    required this.subscriptionFee,
    this.groupId,
    this.teacherUsername,
    this.attendanceByTerm = const {},
    this.isLocalOnly = false,
  });

  factory StudentRecord.fromJson(Map<String, dynamic> json) {
    final termsRaw = json['terms'];
    final Map<String, List<AttendanceEntry>> parsedAttendance = {};
    if (termsRaw is Map) {
      for (final termKey in ['1', '2']) {
        final termObj = termsRaw[termKey];
        if (termObj is Map && termObj['attendance'] is List) {
          parsedAttendance[termKey] = (termObj['attendance'] as List)
              .whereType<Map>()
              .map(
                (e) => AttendanceEntry.fromJson(Map<String, dynamic>.from(e)),
              )
              .toList();
        }
      }
    } else if (json['attendanceByTerm'] is Map) {
      final map = json['attendanceByTerm'] as Map;
      for (final entry in map.entries) {
        if (entry.value is List) {
          parsedAttendance[entry.key.toString()] = (entry.value as List)
              .whereType<Map>()
              .map(
                (e) => AttendanceEntry.fromJson(Map<String, dynamic>.from(e)),
              )
              .toList();
        }
      }
    }

    return StudentRecord(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      guardianPhone: (json['guardianPhone'] ?? '').toString(),
      grade: int.tryParse(json['grade'].toString()) ?? 1,
      year: (json['year'] ?? '').toString(),
      isSuspended: json['isSuspended'] == true || json['isSuspended'] == 1,
      subscriptionFee:
          int.tryParse((json['subscriptionFee'] ?? '150').toString()) ?? 150,
      groupId: json['groupId'] != null && json['groupId'].toString().isNotEmpty
          ? int.tryParse(json['groupId'].toString())
          : null,
      teacherUsername: json['teacherUsername']?.toString(),
      attendanceByTerm: parsedAttendance,
      isLocalOnly: json['isLocalOnly'] == true,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'phone': phone,
        'guardianPhone': guardianPhone,
        'grade': grade,
        'year': year,
        'isSuspended': isSuspended,
        'subscriptionFee': subscriptionFee,
        'groupId': groupId,
        'teacherUsername': teacherUsername,
        'isLocalOnly': isLocalOnly,
        'attendanceByTerm': attendanceByTerm.map(
          (k, v) => MapEntry(k, v.map((e) => e.toJson()).toList()),
        ),
      };
}

class PendingStudentRegistration {
  final String localId;
  final String name;
  final String phone;
  final String guardianPhone;
  final int grade;
  final String year;
  final int subscriptionFee;
  final int? groupId;
  final String? teacherUsername;
  final DateTime createdAt;
  final String? lastError;

  const PendingStudentRegistration({
    required this.localId,
    required this.name,
    required this.phone,
    required this.guardianPhone,
    required this.grade,
    required this.year,
    required this.subscriptionFee,
    this.groupId,
    this.teacherUsername,
    required this.createdAt,
    this.lastError,
  });

  PendingStudentRegistration copyWith({String? lastError}) {
    return PendingStudentRegistration(
      localId: localId,
      name: name,
      phone: phone,
      guardianPhone: guardianPhone,
      grade: grade,
      year: year,
      subscriptionFee: subscriptionFee,
      groupId: groupId,
      teacherUsername: teacherUsername,
      createdAt: createdAt,
      lastError: lastError,
    );
  }

  StudentRecord toLocalStudentRecord() {
    return StudentRecord(
      id: localId,
      name: name,
      phone: phone,
      guardianPhone: guardianPhone,
      grade: grade,
      year: year,
      isSuspended: false,
      subscriptionFee: subscriptionFee,
      groupId: groupId,
      teacherUsername: teacherUsername,
      isLocalOnly: true,
    );
  }

  factory PendingStudentRegistration.fromJson(Map<String, dynamic> json) {
    return PendingStudentRegistration(
      localId: (json['localId'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      guardianPhone: (json['guardianPhone'] ?? '').toString(),
      grade: int.tryParse(json['grade'].toString()) ?? 1,
      year: (json['year'] ?? '').toString(),
      subscriptionFee:
          int.tryParse((json['subscriptionFee'] ?? '150').toString()) ?? 150,
      groupId: json['groupId'] != null && json['groupId'].toString().isNotEmpty
          ? int.tryParse(json['groupId'].toString())
          : null,
      teacherUsername: json['teacherUsername']?.toString(),
      createdAt: DateTime.tryParse((json['createdAt'] ?? '').toString()) ??
          DateTime.now(),
      lastError: json['lastError']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'localId': localId,
        'name': name,
        'phone': phone,
        'guardianPhone': guardianPhone,
        'grade': grade,
        'year': year,
        'subscriptionFee': subscriptionFee,
        'groupId': groupId,
        'teacherUsername': teacherUsername,
        'createdAt': createdAt.toIso8601String(),
        'lastError': lastError,
      };
}

class PendingAttendanceRecord {
  final String localId;
  final String studentId;
  final String studentName;
  final String year;
  final String term;
  final String date;
  final String status;
  final String notes;
  final DateTime createdAt;
  final String? lastError;

  const PendingAttendanceRecord({
    required this.localId,
    required this.studentId,
    required this.studentName,
    required this.year,
    required this.term,
    required this.date,
    required this.status,
    required this.notes,
    required this.createdAt,
    this.lastError,
  });

  PendingAttendanceRecord copyWith({
    String? studentId,
    String? lastError,
  }) {
    return PendingAttendanceRecord(
      localId: localId,
      studentId: studentId ?? this.studentId,
      studentName: studentName,
      year: year,
      term: term,
      date: date,
      status: status,
      notes: notes,
      createdAt: createdAt,
      lastError: lastError,
    );
  }

  factory PendingAttendanceRecord.fromJson(Map<String, dynamic> json) {
    return PendingAttendanceRecord(
      localId: (json['localId'] ?? '').toString(),
      studentId: (json['studentId'] ?? '').toString(),
      studentName: (json['studentName'] ?? '').toString(),
      year: (json['year'] ?? '').toString(),
      term: (json['term'] ?? '1').toString(),
      date: (json['date'] ?? '').toString(),
      status: (json['status'] ?? 'present').toString(),
      notes: (json['notes'] ?? '').toString(),
      createdAt: DateTime.tryParse((json['createdAt'] ?? '').toString()) ??
          DateTime.now(),
      lastError: json['lastError']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'localId': localId,
        'studentId': studentId,
        'studentName': studentName,
        'year': year,
        'term': term,
        'date': date,
        'status': status,
        'notes': notes,
        'createdAt': createdAt.toIso8601String(),
        'lastError': lastError,
      };
}

class DatabaseSnapshot {
  final List<String> years;
  final List<StudyGroup> groups;
  final List<StudentRecord> students;

  const DatabaseSnapshot({
    required this.years,
    required this.groups,
    required this.students,
  });
}

class SyncResult {
  final int studentsSynced;
  final int studentsFailed;
  final int attendanceSynced;
  final int attendanceFailed;
  final List<String> assignedStudentCodes;
  final List<String> errors;

  const SyncResult({
    required this.studentsSynced,
    required this.studentsFailed,
    required this.attendanceSynced,
    required this.attendanceFailed,
    this.assignedStudentCodes = const [],
    this.errors = const [],
  });

  int get totalSynced => studentsSynced + attendanceSynced;
  int get totalFailed => studentsFailed + attendanceFailed;
  bool get hasErrors => totalFailed > 0;
}
