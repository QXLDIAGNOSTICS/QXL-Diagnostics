import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';
import 'package:qxl_mobile/routing/router.dart';

import '../support/app_harness.dart';
import '../support/fake_api.dart';

Map<String, dynamic> _lab({bool active = true}) => {
  'id': 'lab-1',
  'name': 'Sunrise Diagnostics',
  'locality': 'Vijayanagar',
  'city': 'Bengaluru',
  'address': '12, 3rd Cross, Vijayanagar, Bengaluru, 560040',
  'discount_percent': 15,
  'is_active': active,
};

Map<String, dynamic> _connected() => {'connected': true, 'connected_at': '2026-12-16T10:00:00Z', 'lab': _lab()};

// Matches the backend: an open drop-off reports 'awaiting_dropoff'.
Map<String, dynamic> _order({String mode = 'dropoff', String? stage}) => {
  'id': 'v-9',
  'reference': 'HV-9001',
  'status': 'confirmed',
  'stage': stage ?? (mode == 'dropoff' ? 'awaiting_dropoff' : 'awaiting_assignment'),
  'payment_mode': 'lab_billed',
  'payment_status': 'lab_billed',
  'total_paise': 42500,
  'collection_fee_paise': 0,
  'patient': {'name': 'Priya Sharma', 'phone': '9845011223', 'date_of_birth': null, 'gender': 'female'},
  'address': {'line': '12, 3rd Cross, Vijayanagar', 'pincode': '560040'},
  'slot_date': '2026-12-17',
  'slot_label': 'Lab drop-off',
  'can_cancel': true,
  'tests': [
    {'booking_id': 'b-1', 'name': 'Lipid Profile', 'lab_status': 'not_received', 'payment_status': 'lab_billed'},
  ],
  'specimens': <Object>[],
  'reports': <Object>[],
  'timeline': <Object>[],
  'referral': {'lab_name': 'Sunrise Diagnostics', 'mode': mode, 'lab_patient_ref': 'SR-77'},
};

Future<SessionStore> _signedIn() async {
  final session = SessionStore(MemorySecureStore());
  await session.save('valid');
  return session;
}

