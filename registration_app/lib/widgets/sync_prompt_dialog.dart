import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../models/app_models.dart';
import '../services/sync_controller.dart';

Future<void> showSyncPromptDialog(
  BuildContext context,
  SyncController controller,
) async {
  if (!controller.hasPendingData) return;

  final studentsCount = controller.pendingStudents.length;
  final attendanceCount = controller.pendingAttendance.length;

  final shouldUpload = await showDialog<bool>(
    context: context,
    barrierDismissible: true,
    builder: (ctx) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      icon: Container(
        width: 56,
        height: 56,
        decoration: BoxDecoration(
          color: AppConstants.secondaryFixed,
          borderRadius: BorderRadius.circular(18),
        ),
        child: const Icon(
          Icons.cloud_upload_rounded,
          color: AppConstants.secondary,
          size: 30,
        ),
      ),
      title: const Text(
        'تم الاتصال بالإنترنت',
        textAlign: TextAlign.center,
        style: TextStyle(fontWeight: FontWeight.w900, fontSize: 19),
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text(
            'يوجد بيانات مسجلة أوفلاين على هذا الجهاز. هل تريد رفعها الآن إلى قاعدة البيانات؟',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 14, color: AppConstants.onSurfaceVariant),
          ),
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppConstants.surfaceLow,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppConstants.surfaceContainer),
            ),
            child: Column(
              children: [
                if (studentsCount > 0)
                  _CountRow(
                    icon: Icons.person_add_alt_1_rounded,
                    label: 'طلاب جدد مسجلين أوفلاين',
                    count: studentsCount,
                  ),
                if (studentsCount > 0 && attendanceCount > 0)
                  const Divider(height: 16),
                if (attendanceCount > 0)
                  _CountRow(
                    icon: Icons.fact_check_rounded,
                    label: 'سجلات حضور أوفلاين',
                    count: attendanceCount,
                  ),
              ],
            ),
          ),
        ],
      ),
      actionsAlignment: MainAxisAlignment.center,
      actionsPadding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      actions: [
        OutlinedButton(
          onPressed: () => Navigator.of(ctx).pop(false),
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
          ),
          child: const Text(
            'لاحقاً',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
        FilledButton.icon(
          onPressed: () => Navigator.of(ctx).pop(true),
          icon: const Icon(Icons.cloud_done_rounded, size: 18),
          label: const Text(
            'رفع الآن على قاعدة البيانات',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          style: FilledButton.styleFrom(
            backgroundColor: AppConstants.secondary,
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
          ),
        ),
      ],
    ),
  );

  if (shouldUpload == true && context.mounted) {
    await executeSyncWithFeedback(context, controller);
  }
}

Future<void> executeSyncWithFeedback(
  BuildContext context,
  SyncController controller,
) async {
  showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (_) => PopScope(
      canPop: false,
      child: AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        content: const Padding(
          padding: EdgeInsets.symmetric(vertical: 12),
          child: Row(
            children: [
              CircularProgressIndicator(color: AppConstants.secondary),
              SizedBox(width: 18),
              Expanded(
                child: Text(
                  'جاري رفع البيانات إلى قاعدة البيانات...',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );

  final result = await controller.syncAllPending();
  if (!context.mounted) return;
  Navigator.of(context, rootNavigator: true).pop();
  await showSyncResultDialog(context, result);
}

Future<void> showSyncResultDialog(
  BuildContext context,
  SyncResult result,
) async {
  final allSuccess = !result.hasErrors && result.totalSynced > 0;
  await showDialog<void>(
    context: context,
    builder: (ctx) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      icon: Icon(
        allSuccess
            ? Icons.check_circle_rounded
            : (result.totalSynced > 0
                ? Icons.warning_amber_rounded
                : Icons.error_outline_rounded),
        size: 46,
        color: allSuccess
            ? AppConstants.emerald
            : (result.totalSynced > 0
                ? AppConstants.amber
                : AppConstants.error),
      ),
      title: Text(
        allSuccess
            ? 'تم رفع البيانات بنجاح'
            : (result.totalSynced > 0
                ? 'اكتمل الرفع مع بعض الملاحظات'
                : 'تعذر رفع البيانات'),
        textAlign: TextAlign.center,
        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'تم رفع ${result.studentsSynced} طالب و ${result.attendanceSynced} سجل حضور على قاعدة البيانات.',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 14),
            ),
            if (result.assignedStudentCodes.isNotEmpty) ...[
              const SizedBox(height: 14),
              const Text(
                'أكواد الطلاب الصادرة:',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppConstants.surfaceLow,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: result.assignedStudentCodes
                      .map(
                        (c) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 2),
                          child: Text(
                            '• $c',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                              color: AppConstants.emerald,
                            ),
                          ),
                        ),
                      )
                      .toList(),
                ),
              ),
            ],
            if (result.errors.isNotEmpty) ...[
              const SizedBox(height: 14),
              const Text(
                'عناصر لم تُرفع (ما زالت محفوظة أوفلاين):',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: AppConstants.error,
                ),
              ),
              const SizedBox(height: 6),
              ...result.errors.map(
                (err) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Text(
                    '• $err',
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppConstants.error,
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
      actions: [
        FilledButton(
          onPressed: () => Navigator.of(ctx).pop(),
          style: FilledButton.styleFrom(
            backgroundColor: AppConstants.secondary,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
          child: const Text('حسناً'),
        ),
      ],
    ),
  );
}

class _CountRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final int count;

  const _CountRow({
    required this.icon,
    required this.label,
    required this.count,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 20, color: AppConstants.secondary),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            label,
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: AppConstants.secondary,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            '$count',
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w900,
              fontSize: 12,
            ),
          ),
        ),
      ],
    );
  }
}
