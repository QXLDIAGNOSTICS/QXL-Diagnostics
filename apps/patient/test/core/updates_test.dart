import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../support/fake_api.dart';

/// Records what would have been shown on the phone.
class _FakeNotifier extends LocalNotifier {
  final shown = <String>[];

  @override
  Future<void> show({required String title, required String body, Map<String, String> data = const {}}) async {
    shown.add(title);
  }
}

/// Fails every request the way a phone without signal does, until [online].
class _FlakyAdapter implements HttpClientAdapter {
  _FlakyAdapter(this.inner);

  final HttpClientAdapter inner;
  bool online = false;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? body, Future<void>? cancel) {
    if (!online) {
      throw DioException.connectionError(requestOptions: options, reason: 'Network is unreachable');
    }
    return inner.fetch(options, body, cancel);
  }

  @override
  void close({bool force = false}) {}
}

/// Never answers while [hang] is set, like a request Android cut off when
/// the app went to the background.
class _HangingAdapter implements HttpClientAdapter {
  _HangingAdapter(this.inner);

  final HttpClientAdapter inner;
  bool hang = false;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? body, Future<void>? cancel) {
    if (hang) return Completer<ResponseBody>().future;
    return inner.fetch(options, body, cancel);
  }

  @override
  void close({bool force = false}) {}
}

Map<String, Object?> _message(String id, String title, {bool read = false}) => {
  'id': id,
  'kind': 'collector_assigned',
  'title': title,
  'body': 'Body of $title',
  'data': {'visit_id': 'v-1', 'kind': 'collector_assigned'},
  'read': read,
  'created_at': '2026-12-22T10:00:00Z',
};

