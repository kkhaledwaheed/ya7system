import 'dart:async';
import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../services/sync_controller.dart';
import '../widgets/sync_prompt_dialog.dart';
import 'tabs/attendance_tab.dart';
import 'tabs/offline_queue_tab.dart';
import 'tabs/register_student_tab.dart';

class HomeScreen extends StatefulWidget {
  final SyncController controller;

  const HomeScreen({super.key, required this.controller});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  int _selectedTab = 0;
  bool _isPromptOpen = false;
  StreamSubscription<void>? _promptSub;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _promptSub = widget.controller.onSyncPromptNeeded.listen((_) {
      _maybeShowSyncPrompt();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (widget.controller.canUseNetwork && widget.controller.hasPendingData) {
        _maybeShowSyncPrompt();
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _promptSub?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      widget.controller.checkConnectionAndPromptIfNeeded();
    }
  }

  Future<void> _maybeShowSyncPrompt() async {
    if (!mounted ||
        _isPromptOpen ||
        !widget.controller.canUseNetwork ||
        !widget.controller.hasPendingData) {
      return;
    }
    _isPromptOpen = true;
    try {
      await showSyncPromptDialog(context, widget.controller);
    } finally {
      widget.controller.markPromptHandled();
      _isPromptOpen = false;
    }
  }

  Future<void> _openYearTermPicker() async {
    final years = widget.controller.years.isNotEmpty
        ? widget.controller.years
        : [widget.controller.selectedYear ?? DateTime.now().year.toString()];
    String tempYear = widget.controller.selectedYear ?? years.first;
    String tempTerm = widget.controller.selectedTerm;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
          title: const Text(
            'السنة والفصل الدراسي',
            style: TextStyle(fontWeight: FontWeight.w900),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<String>(
                initialValue: years.contains(tempYear) ? tempYear : years.first,
                decoration: InputDecoration(
                  labelText: 'السنة الدراسية',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: years
                    .map(
                      (y) => DropdownMenuItem(value: y, child: Text('سنة $y')),
                    )
                    .toList(),
                onChanged: (val) {
                  if (val != null) setDialogState(() => tempYear = val);
                },
              ),
              const SizedBox(height: 14),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: '1', label: Text('الترم الأول')),
                  ButtonSegment(value: '2', label: Text('الترم الثاني')),
                ],
                selected: {tempTerm},
                onSelectionChanged: (set) {
                  setDialogState(() => tempTerm = set.first);
                },
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('إلغاء'),
            ),
            FilledButton(
              onPressed: () async {
                await widget.controller.selectYear(tempYear);
                await widget.controller.selectTerm(tempTerm);
                if (ctx.mounted) Navigator.of(ctx).pop();
              },
              style: FilledButton.styleFrom(
                backgroundColor: AppConstants.secondary,
              ),
              child: const Text('حفظ'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _confirmLogout() async {
    final hasPending = widget.controller.hasPendingData;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        title: const Text(
          'تسجيل الخروج',
          style: TextStyle(fontWeight: FontWeight.w900),
        ),
        content: Text(
          hasPending
              ? 'لديك ${widget.controller.pendingCount} بيانات مسجلة أوفلاين لم تُرفع بعد. ستبقى محفوظة على الجهاز، هل تريد تسجيل الخروج؟'
              : 'هل تريد تسجيل الخروج من الحساب؟',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('إلغاء'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(backgroundColor: AppConstants.error),
            child: const Text('خروج'),
          ),
        ],
      ),
    );
    if (ok == true) {
      await widget.controller.logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.controller.user;
    final pendingCount = widget.controller.pendingCount;
    final isWide = MediaQuery.of(context).size.width >= 820;

    final tabs = [
      RegisterStudentTab(controller: widget.controller),
      AttendanceTab(controller: widget.controller),
      OfflineQueueTab(controller: widget.controller),
    ];

    return Scaffold(
      backgroundColor: AppConstants.surface,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        titleSpacing: 16,
        title: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: AppConstants.secondary,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(
                Icons.school_rounded,
                color: Colors.white,
                size: 22,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    user?.name ?? 'YA EDU',
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: AppConstants.primary,
                    ),
                  ),
                  Text(
                    'سنة ${widget.controller.selectedYear ?? '-'} • ${widget.controller.selectedTerm == '2' ? 'الترم الثاني' : 'الترم الأول'}',
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: AppConstants.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          InkWell(
            onTap: () => widget.controller.checkConnectionAndPromptIfNeeded(),
            borderRadius: BorderRadius.circular(20),
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 10),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: widget.controller.canUseNetwork
                    ? const Color(0xFFD1FAE5)
                    : const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    widget.controller.canUseNetwork
                        ? Icons.wifi_rounded
                        : Icons.wifi_off_rounded,
                    size: 15,
                    color: widget.controller.canUseNetwork
                        ? AppConstants.emerald
                        : AppConstants.amber,
                  ),
                  const SizedBox(width: 5),
                  Text(
                    widget.controller.canUseNetwork ? 'متصل' : 'أوفلاين',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: widget.controller.canUseNetwork
                          ? AppConstants.emerald
                          : AppConstants.amber,
                    ),
                  ),
                ],
              ),
            ),
          ),
          IconButton(
            tooltip: 'تغيير السنة والترم',
            onPressed: _openYearTermPicker,
            icon: const Icon(Icons.calendar_month_rounded),
          ),
          IconButton(
            tooltip: 'تسجيل الخروج',
            onPressed: _confirmLogout,
            icon: const Icon(Icons.logout_rounded, color: AppConstants.error),
          ),
        ],
      ),
      body: Column(
        children: [
          if (widget.controller.hasPendingData)
            _PendingBanner(
              count: pendingCount,
              isOnline: widget.controller.canUseNetwork,
              onUploadPressed: () =>
                  executeSyncWithFeedback(context, widget.controller),
              onViewPressed: () => setState(() => _selectedTab = 2),
            ),
          Expanded(
            child: Row(
              children: [
                if (isWide)
                  NavigationRail(
                    selectedIndex: _selectedTab,
                    onDestinationSelected: (idx) =>
                        setState(() => _selectedTab = idx),
                    backgroundColor: Colors.white,
                    labelType: NavigationRailLabelType.all,
                    selectedIconTheme: const IconThemeData(
                      color: AppConstants.secondary,
                    ),
                    selectedLabelTextStyle: const TextStyle(
                      color: AppConstants.secondary,
                      fontWeight: FontWeight.w900,
                      fontSize: 12,
                    ),
                    destinations: [
                      const NavigationRailDestination(
                        icon: Icon(Icons.person_add_outlined),
                        selectedIcon: Icon(Icons.person_add_rounded),
                        label: Text('تسجيل طالب'),
                      ),
                      const NavigationRailDestination(
                        icon: Icon(Icons.fact_check_outlined),
                        selectedIcon: Icon(Icons.fact_check_rounded),
                        label: Text('تسجيل الحضور'),
                      ),
                      NavigationRailDestination(
                        icon: Badge(
                          isLabelVisible: pendingCount > 0,
                          label: Text('$pendingCount'),
                          child: const Icon(Icons.cloud_sync_outlined),
                        ),
                        selectedIcon: Badge(
                          isLabelVisible: pendingCount > 0,
                          label: Text('$pendingCount'),
                          child: const Icon(Icons.cloud_sync_rounded),
                        ),
                        label: const Text('المزامنة'),
                      ),
                    ],
                  ),
                Expanded(
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 920),
                      child: IndexedStack(
                        index: _selectedTab,
                        children: tabs,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: isWide
          ? null
          : NavigationBar(
              selectedIndex: _selectedTab,
              backgroundColor: Colors.white,
              indicatorColor: AppConstants.secondaryFixed,
              onDestinationSelected: (idx) =>
                  setState(() => _selectedTab = idx),
              destinations: [
                const NavigationDestination(
                  icon: Icon(Icons.person_add_outlined),
                  selectedIcon: Icon(
                    Icons.person_add_rounded,
                    color: AppConstants.secondary,
                  ),
                  label: 'تسجيل طالب',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.fact_check_outlined),
                  selectedIcon: Icon(
                    Icons.fact_check_rounded,
                    color: AppConstants.secondary,
                  ),
                  label: 'تسجيل الحضور',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: pendingCount > 0,
                    label: Text('$pendingCount'),
                    child: const Icon(Icons.cloud_sync_outlined),
                  ),
                  selectedIcon: Badge(
                    isLabelVisible: pendingCount > 0,
                    label: Text('$pendingCount'),
                    child: const Icon(
                      Icons.cloud_sync_rounded,
                      color: AppConstants.secondary,
                    ),
                  ),
                  label: 'المزامنة',
                ),
              ],
            ),
    );
  }
}

class _PendingBanner extends StatelessWidget {
  final int count;
  final bool isOnline;
  final VoidCallback onUploadPressed;
  final VoidCallback onViewPressed;

  const _PendingBanner({
    required this.count,
    required this.isOnline,
    required this.onUploadPressed,
    required this.onViewPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: isOnline ? AppConstants.secondary : const Color(0xFFFEF3C7),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: Row(
          children: [
            Icon(
              isOnline
                  ? Icons.cloud_upload_rounded
                  : Icons.offline_bolt_rounded,
              size: 20,
              color: isOnline ? Colors.white : AppConstants.amber,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                isOnline
                    ? 'يوجد $count تسجيلات أوفلاين جاهزة للرفع على قاعدة البيانات'
                    : 'الوضع أوفلاين: يوجد $count تسجيلات محفوظة محلياً',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: isOnline ? Colors.white : AppConstants.primary,
                ),
              ),
            ),
            if (isOnline)
              FilledButton(
                onPressed: onUploadPressed,
                style: FilledButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: AppConstants.secondary,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  minimumSize: Size.zero,
                ),
                child: const Text(
                  'رفع الآن',
                  style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                ),
              )
            else
              TextButton(
                onPressed: onViewPressed,
                child: const Text(
                  'عرض',
                  style: TextStyle(
                    fontWeight: FontWeight.w900,
                    fontSize: 12,
                    color: AppConstants.amber,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
