import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'package:qxl_core/qxl_core.dart';

import '../../data/models/booking.dart';
import '../../data/providers.dart';
import '../../routing/router.dart';
import '../bookings/bookings_screen.dart';
import '../checkout/booking_result_screen.dart';
import '../visits/collect_providers.dart';
import 'payment_gateway.dart';

/// What to pay for. Either fresh bookings from checkout/booking detail
/// (a server order is created here) or an order the assistant already made.
class PayRequest {
  const PayRequest({
    this.bookings = const [],
    this.existingOrder,
    this.applyHomeCollectionFee = true,
    this.isGuest = false,
    this.prefill = const PaymentPrefill(),
    this.afterCheckout = false,
    this.visitId,
  });

  /// Paying for a QXL Collect home visit: the order comes from
  /// `POST /home-visits/{id}/pay` and success returns to the visit screen.
  final String? visitId;

  final List<Booking> bookings;
  final PaymentOrder? existingOrder;

  /// The server applies its fee rule only to home collections under its
  /// threshold; the resulting fee is shown before paying.
  final bool applyHomeCollectionFee;
  final bool isGuest;
  final PaymentPrefill prefill;

  /// Opened straight after booking: leaving should land on the
  /// "booking saved, payment due" result, not an empty cart.
  final bool afterCheckout;

  List<String> get bookingIds => existingOrder?.bookingIds ?? bookings.map((b) => b.id).toList();
}

enum _Phase { creatingOrder, orderFailed, ready, inCheckout, verifying, failed, pendingConfirmation }

class PaymentScreen extends ConsumerStatefulWidget {
  const PaymentScreen({super.key, required this.request});

  final PayRequest? request;

