import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// Shows notifications on the phone itself: FCM messages that arrive while
/// the app is open (Android doesn't show those by itself), and updates the
/// app picks up by polling when the server can't push.
///
/// Every notification carries its data payload; [taps] emits it when the
/// user opens one, so the app can go to the visit or job it is about.
class LocalNotifier {
  LocalNotifier();

  static const channelId = 'qxl_updates';
  static const _channelName = 'Updates';
  static const _channelDescription = 'Home collection, job and report updates';
  static const _icon = '@drawable/ic_stat_qxl';

  final _plugin = FlutterLocalNotificationsPlugin();
  final _taps = StreamController<Map<String, String>>.broadcast();
  bool _ready = false;
  Map<String, String>? _launch;

  /// Data of notifications the user tapped.
  Stream<Map<String, String>> get taps => _taps.stream;

  bool get ready => _ready;

  Future<void> init() async {
    if (_ready || kIsWeb) return;
    try {
      await _plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings(_icon),
          iOS: DarwinInitializationSettings(
            requestAlertPermission: false,
            requestBadgePermission: false,
            requestSoundPermission: false,
          ),
        ),
        onDidReceiveNotificationResponse: (r) => _taps.add(decode(r.payload)),
      );
      await _plugin
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(
            const AndroidNotificationChannel(
              channelId,
              _channelName,
              description: _channelDescription,
              importance: Importance.high,
            ),
          );
      final launch = await _plugin.getNotificationAppLaunchDetails();
      if (launch?.didNotificationLaunchApp ?? false) {
        _launch = decode(launch!.notificationResponse?.payload);
      }
      _ready = true;
    } catch (e) {
      debugPrint('Local notifications unavailable: $e');
    }
  }

  /// The notification that opened the app from closed, once.
  Map<String, String>? takeLaunchData() {
    final data = _launch;
    _launch = null;
    return data;
  }

  /// Asks for permission to show notifications (Android 13+, iOS).
  Future<bool> requestPermission() async {
    if (!_ready) return false;
    try {
      final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
      if (android != null) return await android.requestNotificationsPermission() ?? false;
      final ios = _plugin.resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>();
      return await ios?.requestPermissions(alert: true, badge: true, sound: true) ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<void> show({required String title, required String body, Map<String, String> data = const {}}) async {
    if (!_ready) return;
    try {
      await _plugin.show(
        // One notification per message; the same message never shows twice.
        id: (data['message_id'] ?? '$title|$body').hashCode & 0x7fffffff,
        title: title,
        body: body,
        payload: jsonEncode(data),
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            channelId,
            _channelName,
            channelDescription: _channelDescription,
            icon: _icon,
            importance: Importance.high,
            priority: Priority.high,
            styleInformation: BigTextStyleInformation(body),
          ),
          iOS: const DarwinNotificationDetails(),
        ),
      );
    } catch (e) {
      debugPrint('Could not show notification: $e');
    }
  }

  @visibleForTesting
  static Map<String, String> decode(String? payload) {
    if (payload == null || payload.isEmpty) return const {};
    try {
      final raw = jsonDecode(payload);
      if (raw is Map) return {for (final e in raw.entries) '${e.key}': '${e.value}'};
    } catch (_) {}
    return const {};
  }
}
