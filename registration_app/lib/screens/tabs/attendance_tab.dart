import 'package:flutter/material.dart';
import '../../core/constants.dart';
import '../../models/app_models.dart';
import '../../services/api_service.dart';
import '../../services/sync_controller.dart';

class AttendanceTab extends StatefulWidget {
  final SyncController controller;

  const AttendanceTab({super.key, required this.controller});

  @override
  State<AttendanceTab> createState() => _AttendanceTabState();
}

class _AttendanceTabState extends State<AttendanceTab> {
  final _searchController = TextEditingController();
  final _notesController = TextEditingController();
  DateTime _selectedDate = DateTime.now();
  int? _gradeFilter;
  int? _groupFilter;
  String? _busyStudentId;

  @override
  void dispose() {
    _searchController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  String _formatDatePrefix(DateTime d) {
    final y = d.year.toString();
    final m = d.month.toString().padLeft(2, '0');
    final day = d.day.toString().padLeft(2, '0');
    return '$y-$m-$day';
  }

  String _buildApiDateString() {
    final prefix = _formatDatePrefix(_selectedDate);
    final now = DateTime.now();
    final todayPrefix = _formatDatePrefix(now);
    if (prefix == todayPrefix) {
      final hh = now.hour.toString().padLeft(2, '0');
      final mm = now.minute.toString().padLeft(2, '0');
      return '$prefix ($hh:$mm)';
    }
    return prefix;
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2020),
      lastDate: DateTime(2035),
      locale: const Locale('ar'),
    );
    if (picked != null && mounted) {
      setState(() => _selectedDate = picked);
    }
  }

  Future<void> _markStudent(StudentRecord student, String status) async {
    setState(() => _busyStudentId = student.id);
    try {
      final outcome = await widget.controller.recordAttendance(
        student: student,
        date: _buildApiDateString(),
        status: status,
        notes: _notesController.text.trim(),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          duration: const Duration(seconds: 2),
          backgroundColor:
              outcome.savedOnline ? AppConstants.emerald : AppConstants.amber,
          content: Text(
            outcome.message,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppConstants.error,
          content: Text(e.message),
        ),
      );
    } finally {
      if (mounted) setState(() => _busyStudentId = null);
    }
  }

  Future<void> _quickCheckInByCode() async {
    final code = _searchController.text.trim();
    if (code.isEmpty) return;

    final students = widget.controller.studentsForCurrentYear();
    final matches = students.where((s) => s.id == code).toList();
    if (matches.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppConstants.error,
          content: Text('لم يتم العثور على طالب بالكود: $code'),
        ),
      );
      return;
    }

    await _markStudent(matches.first, 'present');
    _searchController.clear();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final dayPrefix = _formatDatePrefix(_selectedDate);
    final query = _searchController.text.trim().toLowerCase();
    final groups =
        widget.controller.groupsForCurrentYear(grade: _gradeFilter);
    if (_groupFilter != null && !groups.any((g) => g.id == _groupFilter)) {
      _groupFilter = null;
    }

    final students = widget.controller.studentsForCurrentYear().where((s) {
      if (_gradeFilter != null && s.grade != _gradeFilter) return false;
      if (_groupFilter != null && s.groupId != _groupFilter) return false;
      if (query.isNotEmpty) {
        final matchName = s.name.toLowerCase().contains(query);
        final matchId = s.id.toLowerCase().contains(query);
        final matchPhone =
            s.phone.contains(query) || s.guardianPhone.contains(query);
        if (!matchName && !matchId && !matchPhone) return false;
      }
      return true;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Card(
            elevation: 0,
            color: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(22),
              side: BorderSide(
                color: AppConstants.outlineVariant.withValues(alpha: 0.45),
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _searchController,
                          onChanged: (_) => setState(() {}),
                          onSubmitted: (_) => _quickCheckInByCode(),
                          decoration: InputDecoration(
                            hintText: 'ابحث بالاسم أو الكود أو الهاتف...',
                            prefixIcon: const Icon(Icons.search_rounded),
                            suffixIcon: _searchController.text.isNotEmpty
                                ? IconButton(
                                    onPressed: () {
                                      _searchController.clear();
                                      setState(() {});
                                    },
                                    icon: const Icon(Icons.close_rounded),
                                  )
                                : null,
                            filled: true,
                            fillColor: AppConstants.surface,
                            isDense: true,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton.icon(
                        onPressed: _searchController.text.trim().isEmpty
                            ? null
                            : _quickCheckInByCode,
                        icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
                        label: const Text('تحضير بالكود'),
                        style: FilledButton.styleFrom(
                          backgroundColor: AppConstants.secondary,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 13,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      OutlinedButton.icon(
                        onPressed: _pickDate,
                        icon: const Icon(Icons.calendar_today_rounded, size: 16),
                        label: Text(
                          dayPrefix,
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                        style: OutlinedButton.styleFrom(
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: _notesController,
                          decoration: InputDecoration(
                            hintText: 'ملاحظات أو عذر (اختياري)',
                            filled: true,
                            fillColor: AppConstants.surface,
                            isDense: true,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 10,
                            ),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _FilterChipItem(
                          label: 'الكل',
                          selected: _gradeFilter == null,
                          onTap: () => setState(() {
                            _gradeFilter = null;
                            _groupFilter = null;
                          }),
                        ),
                        const SizedBox(width: 6),
                        for (final g in [1, 2, 3]) ...[
                          _FilterChipItem(
                            label: AppConstants.gradeLabel(g)
                                .replaceAll('الصف ', ''),
                            selected: _gradeFilter == g,
                            onTap: () => setState(() {
                              _gradeFilter = g;
                              _groupFilter = null;
                            }),
                          ),
                          const SizedBox(width: 6),
                        ],
                        SizedBox(
                          width: 170,
                          child: DropdownButtonFormField<int?>(
                            initialValue: _groupFilter,
                            isDense: true,
                            decoration: InputDecoration(
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 8,
                              ),
                              filled: true,
                              fillColor: AppConstants.surface,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            items: [
                              const DropdownMenuItem<int?>(
                                value: null,
                                child: Text(
                                  'كل المجموعات',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              ...groups.map(
                                (g) => DropdownMenuItem<int?>(
                                  value: g.id,
                                  child: Text(
                                    g.name,
                                    style: const TextStyle(fontSize: 12),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ),
                            ],
                            onChanged: (val) =>
                                setState(() => _groupFilter = val),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        Expanded(
          child: students.isEmpty
              ? const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Text(
                      'لا يوجد طلاب مطابقون للبحث',
                      style: TextStyle(
                        color: AppConstants.onSurfaceVariant,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  itemCount: students.length,
                  itemBuilder: (context, index) {
                    final student = students[index];
                    final status = widget.controller
                        .attendanceStatusForDay(student, dayPrefix);
                    final isPendingOffline = widget.controller
                        .hasPendingAttendanceForDay(student.id, dayPrefix);
                    final isBusy = _busyStudentId == student.id;

                    return Card(
                      elevation: 0,
                      color: Colors.white,
                      margin: const EdgeInsets.only(bottom: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                        side: BorderSide(
                          color: isPendingOffline
                              ? AppConstants.amber.withValues(alpha: 0.6)
                              : AppConstants.outlineVariant
                                  .withValues(alpha: 0.4),
                        ),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        student.name,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w900,
                                          fontSize: 15,
                                          color: AppConstants.primary,
                                        ),
                                      ),
                                      const SizedBox(height: 3),
                                      Text(
                                        '${student.isLocalOnly ? "طالب أوفلاين" : "كود: ${student.id}"} • ${widget.controller.groupNameById(student.groupId)}',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: AppConstants.onSurfaceVariant,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                if (status != null)
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: _statusColor(status)
                                          .withValues(alpha: 0.12),
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: Text(
                                      isPendingOffline
                                          ? '${AppConstants.attendanceStatusLabel(status)} (أوفلاين)'
                                          : AppConstants.attendanceStatusLabel(
                                              status,
                                            ),
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w900,
                                        color: _statusColor(status),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: _AttendanceBtn(
                                    label: 'حاضر',
                                    icon: Icons.check_circle_outline_rounded,
                                    color: AppConstants.emerald,
                                    active: status == 'present',
                                    disabled: isBusy,
                                    onTap: () =>
                                        _markStudent(student, 'present'),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: _AttendanceBtn(
                                    label: 'غائب',
                                    icon: Icons.cancel_outlined,
                                    color: AppConstants.error,
                                    active: status == 'absent',
                                    disabled: isBusy,
                                    onTap: () =>
                                        _markStudent(student, 'absent'),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: _AttendanceBtn(
                                    label: 'بإذن',
                                    icon: Icons.info_outline_rounded,
                                    color: AppConstants.amber,
                                    active: status == 'excused',
                                    disabled: isBusy,
                                    onTap: () =>
                                        _markStudent(student, 'excused'),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'present':
        return AppConstants.emerald;
      case 'absent':
        return AppConstants.error;
      case 'excused':
        return AppConstants.amber;
      default:
        return AppConstants.secondary;
    }
  }
}

class _FilterChipItem extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FilterChipItem({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.bold,
          color: selected ? Colors.white : AppConstants.onSurface,
        ),
      ),
      selected: selected,
      selectedColor: AppConstants.secondary,
      backgroundColor: AppConstants.surface,
      onSelected: (_) => onTap(),
    );
  }
}

class _AttendanceBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  final bool active;
  final bool disabled;
  final VoidCallback onTap;

  const _AttendanceBtn({
    required this.label,
    required this.icon,
    required this.color,
    required this.active,
    required this.disabled,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? color : color.withValues(alpha: 0.08),
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: disabled ? null : onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: active ? Colors.white : color,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: active ? Colors.white : color,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
