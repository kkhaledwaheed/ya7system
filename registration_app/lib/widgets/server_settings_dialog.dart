import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../services/api_service.dart';
import '../services/sync_controller.dart';

Future<void> showServerSettingsDialog(
  BuildContext context,
  SyncController controller,
) async {
  await showDialog<void>(
    context: context,
    builder: (ctx) => _ServerSettingsDialog(controller: controller),
  );
}

class _ServerSettingsDialog extends StatefulWidget {
  final SyncController controller;

  const _ServerSettingsDialog({required this.controller});

  @override
  State<_ServerSettingsDialog> createState() => _ServerSettingsDialogState();
}

class _ServerSettingsDialogState extends State<_ServerSettingsDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _urlController;
  bool _testing = false;
  bool _saving = false;
  String? _statusMessage;
  bool _statusIsSuccess = false;

  @override
  void initState() {
    super.initState();
    _urlController = TextEditingController(text: widget.controller.apiBaseUrl);
  }

  @override
  void dispose() {
    _urlController.dispose();
    super.dispose();
  }

  Future<void> _testConnection() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();

    setState(() {
      _testing = true;
      _statusMessage = null;
    });

    final error = await widget.controller.testServerConnection(
      _urlController.text.trim(),
    );

    if (!mounted) return;
    setState(() {
      _testing = false;
      if (error == null) {
        _statusIsSuccess = true;
        _statusMessage = 'تم الاتصال بالخادم بنجاح';
      } else {
        _statusIsSuccess = false;
        _statusMessage = error;
      }
    });
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();

    setState(() => _saving = true);
    try {
      await widget.controller.updateApiBaseUrl(_urlController.text.trim());
      if (mounted) {
        Navigator.of(context).pop();
      }
    } finally {
      if (mounted) {
        setState(() => _saving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final busy = _testing || _saving;

    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: const Row(
        children: [
          Icon(Icons.dns_rounded, color: AppConstants.secondary),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              'إعدادات رابط الخادم',
              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
            ),
          ),
        ],
      ),
      content: SizedBox(
        width: 420,
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'أدخل رابط ملف api.php أو رابط الخادم البديل في حال توقف النطاق الحالي.',
                style: TextStyle(
                  fontSize: 12,
                  color: AppConstants.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _urlController,
                enabled: !busy,
                textDirection: TextDirection.ltr,
                keyboardType: TextInputType.url,
                decoration: InputDecoration(
                  labelText: 'رابط الخادم (API URL)',
                  hintText: 'https://example.com/mimi/api.php',
                  filled: true,
                  fillColor: AppConstants.surface,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                validator: (val) => ApiService.validateBaseUrl(val ?? ''),
              ),
              const SizedBox(height: 10),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: TextButton.icon(
                  onPressed: busy
                      ? null
                      : () {
                          _urlController.text = AppConstants.apiBaseUrl;
                          setState(() => _statusMessage = null);
                        },
                  icon: const Icon(Icons.restore_rounded, size: 18),
                  label: const Text('استعادة الرابط الافتراضي'),
                ),
              ),
              if (_statusMessage != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: _statusIsSuccess
                        ? const Color(0xFFD1FAE5)
                        : const Color(0xFFFFDAD6),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        _statusIsSuccess
                            ? Icons.check_circle_rounded
                            : Icons.error_outline_rounded,
                        color: _statusIsSuccess
                            ? AppConstants.emerald
                            : AppConstants.error,
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _statusMessage!,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: _statusIsSuccess
                                ? AppConstants.emerald
                                : AppConstants.error,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
      actions: [
        OutlinedButton(
          onPressed: busy ? null : _testConnection,
          child: _testing
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('اختبار الاتصال'),
        ),
        TextButton(
          onPressed: busy ? null : () => Navigator.of(context).pop(),
          child: const Text('إلغاء'),
        ),
        FilledButton(
          onPressed: busy ? null : _save,
          style: FilledButton.styleFrom(
            backgroundColor: AppConstants.secondary,
          ),
          child: _saving
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : const Text('حفظ'),
        ),
      ],
    );
  }
}
