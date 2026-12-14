import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'core/constants.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/sync_controller.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const YaEduRegistrationApp());
}

class YaEduRegistrationApp extends StatefulWidget {
  final SyncController? controller;

  const YaEduRegistrationApp({super.key, this.controller});

  @override
  State<YaEduRegistrationApp> createState() => _YaEduRegistrationAppState();
}

class _YaEduRegistrationAppState extends State<YaEduRegistrationApp> {
  late final SyncController _controller;
  late final bool _ownsController;

  @override
  void initState() {
    super.initState();
    _ownsController = widget.controller == null;
    _controller = widget.controller ?? SyncController();
    _controller.initialize();
  }

  @override
  void dispose() {
    if (_ownsController) {
      _controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: AppConstants.appTitle,
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppConstants.secondary,
          primary: AppConstants.secondary,
          surface: AppConstants.surface,
        ),
        scaffoldBackgroundColor: AppConstants.surface,
      ),
      home: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          if (!_controller.initialized) {
            return const Scaffold(
              body: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: AppConstants.secondary),
                    SizedBox(height: 14),
                    Text(
                      'جاري تجهيز البيانات المحلية...',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppConstants.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }

          if (!_controller.isLoggedIn) {
            return LoginScreen(controller: _controller);
          }

          return HomeScreen(controller: _controller);
        },
      ),
    );
  }
}
