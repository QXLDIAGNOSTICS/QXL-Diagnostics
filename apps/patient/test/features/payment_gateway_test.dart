import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:qxl_mobile/data/models/booking.dart';
import 'package:qxl_mobile/features/payment/payment_gateway.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';

/// What the app hands the native Razorpay SDK, captured at the plugin's
/// platform channel.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const channel = MethodChannel('razorpay_flutter');
  const order = PaymentOrder(
    keyId: 'rzp_test_public',
    orderId: 'order_server_1',
    amountPaise: 80000,
    currency: 'INR',
    bookingIds: ['b-1'],
  );
  late Map<Object?, Object?> sent;
  late Map<String, Object?> result;

  setUp(() {
    result = {
      'type': 1,
      'data': {'code': Razorpay.PAYMENT_CANCELLED, 'message': 'cancelled'},
    };
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(channel, (call) async {
      if (call.method == 'open') sent = call.arguments as Map<Object?, Object?>;
      return result;
    });
  });

  tearDown(
    () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(channel, null),
  );

  test('checkout gets only the server order and public key, plus safe options', () async {
    final outcome = await RazorpayGateway().checkout(
      order,
      prefill: const PaymentPrefill(name: 'Asha Rao', phone: '+919876543210', email: 'asha@example.com'),
    );
    expect(outcome, isA<GatewayFailed>().having((f) => f.cancelled, 'cancelled', isTrue));
    expect(sent['key'], 'rzp_test_public');
    expect(sent['order_id'], 'order_server_1');
    expect(sent['amount'], 80000);
    expect(sent['prefill'], {'name': 'Asha Rao', 'contact': '+919876543210', 'email': 'asha@example.com'});
    expect(sent['retry'], {'enabled': true, 'max_count': 4});
    expect(sent['timeout'], 900);
    expect(sent.keys.where((k) => '$k'.contains('secret')), isEmpty);
  });

  test('a bare 10-digit number is sent as +91, an unusable one is left out', () async {
    await RazorpayGateway().checkout(order, prefill: const PaymentPrefill(phone: '98765 43210'));
    expect((sent['prefill']! as Map)['contact'], '+919876543210');
    await RazorpayGateway().checkout(order, prefill: const PaymentPrefill(phone: '12345'));
    expect((sent['prefill']! as Map).containsKey('contact'), isFalse);
  });

  test('a success for a different order is not accepted', () async {
    result = {
      'type': 0,
      'data': {'razorpay_payment_id': 'pay_1', 'razorpay_order_id': 'order_other', 'razorpay_signature': 'sig'},
    };
    final outcome = await RazorpayGateway().checkout(order);
    expect(outcome, isA<GatewayFailed>());

    result = {
      'type': 0,
      'data': {'razorpay_payment_id': 'pay_1', 'razorpay_order_id': 'order_server_1', 'razorpay_signature': 'sig'},
    };
    final ok = await RazorpayGateway().checkout(order);
    expect(ok, isA<GatewaySucceeded>().having((s) => s.orderId, 'orderId', 'order_server_1'));
  });
}
