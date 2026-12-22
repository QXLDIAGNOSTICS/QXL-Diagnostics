import 'dart:async';

import 'package:flutter/widgets.dart';

import '../network/api_client.dart';
import 'local_notifier.dart';

/// One message in the account's inbox (`GET /me/inbox`).
class InboxUpdate {
  const InboxUpdate({
    required this.id,
    required this.title,
    required this.body,
    required this.data,
    this.read = false,
  });

  final String id;
  final bool read;
  final String title;
  final String body;
  final Map<String, String> data;
}

/// Checks the inbox every [interval] while signed in and the app is in the
/// foreground, and straight away whenever the app comes back to the front.
///
/// - [onUpdates] gets every message that arrived since the last check, so
///   the app can refresh the screens they are about straight away.
/// - When the server can't send push notifications (no Firebase key on the
///   server, or this phone has no push token), new messages are also shown
///   as phone notifications through [notifier]. With push working, Firebase
///   shows them instead, so they never appear twice.
///
/// Messages already in the inbox when watching starts are not announced.
///
/// Android cuts off network access for apps in the background and may freeze
/// them mid-request, so the watcher doesn't poll there, and a check left
/// hanging from the background never holds up the ones after it.
class UpdatesWatcher with WidgetsBindingObserver {
  UpdatesWatcher({
    required this.api,
    required this.notifier,
    required this.pushActive,
    this.onUpdates,
    this.interval = const Duration(seconds: 30),
  });

  final ApiClient api;
  final LocalNotifier notifier;

  /// Whether this phone receives Firebase push (it has a registered token).
  final bool Function() pushActive;
  final void Function(List<InboxUpdate> updates)? onUpdates;
  final Duration interval;

  Timer? _timer;
  Set<String>? _seen;
  bool _foreground = true;

  /// The newest check so far, and when it started while it is still running.
  int _runs = 0;
  DateTime? _busySince;

  /// A check still running after this long is treated as lost.
  static const _lost = Duration(seconds: 45);

  bool get running => _timer != null;

  void start() {
    if (_timer != null) return;
    WidgetsBinding.instance.addObserver(this);
    final state = WidgetsBinding.instance.lifecycleState;
    _foreground = state == null || state == AppLifecycleState.resumed || state == AppLifecycleState.inactive;
    _timer = Timer.periodic(interval, (_) {
      if (_foreground) unawaited(check());
    });
    unawaited(check());
  }

  void stop() {
    _timer?.cancel();
    _timer = null;
    _seen = null;
    _busySince = null;
    WidgetsBinding.instance.removeObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    switch (state) {
      case AppLifecycleState.resumed:
        _foreground = true;
        // Don't wait for a check that started in the background: it may
        // never finish.
        unawaited(check(force: true));
      case AppLifecycleState.paused:
      case AppLifecycleState.hidden:
      case AppLifecycleState.detached:
        _foreground = false;
      case AppLifecycleState.inactive:
        // Still on screen (e.g. the notification shade is open).
        break;
    }
  }

  /// Looks for new messages. Skipped while another check is running, unless
  /// [force] is set or that check has been running too long.
  Future<void> check({bool force = false}) async {
    final since = _busySince;
    if (!force && since != null && DateTime.now().difference(since) < _lost) return;
    final run = ++_runs;
    _busySince = DateTime.now();
    try {
      final inbox = await api.get(
        '/me/inbox',
        query: {'limit': 30},
        decode: (raw) => raw is Map ? raw : const <String, Object?>{},
      );
      final items = (inbox['items'] as List? ?? const []).whereType<Map<String, Object?>>().toList();
      final serverPushes = inbox['push_enabled'] == true;
      final seen = _seen;
      final fresh = <InboxUpdate>[];
      for (final m in items) {
        final id = '${m['id']}';
        if (seen == null || seen.contains(id)) continue;
        final data = <String, String>{
          for (final e in ((m['data'] as Map<String, Object?>?) ?? const <String, Object?>{}).entries) e.key: '${e.value}',
          'message_id': id,
        };
        fresh.add(
          InboxUpdate(
            id: id,
            title: '${m['title'] ?? 'QXL'}',
            body: '${m['body'] ?? ''}',
            data: data,
            read: m['read'] == true,
          ),
        );
      }
      _seen = {...?seen, for (final m in items) '${m['id']}'};
      if (fresh.isEmpty) return;
      onUpdates?.call(fresh);
      if (serverPushes && pushActive()) return;
      // Oldest first, so the newest ends up on top.
      for (final u in fresh.reversed) {
        if (u.read) continue;
        await notifier.show(title: u.title, body: u.body, data: u.data);
      }
    } catch (_) {
      // Offline or signed out: try again next time.
    } finally {
      if (run == _runs) _busySince = null;
    }
  }
}
