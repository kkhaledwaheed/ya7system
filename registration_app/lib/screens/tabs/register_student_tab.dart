import 'package:flutter/material.dart';
import '../../core/constants.dart';
import '../../models/app_models.dart';
import '../../services/api_service.dart';
import '../../services/sync_controller.dart';

class RegisterStudentTab extends StatefulWidget {
  final SyncController controller;

  const RegisterStudentTab({super.key, required this.controller});

  @override
  State<RegisterStudentTab> createState() => _RegisterStudentTabState();
}

class _RegisterStudentTabState extends State<RegisterStudentTab> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _guardianPhoneController = TextEditingController();
  final _feeController = TextEditingController(text: '150');

  int _selectedGrade = 1;
  int? _selectedGroupId;
  bool _submitting = false;

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _guardianPhoneController.dispose();
    _feeController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();

    setState(() => _submitting = true);
    try {
      final fee = int.tryParse(_feeController.text.trim()) ?? 150;
      final outcome = await widget.controller.registerStudent(
        name: _nameController.text.trim(),
        phone: _phoneController.text.trim(),
        guardianPhone: _guardianPhoneController.text.trim(),
        grade: _selectedGrade,
        subscriptionFee: fee,
        groupId: _selectedGroupId,
      );

      if (!mounted) return;
      _nameController.clear();
      _phoneController.clear();
      _guardianPhoneController.clear();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor:
              outcome.savedOnline ? AppConstants.emerald : AppConstants.amber,
          content: Row(
            children: [
              Icon(
                outcome.savedOnline
                    ? Icons.cloud_done_rounded
                    : Icons.offline_pin_rounded,
                color: Colors.white,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  outcome.message,
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
        ),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppConstants.error,
          content: Text(
            e.message,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final availableGroups =
        widget.controller.groupsForCurrentYear(grade: _selectedGrade);
    if (_selectedGroupId != null &&
        !availableGroups.any((g) => g.id == _selectedGroupId)) {
      _selectedGroupId = null;
    }

    final recentStudents =
        widget.controller.studentsForCurrentYear().take(12).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
            side: BorderSide(
              color: AppConstants.outlineVariant.withValues(alpha: 0.45),
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppConstants.secondaryFixed,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: const Icon(
                          Icons.person_add_alt_1_rounded,
                          color: AppConstants.secondary,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'تسجيل طالب جديد',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w900,
                                color: AppConstants.primary,
                              ),
                            ),
                            Text(
                              widget.controller.canUseNetwork
                                  ? 'سيتم الحفظ مباشرة على قاعدة البيانات'
                                  : 'سيتم الحفظ أوفلاين حتى توفر الإنترنت',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                                color: widget.controller.canUseNetwork
                                    ? AppConstants.emerald
                                    : AppConstants.amber,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'الصف الدراسي',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.bold,
                      color: AppConstants.onSurface,
                    ),
                  ),
                  const SizedBox(height: 8),
                  SegmentedButton<int>(
                    segments: const [
                      ButtonSegment(value: 1, label: Text('أولى إعدادي')),
                      ButtonSegment(value: 2, label: Text('ثانية إعدادي')),
                      ButtonSegment(value: 3, label: Text('ثالثة إعدادي')),
                    ],
                    selected: {_selectedGrade},
                    onSelectionChanged: _submitting
                        ? null
                        : (set) {
                            setState(() {
                              _selectedGrade = set.first;
                              _selectedGroupId = null;
                            });
                          },
                  ),
                  const SizedBox(height: 16),
                  DropdownButtonFormField<int?>(
                    initialValue: _selectedGroupId,
                    decoration: InputDecoration(
                      labelText: 'المجموعة الدراسية',
                      prefixIcon: const Icon(Icons.groups_rounded),
                      filled: true,
                      fillColor: AppConstants.surface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    items: [
                      const DropdownMenuItem<int?>(
                        value: null,
                        child: Text('بدون مجموعة'),
                      ),
                      ...availableGroups.map(
                        (g) => DropdownMenuItem<int?>(
                          value: g.id,
                          child: Text(
                            g.time.isNotEmpty ? '${g.name} (${g.time})' : g.name,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ),
                    ],
                    onChanged: _submitting
                        ? null
                        : (val) => setState(() => _selectedGroupId = val),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _nameController,
                    enabled: !_submitting,
                    textInputAction: TextInputAction.next,
                    decoration: InputDecoration(
                      labelText: 'اسم الطالب بالكامل *',
                      hintText: 'أدخل الاسم الرباعي',
                      prefixIcon: const Icon(Icons.badge_outlined),
                      filled: true,
                      fillColor: AppConstants.surface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    validator: (val) => val == null || val.trim().isEmpty
                        ? 'اسم الطالب مطلوب'
                        : null,
                  ),
                  const SizedBox(height: 16),
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final isWide = constraints.maxWidth > 520;
                      final phoneField = TextFormField(
                        controller: _phoneController,
                        enabled: !_submitting,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.next,
                        decoration: InputDecoration(
                          labelText: 'رقم هاتف الطالب',
                          hintText: '01012345678',
                          prefixIcon: const Icon(Icons.phone_android_rounded),
                          filled: true,
                          fillColor: AppConstants.surface,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                        ),
                      );
                      final guardianField = TextFormField(
                        controller: _guardianPhoneController,
                        enabled: !_submitting,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.next,
                        decoration: InputDecoration(
                          labelText: 'رقم هاتف ولي الأمر',
                          hintText: '01212345678',
                          prefixIcon: const Icon(Icons.phone_rounded),
                          filled: true,
                          fillColor: AppConstants.surface,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                        ),
                      );
                      if (isWide) {
                        return Row(
                          children: [
                            Expanded(child: phoneField),
                            const SizedBox(width: 12),
                            Expanded(child: guardianField),
                          ],
                        );
                      }
                      return Column(
                        children: [
                          phoneField,
                          const SizedBox(height: 16),
                          guardianField,
                        ],
                      );
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _feeController,
                    enabled: !_submitting,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      labelText: 'قيمة الاشتراك الشهري (ج.م)',
                      hintText: '150',
                      prefixIcon: const Icon(Icons.payments_outlined),
                      filled: true,
                      fillColor: AppConstants.surface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    validator: (val) {
                      final parsed = int.tryParse((val ?? '').trim());
                      if (parsed == null || parsed < 0) {
                        return 'أدخل قيمة اشتراك صحيحة';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 22),
                  FilledButton.icon(
                    onPressed: _submitting ? null : _submit,
                    icon: _submitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : Icon(
                            widget.controller.canUseNetwork
                                ? Icons.cloud_upload_rounded
                                : Icons.save_rounded,
                          ),
                    label: Text(
                      widget.controller.canUseNetwork
                          ? 'تسجيل الطالب في السيستم'
                          : 'حفظ الطالب أوفلاين',
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: widget.controller.canUseNetwork
                          ? AppConstants.secondary
                          : AppConstants.amber,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 20),
        Text(
          'أحدث الطلاب (${recentStudents.length})',
          style: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w900,
            color: AppConstants.primary,
          ),
        ),
        const SizedBox(height: 10),
        if (recentStudents.isEmpty)
          Card(
            elevation: 0,
            color: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
            ),
            child: const Padding(
              padding: EdgeInsets.all(24),
              child: Text(
                'لا يوجد طلاب مسجلين لهذه السنة حتى الآن',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppConstants.onSurfaceVariant),
              ),
            ),
          )
        else
          ...recentStudents.map(
            (student) => _RecentStudentTile(
              student: student,
              groupName: widget.controller.groupNameById(student.groupId),
            ),
          ),
      ],
    );
  }
}

class _RecentStudentTile extends StatelessWidget {
  final StudentRecord student;
  final String groupName;

  const _RecentStudentTile({
    required this.student,
    required this.groupName,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      color: Colors.white,
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: student.isLocalOnly
              ? AppConstants.amber.withValues(alpha: 0.5)
              : AppConstants.outlineVariant.withValues(alpha: 0.35),
        ),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        leading: CircleAvatar(
          backgroundColor: student.isLocalOnly
              ? const Color(0xFFFEF3C7)
              : AppConstants.secondaryFixed,
          child: Icon(
            student.isLocalOnly
                ? Icons.offline_pin_rounded
                : Icons.person_rounded,
            color: student.isLocalOnly
                ? AppConstants.amber
                : AppConstants.secondary,
          ),
        ),
        title: Text(
          student.name,
          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
        ),
        subtitle: Text(
          '${AppConstants.gradeLabel(student.grade)} • $groupName',
          style: const TextStyle(fontSize: 12),
        ),
        trailing: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: student.isLocalOnly
                ? const Color(0xFFFEF3C7)
                : AppConstants.surfaceLow,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            student.isLocalOnly ? 'أوفلاين' : 'كود: ${student.id}',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              color: student.isLocalOnly
                  ? AppConstants.amber
                  : AppConstants.secondary,
            ),
          ),
        ),
      ),
    );
  }
}
