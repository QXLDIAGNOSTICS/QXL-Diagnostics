import 'dart:async';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import 'data/models.dart';
import 'data/providers.dart';
import 'features/custody_screens.dart';
import 'features/home_screen.dart';
import 'features/job_screen.dart';
import 'features/login_screen.dart';
import 'features/password_screens.dart';

final _authRefresh = ValueNotifier<int>(0);

final routerProvider = Provider<GoRouter>((ref) {
  ref.listen(sessionProvider, (_, _) => _authRefresh.value++);
  ref.listen(passwordChangeRequiredProvider, (_, _) => _authRefresh.value++);
  return GoRouter(
    initialLocation: '/',
    refreshListenable: _authRefresh,
    redirect: (context, state) {
      final session = ref.read(sessionProvider);
      if (session.isLoading && !session.hasValue) return null;
      final here = state.matchedLocation;
      if (ref.read(passwordChangeRequiredProvider)) {
        return here == '/set-password' ? null : '/set-password';
      }
      final signedIn = session.value != null;
      const signedOutPages = {'/login', '/forgot-password'};
      if (!signedIn && !signedOutPages.contains(here)) return '/login';
      if (signedIn && (signedOutPages.contains(here) || here == '/set-password')) return '/';
      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (_, _) => const HomeScreen()),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(path: '/set-password', builder: (_, _) => const SetPasswordScreen()),
      GoRoute(
        path: '/forgot-password',
        builder: (_, s) => ResetPasswordScreen(identifier: s.extra is String ? s.extra! as String : null),
      ),
      GoRoute(
        path: '/change-password',
        builder: (_, s) =>
            ResetPasswordScreen(identifier: s.extra is String ? s.extra! as String : null, signedIn: true),
      ),
      GoRoute(
        path: '/jobs/:id',
        builder: (_, s) => JobScreen(id: s.pathParameters['id']!),
      ),
      GoRoute(path: '/handover', builder: (_, _) => const HandoverScreen()),
      GoRoute(
        path: '/manifests/:id',
        builder: (_, s) => ManifestScreen(manifest: s.extra! as Manifest),
      ),
      GoRoute(path: '/sync', builder: (_, _) => const SyncScreen()),
      GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
    ],
  );
});

class CollectorApp extends ConsumerStatefulWidget {
  const CollectorApp({super.key});

  @override
  ConsumerState<CollectorApp> createState() => _CollectorAppState();
}

class _CollectorAppState extends ConsumerState<CollectorApp> {
  Timer? _syncTimer;
  late final AppLifecycleListener _lifecycle;
  final _subs = <StreamSubscription<Object?>>[];
  late final UpdatesWatcher _watcher;
  bool _pushRegistered = false;

  @override
  void initState() {
    super.initState();
    final queue = ref.read(offlineQueueProvider);
    unawaited(queue.load().then((_) => queue.flush()));
    _syncTimer = Timer.periodic(const Duration(seconds: 30), (_) => queue.flush());
    _lifecycle = AppLifecycleListener(
      onResume: () {
        unawaited(queue.flush());
        ref.invalidate(jobsProvider('today'));
      },
    );
    final push = ref.read(pushServiceProvider);
    final notifier = ref.read(localNotifierProvider);
    // New jobs, reassignments and cancellations: refresh the lists at once
    // and, when the server can't push, show them as phone notifications.
    _watcher = UpdatesWatcher(
      api: ref.read(apiClientProvider),
      notifier: notifier,
      pushActive: () => _pushRegistered,
      onUpdates: (updates) {
        for (final u in updates) {
          _refreshFor(u.data);
        }
      },
    );
    _subs.add(notifier.taps.listen(_openJob));
    if (push.enabled) {
      _subs
        ..add(push.taps.listen(_openJob))
        ..add(
          push.foreground.listen((data) {
            _refreshFor(data);
            // Android doesn't show a push while the app is open; show it here.
            final title = data['title'];
            if (title != null) notifier.show(title: title, body: data['body'] ?? '', data: data);
          }),
        )
        ..add(push.tokenRefresh.listen(_register));
    }
    ref.listenManual(sessionProvider.select((s) => s.value?.userId), (prev, next) {
      if (next == null) {
        _watcher.stop();
        _pushRegistered = false;
      } else if (next != prev) {
        _watcher.start();
        _register();
      }
    }, fireImmediately: true);
    final launch = notifier.takeLaunchData();
    if (launch != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _openJob(launch));
    }
  }

  void _refreshFor(Map<String, String> data) {
    ref.invalidate(jobsProvider('today'));
    final job = data['job_id'];
    if (job != null) ref.invalidate(jobProvider(job));
  }

  void _openJob(Map<String, String> data) {
    final job = data['job_id'];
    if (job != null) ref.read(routerProvider).push('/jobs/$job');
  }

  @override
  void dispose() {
    _watcher.stop();
    _syncTimer?.cancel();
    _lifecycle.dispose();
    for (final s in _subs) {
      s.cancel();
    }
    super.dispose();
  }

  Future<void> _register([String? token]) async {
    final push = ref.read(pushServiceProvider);
    final value = token ?? await push.token();
    if (value == null) {
      // No push on this phone: the app shows updates itself.
      await ref.read(localNotifierProvider).requestPermission();
      return;
    }
    try {
      await ref.read(repositoryProvider).registerDevice(value, Platform.isIOS ? 'ios' : 'android');
      _pushRegistered = true;
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'QXL Collector',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      routerConfig: ref.watch(routerProvider),
      builder: (context, child) {
        final media = MediaQuery.of(context);
        return MediaQuery(
          data: media.copyWith(textScaler: media.textScaler.clamp(maxScaleFactor: 1.8)),
          child: ConnectionBanner(
            status: ref.read(apiClientProvider).connection,
            // Back online: send queued actions and reload the job list.
            onReconnect: () {
              unawaited(ref.read(offlineQueueProvider).flush());
              ref.invalidate(jobsProvider('today'));
              _watcher.check();
            },
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
    );
  }
}