  @override
  ConsumerState<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends ConsumerState<PaymentScreen> {
  _Phase _phase = _Phase.creatingOrder;
  PaymentOrder? _order;
  DateTime? _orderAt;
  Object? _error;
  String? _failureMessage;

  PayRequest get _request => widget.request!;

  @override
  void initState() {
    super.initState();
    if (widget.request == null) return;
    final existing = _request.existingOrder;
    if (existing != null && existing.isUsable) {
      _order = existing;
      _orderAt = DateTime.now();
      _phase = _Phase.ready;
    } else {
      _createOrder();
    }
  }

  Future<void> _createOrder() async {
    setState(() {
      _phase = _Phase.creatingOrder;
      _error = null;
    });
    try {
      final order = _request.visitId != null
          ? await ref.read(collectRepositoryProvider).payVisit(_request.visitId!)
          : await ref
                .read(paymentRepositoryProvider)
                .createOrder(_request.bookingIds, applyHomeCollectionFee: _request.applyHomeCollectionFee);
      if (!mounted) return;
      if (!order.isUsable) {
        throw const ApiException(kind: ApiErrorKind.server, message: 'Online payment is not available right now.');
      }
      setState(() {
        _order = order;
        _orderAt = DateTime.now();
        _phase = _Phase.ready;
      });
    } catch (e) {
      if (!mounted) return;
      // An earlier checkout for this booking was paid after all (the app was
      // closed before it heard back). The server refuses to charge again.
      if (e is ApiException && e.code == 'already_paid') {
        _invalidateBookings();
        _goToResult(paid: true);
        return;
      }
      setState(() {
        _error = e;
        _phase = _Phase.orderFailed;
      });
    }
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  /// Asks the server to check Razorpay for this order. Null when it can't.
  Future<PaymentRecord?> _checkStatus() async {
    final order = _order;
    if (order == null) return null;
    try {
      return await ref.read(paymentRepositoryProvider).orderStatus(order.orderId);
    } catch (_) {
      return null;
    }
  }

  Timer? _poll;
  int _polls = 0;
  bool _checking = false;

  /// While "being confirmed": ask every few seconds for about a minute; the
  /// webhook usually lands within seconds of a UPI/wallet payment.
  void _startPolling() {
    _poll?.cancel();
    _polls = 0;
    _poll = Timer.periodic(const Duration(seconds: 4), (t) async {
      if (++_polls > 15 || !mounted) {
        t.cancel();
        return;
      }
      await _checkNow(quiet: true);
    });
  }

  Future<void> _checkNow({bool quiet = false}) async {
    if (_checking) return;
    _checking = true;
    final record = await _checkStatus();
    _checking = false;
    if (!mounted) return;
    if (record?.isPaid ?? false) {
      _poll?.cancel();
      _invalidateBookings();
      _goToResult(paid: true);
    } else if (!quiet) {
      showSnack(context, 'Not confirmed yet. It can take a couple of minutes.');
    }
  }

  /// A retry long after the order was made gets a fresh order, so the server
  /// re-checks that the slot is still held (holds last 30 minutes) and that
  /// nothing was paid on the old one meanwhile.
  static const _orderMaxAge = Duration(minutes: 10);

  Future<void> _pay() async {
    if (_order != null && _orderAt != null && DateTime.now().difference(_orderAt!) > _orderMaxAge) {
      await _createOrder();
      if (!mounted || _phase != _Phase.ready) return;
    }
    final order = _order;
    if (order == null || _phase == _Phase.inCheckout || _phase == _Phase.verifying) return;
    setState(() {
      _phase = _Phase.inCheckout;
      _failureMessage = null;
    });
    final outcome = await ref.read(paymentGatewayProvider).checkout(order, prefill: _request.prefill);
    if (!mounted) return;
    switch (outcome) {
      case GatewaySucceeded():
        await _verify(outcome);
      case GatewayFailed(:final cancelled, :final message):
        // A closed sheet or network error doesn't prove nothing was paid
        // (UPI apps can finish after the sheet closes): ask Razorpay first.
        setState(() => _phase = _Phase.verifying);
        final record = await _checkStatus();
        if (!mounted) return;
        if (record?.isPaid ?? false) {
          _invalidateBookings();
          _goToResult(paid: true);
          return;
        }
        setState(() {
          _phase = _Phase.failed;
          _failureMessage = cancelled ? 'Payment was cancelled. Nothing was charged for this order.' : message;
        });
      case GatewayExternalWallet():
        _invalidateBookings();
        setState(() => _phase = _Phase.pendingConfirmation);
        _startPolling();
    }
  }

  Future<void> _verify(GatewaySucceeded result) async {
    setState(() => _phase = _Phase.verifying);
    try {
      final record = await ref
          .read(paymentRepositoryProvider)
          .verify(orderId: result.orderId, paymentId: result.paymentId, signature: result.signature);
      if (!mounted) return;
      _invalidateBookings();
      if (record.isPaid) {
        _goToResult(paid: true);
      } else {
        setState(() => _phase = _Phase.pendingConfirmation);
        _startPolling();
      }
    } catch (e) {
      if (!mounted) return;
      _invalidateBookings();
      // The gateway took the payment but our server couldn't confirm it yet.
      // Never claim success; the webhook will settle the final state.
      if (e is ApiException &&
          e.code != 'payment_pending' &&
          const {ApiErrorKind.unauthorized, ApiErrorKind.validation, ApiErrorKind.notFound}.contains(e.kind)) {
        setState(() {
          _phase = _Phase.failed;
          _failureMessage =
              'QXL could not verify this payment. If money was deducted, it will be refunded '
              'or reflected on your booking. Please contact support with your booking reference.';
        });
      } else {
        setState(() => _phase = _Phase.pendingConfirmation);
        _startPolling();
      }
    }
  }

  void _invalidateBookings() => ref.invalidate(myBookingsProvider);

  void _goToResult({required bool paid}) {
    if (_request.visitId != null) {
      refreshVisitData(ref, _request.visitId);
      context.pushReplacement('/visits/${_request.visitId}');
      return;
    }
    context.pushReplacement(
      Routes.bookingResult,
      extra: BookingResult(
        bookings: _request.bookings,
        bookingIds: _request.bookingIds,
        paid: paid,
        paymentPending: !paid && _phase == _Phase.pendingConfirmation,
        isGuest: _request.isGuest,
        amountPaise: _order?.amountPaise,
      ),
    );
  }

  bool get _busy => _phase == _Phase.inCheckout || _phase == _Phase.verifying;

  @override
  Widget build(BuildContext context) {
    if (widget.request == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const EmptyState(icon: LucideIcons.wallet, title: 'Nothing to pay for'),
      );
    }
    final leaveToResult =
        _request.afterCheckout && const {_Phase.ready, _Phase.failed, _Phase.orderFailed}.contains(_phase);
    return PopScope(
      canPop: !_busy && !leaveToResult,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && leaveToResult) _goToResult(paid: false);
      },
      child: Scaffold(
        appBar: AppBar(title: const Text('Payment'), automaticallyImplyLeading: !_busy),
        body: switch (_phase) {
          _Phase.creatingOrder => const LoadingState(label: 'Preparing your payment'),
          _Phase.orderFailed => _OrderFailed(
            error: _error!,
            onRetry: _createOrder,
            onLater: () => _goToResult(paid: false),
          ),
          _Phase.verifying => const _Verifying(),
          _Phase.pendingConfirmation => _PendingConfirmation(
            onCheck: () => _checkNow(),
            onDone: () => _goToResult(paid: false),
          ),
          _ => _Summary(
            request: _request,
            order: _order!,
            failureMessage: _phase == _Phase.failed ? _failureMessage : null,
          ),
        },
        bottomNavigationBar: switch (_phase) {
          _Phase.ready || _Phase.failed || _Phase.inCheckout => BottomActionBar(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                GradientButton(
                  busy: _busy,
                  icon: LucideIcons.lockKeyhole,
                  onPressed: _pay,
                  label: _phase == _Phase.failed
                      ? 'Try again · ${formatPaise(_order!.amountPaise)}'
                      : 'Pay ${formatPaise(_order!.amountPaise)}',
                ),
                const SizedBox(height: 4),
                TextButton(onPressed: _busy ? null : () => _goToResult(paid: false), child: const Text('Pay later')),
              ],
            ),
          ),
          _ => null,
        },
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.request, required this.order, this.failureMessage});

  final PayRequest request;
  final PaymentOrder order;
  final String? failureMessage;

  @override
  Widget build(BuildContext context) {
    final itemsPaise = order.amountPaise - order.collectionFeePaise;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (failureMessage != null) ...[FormErrorText(failureMessage), const SizedBox(height: 4)],
        Text('Booking request received', style: context.text.titleLarge),
        const SizedBox(height: 4),
        Text(
          'Pay now to secure your slot. The amounts below are confirmed by QXL.',
          style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                Row(
                  children: [
                    const IconTile(icon: LucideIcons.receiptText, size: 40),
                    const SizedBox(width: 12),
                    Text('Order summary', style: context.text.titleMedium),
                  ],
                ),
                const SizedBox(height: 10),
                for (final b in request.bookings)
                  _Line(
                    label: b.testName ?? 'Booking',
                    value: b.amountPaise == null ? '—' : formatPaise(b.amountPaise!),
                  ),
                if (request.bookings.isEmpty) _Line(label: 'Tests and packages', value: formatPaise(itemsPaise)),
                if (order.collectionFeePaise > 0)
                  _Line(label: 'Home collection fee', value: formatPaise(order.collectionFeePaise)),
                const Divider(height: 24),
                _Line(label: 'Total payable', value: formatPaise(order.amountPaise), bold: true),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Icon(LucideIcons.shieldCheck, size: 18, color: context.colors.onSurfaceVariant),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'Payments are processed securely by Razorpay. QXL never sees your card or UPI details.',
                style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({required this.label, required this.value, this.bold = false});

  final String label;
  final String value;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    final style = bold ? context.text.titleMedium : context.text.bodyLarge;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: Text(label, style: style)),
          const SizedBox(width: 16),
          Text(value, style: style),
        ],
      ),
    );
  }
}