void main() {
  group('Connection status', () {
    test('goes offline when the server is unreachable and back on the next answer', () async {
      final fake = FakeApi()..on('GET /health', (_) => FakeResponse.json({'status': 'ok'}));
      final adapter = _FlakyAdapter(fake);
      final api = ApiClient(baseUrl: testConfig.apiBaseUrl, session: SessionStore(MemorySecureStore()), adapter: adapter);
      expect(api.connection.online, isTrue);

      await expectLater(
        api.get('/health', decode: (j) => j),
        throwsA(isA<ApiException>().having((e) => e.kind, 'kind', ApiErrorKind.offline)),
      );
      expect(api.connection.online, isFalse);

      adapter.online = true;
      await api.get('/health', decode: (j) => j);
      expect(api.connection.online, isTrue);
    });

    test('a server error still counts as online', () async {
      final fake = FakeApi()..on('GET /me/inbox', (_) => FakeResponse.error(503, 'down', 'Maintenance'));
      final api = ApiClient(baseUrl: testConfig.apiBaseUrl, session: SessionStore(MemorySecureStore()), adapter: fake);
      await expectLater(api.get('/me/inbox', decode: (j) => j), throwsA(isA<ApiException>()));
      expect(api.connection.online, isTrue);
    });

    testWidgets('the notice says offline, then back online, and refreshes', (tester) async {
      final status = ConnectionStatus(probe: () async => false);
      var refreshed = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: ConnectionBanner(
            status: status,
            onReconnect: () => refreshed++,
            child: const Scaffold(body: Text('Screen')),
          ),
        ),
      );
      expect(find.textContaining("You're offline"), findsNothing);

      status.lost();
      await tester.pumpAndSettle();
      expect(find.textContaining("You're offline"), findsOneWidget);
      expect(find.text('Screen'), findsOneWidget);

      status.reached();
      await tester.pumpAndSettle();
      expect(find.text('Back online'), findsOneWidget);
      expect(refreshed, 1);

      await tester.pump(const Duration(seconds: 4));
      await tester.pumpAndSettle();
      status.dispose();
    });
  });

  group('Updates watcher', () {
    late FakeApi fake;
    late List<Map<String, Object?>> items;
    late bool serverPushes;

    ApiClient client() {
      fake = FakeApi()
        ..on(
          'GET /me/inbox',
          (_) => FakeResponse.json({'unread': items.length, 'push_enabled': serverPushes, 'items': items}),
        );
      return ApiClient(baseUrl: testConfig.apiBaseUrl, session: SessionStore(MemorySecureStore()), adapter: fake);
    }

    setUp(() {
      items = [_message('m1', 'Home collection booked')];
      serverPushes = false;
    });

    test('shows only messages that arrive after it starts, and refreshes for them', () async {
      final notifier = _FakeNotifier();
      final updates = <String>[];
      final watcher = UpdatesWatcher(
        api: client(),
        notifier: notifier,
        pushActive: () => false,
        onUpdates: (u) => updates.addAll(u.map((x) => x.title)),
      );

      await watcher.check();
      expect(notifier.shown, isEmpty, reason: 'messages already there are not announced');

      items = [_message('m2', 'Collector assigned'), ...items];
      await watcher.check();
      expect(updates, ['Collector assigned']);
      expect(notifier.shown, ['Collector assigned']);

      await watcher.check();
      expect(notifier.shown, ['Collector assigned'], reason: 'never shown twice');
    });

    test('leaves notifications to Firebase when the server pushes to this phone', () async {
      serverPushes = true;
      final notifier = _FakeNotifier();
      final updates = <String>[];
      final watcher = UpdatesWatcher(
        api: client(),
        notifier: notifier,
        pushActive: () => true,
        onUpdates: (u) => updates.addAll(u.map((x) => x.title)),
      );
      await watcher.check();
      items = [_message('m2', 'Collector on the way'), ...items];
      await watcher.check();
      expect(updates, ['Collector on the way'], reason: 'screens still refresh');
      expect(notifier.shown, isEmpty);
    });

    test('shows them itself when this phone has no push token', () async {
      serverPushes = true;
      final notifier = _FakeNotifier();
      final watcher = UpdatesWatcher(api: client(), notifier: notifier, pushActive: () => false);
      await watcher.check();
      items = [_message('m2', 'Report ready'), _message('m3', 'Seen elsewhere', read: true), ...items];
      await watcher.check();
      expect(notifier.shown, ['Report ready']);
    });

    test('a check hanging from the background does not hold up the one on resume', () async {
      final notifier = _FakeNotifier();
      client();
      final adapter = _HangingAdapter(fake);
      final api = ApiClient(baseUrl: testConfig.apiBaseUrl, session: SessionStore(MemorySecureStore()), adapter: adapter);
      final watcher = UpdatesWatcher(api: api, notifier: notifier, pushActive: () => false);
      await watcher.check();

      adapter.hang = true;
      unawaited(watcher.check());
      adapter.hang = false;
      items = [_message('m2', 'Collector assigned'), ...items];
      await watcher.check();
      expect(notifier.shown, isEmpty, reason: 'a routine check waits for the one running');

      watcher.didChangeAppLifecycleState(AppLifecycleState.resumed);
      await Future<void>.delayed(const Duration(milliseconds: 50));
      expect(notifier.shown, ['Collector assigned']);
    });

    test('does not poll in the background and checks again on resume', () async {
      final binding = TestWidgetsFlutterBinding.ensureInitialized();
      Future<void> wait(int ms) => Future<void>.delayed(Duration(milliseconds: ms));
      final watcher = UpdatesWatcher(
        api: client(),
        notifier: _FakeNotifier(),
        pushActive: () => false,
        interval: const Duration(milliseconds: 300),
      );
      watcher.start();
      await wait(50);
      expect(fake.count('GET /me/inbox'), 1);

      binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      await wait(700);
      expect(fake.count('GET /me/inbox'), 1, reason: 'Android blocks the network there anyway');

      binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await wait(50);
      expect(fake.count('GET /me/inbox'), 2, reason: 'checks as soon as it is back');
      await wait(200);
      expect(fake.count('GET /me/inbox'), 3, reason: 'and keeps polling');
      watcher.stop();
    });

    test('a failed check changes nothing', () async {
      final notifier = _FakeNotifier();
      final watcher = UpdatesWatcher(api: client(), notifier: notifier, pushActive: () => false);
      await watcher.check();
      fake.on('GET /me/inbox', (_) => FakeResponse.error(503, 'down', 'Maintenance'));
      await watcher.check();
      expect(notifier.shown, isEmpty);
    });
  });
}