void main() {
  late FakeApi api;

  setUp(() {
    api = FakeApi()
      ..on('GET /auth/me', (_) => FakeResponse.json(userJson()))
      ..on('GET /tests', (_) => FakeResponse.json([testJson()]));
  });

  group('Add Referral Lab', () {
    testWidgets('search by name, enter the code, and connect', (tester) async {
      var connected = false;
      api
        ..on('GET /referral/me', (_) => FakeResponse.json(connected ? _connected() : {'connected': false}))
        ..on(
          'GET /referral/labs/search',
          (req) => FakeResponse.json([
            if ('${req.query['q']}'.toLowerCase().startsWith('sun'))
              {'id': 'lab-1', 'name': 'Sunrise Diagnostics', 'locality': 'Vijayanagar', 'city': 'Bengaluru'},
          ]),
        )
        ..on('POST /referral/connect', (req) {
          connected = true;
          return FakeResponse.json(_connected());
        })
        ..on('GET /referral/orders', (_) => FakeResponse.json({'count': 0, 'items': <Object>[]}))
        ..on('GET /referral/reports', (_) => FakeResponse.json(<Object>[]));
      final container = await pumpApp(tester, api, session: await _signedIn());
      routerOf(container).go(Routes.account);
      await settle(tester);

      await tester.scrollUntilVisible(find.text('Add Referral Lab'), 200, scrollable: find.byType(Scrollable).first);
      await tester.tap(find.text('Add Referral Lab'));
      await settle(tester);

      // One letter is not enough to search.
      await tester.enterText(find.byType(TextField).first, 'S');
      await settle(tester, frames: 5);
      expect(api.count('GET /referral/labs/search'), 0);

      // Results refresh as the name is typed (debounced).
      await tester.enterText(find.byType(TextField).first, 'Sun');
      await settle(tester, frames: 6);
      expect(api.count('GET /referral/labs/search'), 1);
      expect(find.text('Vijayanagar, Bengaluru'), findsOneWidget);

      await tester.tap(find.text('Vijayanagar, Bengaluru'));
      await settle(tester);
      expect(find.text('Change'), findsOneWidget);

      await tester.enterText(find.widgetWithText(TextField, 'RL-XXXXXX'), 'rl-4wylqh');
      await tester.tap(find.text('Connect lab'));
      await settle(tester);

      final request = api.requests.lastWhere((r) => r.path == '/referral/connect');
      expect(request.body, {'lab_id': 'lab-1', 'code': 'RL-4WYLQH'});
      // The confirmation stays until the user moves on.
      expect(find.text('Connected to Partner Lab'), findsOneWidget);
      expect(find.text('Refer a patient'), findsOneWidget);
      await tester.tap(find.text('Open partner lab'));
      await settle(tester);
      expect(find.text('Your rate: 15% off QXL prices, billed monthly'), findsOneWidget);
    });

    testWidgets('a wrong code shows the server message and does not connect', (tester) async {
      api
        ..on('GET /referral/me', (_) => FakeResponse.json({'connected': false}))
        ..on(
          'GET /referral/labs/search',
          (_) => FakeResponse.json([
            {'id': 'lab-1', 'name': 'Sunrise Diagnostics', 'locality': null, 'city': 'Bengaluru'},
          ]),
        )
        ..on(
          'POST /referral/connect',
          (_) => FakeResponse.error(400, 'validation_error', 'That code doesn’t match this lab.'),
        );
      final container = await pumpApp(tester, api, session: await _signedIn());
      unawaited(routerOf(container).push(Routes.partnerLab));
      await settle(tester);

      await tester.enterText(find.byType(TextField).first, 'Sunrise');
      await settle(tester, frames: 6);
      await tester.tap(find.text('Bengaluru'));
      await settle(tester);
      await tester.enterText(find.widgetWithText(TextField, 'RL-XXXXXX'), 'RL-WRONG1');
      await tester.tap(find.text('Connect lab'));
      await settle(tester);

      expect(find.text('That code doesn’t match this lab.'), findsOneWidget);
      expect(find.text('Connected to Partner Lab'), findsNothing);
    });
  });

  group('Partner lab', () {
    testWidgets('lists referrals and the lab’s rate', (tester) async {
      api
        ..on('GET /referral/me', (_) => FakeResponse.json(_connected()))
        ..on(
          'GET /referral/orders',
          (_) => FakeResponse.json({
            'count': 1,
            'items': [
              {
                'id': 'v-9',
                'reference': 'HV-9001',
                'status': 'confirmed',
                'stage': 'awaiting_dropoff',
                'mode': 'dropoff',
                'patient_name': 'Priya Sharma',
                'lab_patient_ref': 'SR-77',
                'slot_date': '2026-12-17',
                'slot_label': 'Lab drop-off',
                'tests': ['Lipid Profile'],
                'billed_paise': 42500,
                'reports': 0,
              },
            ],
          }),
        )
        ..on('GET /referral/reports', (_) => FakeResponse.json(<Object>[]));
      final container = await pumpApp(tester, api, session: await _signedIn());
      unawaited(routerOf(container).push(Routes.partnerLab));
      await settle(tester);

      expect(find.text('Sunrise Diagnostics'), findsOneWidget);
      expect(find.text('Your rate: 15% off QXL prices, billed monthly'), findsOneWidget);
      expect(find.text('Priya Sharma'), findsOneWidget);
      expect(find.text('Waiting for your samples'), findsOneWidget);
      expect(find.text('Lab drop-off'), findsOneWidget);
    });

    testWidgets('a referral checks the form, then sends once with an idempotency key', (tester) async {
      tester.view.physicalSize = const Size(1080, 4800);
      tester.view.devicePixelRatio = 2.5;
      addTearDown(tester.view.reset);

      api
        ..on('GET /referral/me', (_) => FakeResponse.json(_connected()))
        ..on('GET /referral/slots', (_) => FakeResponse.json({'slots': <Object>[]}))
        ..on(
          'POST /referral/quote',
          (_) => FakeResponse.json({
            'items': [
              {'kind': 'test', 'id': 't-1', 'name': 'Lipid Profile', 'catalogue_paise': 50000, 'lab_paise': 42500},
            ],
            'discount_percent': 15,
            'catalogue_paise': 50000,
            'total_paise': 42500,
          }),
        )
        ..on('POST /referral/orders', (_) => FakeResponse.json(_order(), status: 201))
        ..on('GET /referral/orders/v-9', (_) => FakeResponse.json(_order()));
      final container = await pumpApp(tester, api, session: await _signedIn());
      unawaited(routerOf(container).push(Routes.referralNew));
      await settle(tester);

      await tester.tap(find.text('Send referral'));
      await settle(tester);
      expect(find.text('Enter the patient’s full name.'), findsOneWidget);
      expect(api.count('POST /referral/orders'), 0);

      await tester.enterText(find.widgetWithText(TextField, 'Full name'), 'Priya Sharma');
      await tester.enterText(find.widgetWithText(TextField, 'Mobile number'), '9845011223');
      await tester.enterText(find.widgetWithText(TextField, 'Your lab’s patient ID (optional)'), 'SR-77');

      await tester.tap(find.text('Add tests or packages'));
      await settle(tester);
      await tester.tap(find.text('Lipid Profile'));
      await tester.pump();
      await tester.tap(find.text('Add 1 item'));
      await settle(tester);
      expect(find.text('₹425'), findsWidgets);

      await tester.tap(find.text('We’ll send them'));
      await settle(tester);
      await tester.tap(find.byType(CheckboxListTile).last);
      await tester.pump();
      await tester.tap(find.text('Send referral'));
      await settle(tester);

      expect(api.count('POST /referral/orders'), 1);
      final request = api.requests.lastWhere((r) => r.path == '/referral/orders' && r.method == 'POST');
      expect(request.headers['Idempotency-Key'], isNotEmpty);
      final body = request.body! as Map;
      expect(body['mode'], 'dropoff');
      expect(body['slot_label'], isNull);
      expect(body['consent_accepted'], isTrue);
      expect(body['items'], [
        {'kind': 'test', 'id': 't-1'},
      ]);
      expect((body['patient'] as Map)['lab_patient_ref'], 'SR-77');

      // Lands on the referral with drop-off instructions.
      expect(find.textContaining('Label each tube with a QXL barcode'), findsOneWidget);
      expect(find.text('Cancel referral'), findsOneWidget);
    });
  });
}
