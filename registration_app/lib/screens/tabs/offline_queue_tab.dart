import 'package:flutter/material.dart';
import '../../core/constants.dart';
import '../../services/api_service.dart';
import '../../services/sync_controller.dart';
import '../../widgets/server_settings_dialog.dart';
import '../../widgets/sync_prompt_dialog.dart';

class OfflineQueueTab extends StatelessWidget {
  final SyncController controller;

  const OfflineQueueTab({super.key, required this.controller});

  String _formatTime(DateTime dt) {
    final hh = dt.hour.toString().padLeft(2, '0');
    final mm = dt.minute.toString().padLeft(2, '0');
    return '${dt.year}-${dt.month.toString().padLeft(2, '0')}-${dt.day.toString().padLeft(2, '0')} $hh:$mm';
  }

  Future<void> _refreshCache(BuildContext context) async {
    try {
      await controller.refreshDatabase();
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppConstants.emerald,
          content: Text(
            'تم تحديث بيانات الطلاب والمجموعات بنجاح',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
      );
    } on ApiException catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppConstants.error,
          content: Text(e.message),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final pendingStudents = controller.pendingStudents;
    final pendingAttendance = controller.pendingAttendance;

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
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: controller.canUseNetwork
                            ? const Color(0xFFD1FAE5)
                            : const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(
                        controller.canUseNetwork
                            ? Icons.cloud_done_rounded
                            : Icons.cloud_off_rounded,
                        color: controller.canUseNetwork
                            ? AppConstants.emerald
                            : AppConstants.amber,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            controller.canUseNetwork
                                ? 'متصل بالإنترنت والسيرفر'
                                : (controller.manualOfflineMode
                                    ? 'الوضع الأوفلاين اليدوي مفعّل'
                                    : 'غير متصل بالإنترنت'),
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              color: AppConstants.primary,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            controller.lastSyncTime != null
                                ? 'آخر تحديث للبيانات: ${_formatTime(controller.lastSyncTime!)}'
                                : 'البيانات محفوظة محلياً للعمل أوفلاين',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppConstants.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: const Text(
                    'العمل بالوضع الأوفلاين يدوياً',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  subtitle: const Text(
                    'احفظ كل التسجيلات محلياً وارفعها لاحقاً دفعة واحدة',
                    style: TextStyle(fontSize: 12),
                  ),
                  value: controller.manualOfflineMode,
                  onChanged: (val) => controller.setManualOfflineMode(val),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(
                    Icons.dns_outlined,
                    color: AppConstants.secondary,
                  ),
                  title: const Text(
                    'رابط الخادم',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  subtitle: Text(
                    controller.apiBaseUrl,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textDirection: TextDirection.ltr,
                    style: const TextStyle(fontSize: 11),
                  ),
                  trailing: TextButton(
                    onPressed: () =>
                        showServerSettingsDialog(context, controller),
                    child: const Text('تعديل'),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: controller.hasPendingData &&
                                controller.canUseNetwork &&
                                !controller.isSyncing
                            ? () => executeSyncWithFeedback(context, controller)
                            : null,
                        icon: const Icon(Icons.cloud_upload_rounded),
                        label: Text(
                          'رفع الكل (${controller.pendingCount})',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        style: FilledButton.styleFrom(
                          backgroundColor: AppConstants.secondary,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: controller.canUseNetwork &&
                                !controller.isLoading
                            ? () => _refreshCache(context)
                            : null,
                        icon: const Icon(Icons.sync_rounded),
                        label: const Text(
                          'تحديث السجل المحلي',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 18),
        if (!controller.hasPendingData)
          Card(
            elevation: 0,
            color: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(22),
            ),
            child: const Padding(
              padding: EdgeInsets.all(32),
              child: Column(
                children: [
                  Icon(
                    Icons.verified_rounded,
                    size: 52,
                    color: AppConstants.emerald,
                  ),
                  SizedBox(height: 12),
                  Text(
                    'كل البيانات متزامنة مع قاعدة البيانات',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                      color: AppConstants.primary,
                    ),
                  ),
                  SizedBox(height: 6),
                  Text(
                    'لا توجد تسجيلات طلاب أو سجلات حضور معلقة أوفلاين.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13,
                      color: AppConstants.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
        if (pendingStudents.isNotEmpty) ...[
          Text(
            'طلاب مسجلون أوفلاين (${pendingStudents.length})',
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w900,
              color: AppConstants.primary,
            ),
          ),
          const SizedBox(height: 10),
          ...pendingStudents.map(
            (s) => Card(
              elevation: 0,
              color: Colors.white,
              margin: const EdgeInsets.only(bottom: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
                side: BorderSide(
                  color: AppConstants.amber.withValues(alpha: 0.45),
                ),
              ),
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 8,
                ),
                leading: const CircleAvatar(
                  backgroundColor: Color(0xFFFEF3C7),
                  child: Icon(
                    Icons.person_add_alt_1_rounded,
                    color: AppConstants.amber,
                  ),
                ),
                title: Text(
                  s.name,
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${AppConstants.gradeLabel(s.grade)} • ${controller.groupNameById(s.groupId)} • اشتراك ${s.subscriptionFee} ج.م',
                      style: const TextStyle(fontSize: 12),
                    ),
                    Text(
                      'حُفظ في: ${_formatTime(s.createdAt)}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppConstants.onSurfaceVariant,
                      ),
                    ),
                    if (s.lastError != null && s.lastError!.isNotEmpty)
                      Text(
                        'سبب التأخير: ${s.lastError}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppConstants.error,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                  ],
                ),
                trailing: IconButton(
                  tooltip: 'حذف من قائمة الانتظار',
                  onPressed: () => controller.removePendingStudent(s.localId),
                  icon: const Icon(
                    Icons.delete_outline_rounded,
                    color: AppConstants.error,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 14),
        ],
        if (pendingAttendance.isNotEmpty) ...[
          Text(
            'سجلات حضور أوفلاين (${pendingAttendance.length})',
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w900,
              color: AppConstants.primary,
            ),
          ),
          const SizedBox(height: 10),
          ...pendingAttendance.map(
            (a) => Card(
              elevation: 0,
              color: Colors.white,
              margin: const EdgeInsets.only(bottom: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
                side: BorderSide(
                  color: AppConstants.secondary.withValues(alpha: 0.3),
                ),
              ),
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 8,
                ),
                leading: const CircleAvatar(
                  backgroundColor: AppConstants.secondaryFixed,
                  child: Icon(
                    Icons.fact_check_rounded,
                    color: AppConstants.secondary,
                  ),
                ),
                title: Text(
                  a.studentName,
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'الحالة: ${AppConstants.attendanceStatusLabel(a.status)} • التاريخ: ${a.date} • الترم ${a.term}',
                      style: const TextStyle(fontSize: 12),
                    ),
                    if (a.notes.isNotEmpty)
                      Text(
                        'ملاحظات: ${a.notes}',
                        style: const TextStyle(fontSize: 11),
                      ),
                    if (a.lastError != null && a.lastError!.isNotEmpty)
                      Text(
                        'سبب التأخير: ${a.lastError}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppConstants.error,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                  ],
                ),
                trailing: IconButton(
                  tooltip: 'حذف من قائمة الانتظار',
                  onPressed: () =>
                      controller.removePendingAttendance(a.localId),
                  icon: const Icon(
                    Icons.delete_outline_rounded,
                    color: AppConstants.error,
                  ),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}