class _OrderFailed extends StatelessWidget {
  const _OrderFailed({required this.error, required this.onRetry, required this.onLater});

  final Object error;
  final VoidCallback onRetry;
  final VoidCallback onLater;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            OutcomeBadge(icon: LucideIcons.wallet, color: context.status.warning),
            const SizedBox(height: 12),
            Text(
              "Your booking is saved, but payment couldn't start",
              style: context.text.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              describeError(error),
              textAlign: TextAlign.center,
              style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
            ),
            const SizedBox(height: 20),
            GradientButton(label: 'Try again', icon: LucideIcons.refreshCw, onPressed: onRetry),
            TextButton(onPressed: onLater, child: const Text('Pay later')),
          ],
        ),
      ),
    );
  }
}

class _Verifying extends StatelessWidget {
  const _Verifying();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(width: 44, height: 44, child: CircularProgressIndicator(strokeWidth: 3.5)),
            const SizedBox(height: 24),
            Semantics(
              liveRegion: true,
              child: Text(
                'Confirming your payment with QXL…',
                style: context.text.titleMedium,
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Please don’t close the app.',
              textAlign: TextAlign.center,
              style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
            ),
          ],
        ),
      ),
    );
  }
}

class _PendingConfirmation extends StatelessWidget {
  const _PendingConfirmation({required this.onCheck, required this.onDone});

  final VoidCallback onCheck;
  final VoidCallback onDone;

  @override
  Widget build(BuildContext context) {
    return EmptyState(
      icon: LucideIcons.hourglass,
      title: 'Payment is being confirmed',
      message:
          'We haven’t received confirmation from the payment provider yet. '
          'Your booking will update automatically once it does — please don’t pay again in the meantime.',
      action: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FilledButton.icon(
            onPressed: onCheck,
            icon: const Icon(LucideIcons.refreshCw),
            label: const Text('Check again'),
          ),
          const SizedBox(height: 8),
          TextButton(onPressed: onDone, child: const Text('Continue')),
        ],
      ),
    );
  }
}
