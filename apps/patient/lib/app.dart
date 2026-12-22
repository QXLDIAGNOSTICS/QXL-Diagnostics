import 'dart:async';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import 'data/providers.dart';
import 'features/auth/auth_controller.dart';
import 'features/referral/referral_providers.dart';
import 'features/visits/collect_providers.dart';
import 'routing/router.dart';

class QxlApp extends ConsumerStatefulWidget {
  const QxlApp({super.key});

  @override
  ConsumerState<QxlApp> createState() => _QxlAppState();
}

class _QxlAppState extends ConsumerState<QxlApp> {
  final _subs = <StreamSubscription<Object?>>[];
  late final UpdatesWatcher _watcher;
  bool _pushRegistered = false;

  @override
  void initState() {
    super.initState();
    final push = ref.read(pushServiceProvider);
    final notifier = ref.read(localNotifierProvider);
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
    _subs.add(notifier.taps.listen(_openFromNotification));
    if (push.enabled) {
      _subs
        ..add(push.taps.listen(_openFromNotification))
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
    // Start or stop watching for updates as people sign in and out.
    ref.listenManual(currentUserIdProvider, (previous, next) {
      if (next == null) {
        _watcher.stop();
        _pushRegistered = false;
      } else if (next != previous) {
        _watcher.start();
        _register();
      }
    }, fireImmediately: true);
    // Opened by tapping one of the app's own notifications.
    final launch = notifier.takeLaunchData();
    if (launch != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _openFromNotification(launch));
    }
  }

  @override
  void dispose() {
    _watcher.stop();
    for (final s in _subs) {
      s.cancel();
    }
    super.dispose();
  }

  /// Refresh whatever a message is about; the inbox mirrors it.
  void _refreshFor(Map<String, String> data) {
    ref.invalidate(inboxProvider);
    final visitId = data['visit_id'];
    if (visitId != null) refreshVisitData(ref, visitId);
    final referralId = data['referral_id'];
    if (referralId != null) refreshReferralData(ref, referralId);
  }

  void _openFromNotification(Map<String, String> data) {
    final visitId = data['visit_id'];
    final referralId = data['referral_id'];
    final router = ref.read(routerProvider);
    if (visitId != null) {
      router.push(Routes.visit(visitId));
    } else if (referralId != null) {
      router.push(Routes.referral(referralId));
    } else {
      router.push(Routes.inbox);
    }
  }

  Future<void> _register([String? token]) async {
    if (ref.read(currentUserIdProvider) == null) return;
    final push = ref.read(pushServiceProvider);
    final value = token ?? await push.token();
    if (value == null) {
      // No push on this phone: the app shows updates itself, so it still
      // needs permission to post notifications.
      await ref.read(localNotifierProvider).requestPermission();
      return;
    }
    try {
      await ref.read(collectRepositoryProvider).registerDevice(value, Platform.isIOS ? 'ios' : 'android');
      _pushRegistered = true;
    } catch (_) {
      // Retried on the next sign-in or token refresh.
    }
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      title: 'QXL Diagnostics',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      routerConfig: router,
      builder: (context, child) {
        // Respect the user's text size, but cap extreme scales so key
        // booking controls stay usable.
        final media = MediaQuery.of(context);
        return MediaQuery(
          data: media.copyWith(textScaler: media.textScaler.clamp(maxScaleFactor: 2.0)),
          child: ConnectionBanner(
            status: ref.read(apiClientProvider).connection,
            // Back online: bring the open screens and the inbox up to date.
            onReconnect: () {
              ref.invalidate(myVisitsProvider);
              ref.invalidate(inboxProvider);
              _watcher.check();
            },
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
    );
  }
}
