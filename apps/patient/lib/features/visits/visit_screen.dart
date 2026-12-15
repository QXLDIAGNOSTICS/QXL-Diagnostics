import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/collect.dart';
import '../../data/providers.dart';
import '../auth/auth_controller.dart';
import '../payment/payment_gateway.dart';
import '../payment/payment_screen.dart';
import 'collect_providers.dart';

/// One home collection: live status, collector tracking, samples, lab
/// progress per test, reports, payment and self-service changes.
class VisitScreen extends ConsumerStatefulWidget {
  const VisitScreen({super.key, required this.id});

  final String id;

  @override
  ConsumerState<VisitScreen> createState() => _VisitScreenState();
}

class _VisitScreenState extends ConsumerState<VisitScreen> {
  // Status every 15 s (60 s once the visit is closed); the collector's
  // position every 6 s while they're on the way or at the door. Both pause in
  // the background and catch up as soon as the app is back.
  static const _statusEvery = Duration(seconds: 15);
  static const _closedEvery = Duration(seconds: 60);
  static const _trackEvery = Duration(seconds: 6);

  Timer? _visitTimer;
  Timer? _trackTimer;
  Tracking? _tracking;
  late final AppLifecycleListener _lifecycle;
  bool _foreground = true;
  bool _refreshing = false;
  bool _lastRefreshFailed = false;
  DateTime? _updatedAt;
  DateTime _lastStatusPoll = DateTime.now();

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        _foreground = true;
        unawaited(_refresh(quiet: true));
      },
      onPause: () => _foreground = false,
    );
    // Status changes are also pushed when FCM is configured; polling keeps
    // the screen current without it.
    _visitTimer = Timer.periodic(_statusEvery, (_) {
      if (!_foreground || !mounted) return;
      final closed = ref.read(visitProvider(widget.id)).value?.isClosed ?? false;
      if (closed && DateTime.now().difference(_lastStatusPoll) < _closedEvery) return;
      unawaited(_refresh(quiet: true));
    });
  }

  @override
  void dispose() {
    _visitTimer?.cancel();
    _trackTimer?.cancel();
    _lifecycle.dispose();
    super.dispose();
  }

  void _syncTracking(HomeVisit visit) {
    _updatedAt ??= DateTime.now();
    if (visit.isLive && _trackTimer == null) {
      unawaited(_pollTracking());
      _trackTimer = Timer.periodic(_trackEvery, (_) => _pollTracking());
    } else if (!visit.isLive && _trackTimer != null) {
      _trackTimer?.cancel();
      _trackTimer = null;
    }
  }

  Future<void> _pollTracking() async {
    if (!_foreground || !mounted) return;
    try {
      final t = await ref.read(collectRepositoryProvider).tracking(widget.id);
      if (mounted) setState(() => _tracking = t);
    } catch (_) {
      // Keep the last known position; the visit card still shows status.
    }
  }

  /// Reloads the visit (and the collector's position while live). [quiet]
  /// polls don't announce themselves; a tap on Refresh shows progress and
  /// says so if it fails, while the last known status stays on screen.
  Future<void> _refresh({bool quiet = false}) async {
    if (_refreshing) return;
    _lastStatusPoll = DateTime.now();
    if (!quiet) setState(() => _refreshing = true);
    try {
      final visit = await ref.refresh(visitProvider(widget.id).future);
      if (visit.isLive || _tracking != null) await _pollTracking();
      ref.invalidate(myVisitsProvider);
      if (!mounted) return;
      setState(() {
        _updatedAt = DateTime.now();
        _lastRefreshFailed = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _lastRefreshFailed = true);
      if (!quiet) showSnack(context, "Couldn't refresh. ${describeError(e)}", tone: SnackTone.error);
    } finally {
      if (mounted && !quiet) setState(() => _refreshing = false);
    }
  }

  Future<void> _openReport(ReportSummary r) async {
    try {
      final link = await ref.read(collectRepositoryProvider).reportLink(r.id);
      if (mounted) await Launch.web(context, link);
    } catch (e) {
      if (mounted) showSnack(context, describeError(e));
    }
  }

  Future<void> _cancel(HomeVisit visit) async {
    final reason = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancel this visit?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              visit.paymentStatus == 'paid'
                  ? 'Your payment will be refunded by QXL as per the refund policy.'
                  : 'The collector will not come for this booking.',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reason,
              decoration: const InputDecoration(labelText: 'Reason (optional)'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Keep visit')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Cancel visit')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await ref
          .read(collectRepositoryProvider)
          .cancel(visit.id, reason.text.trim().isEmpty ? null : reason.text.trim());
      refreshVisitData(ref, visit.id);
      if (mounted) showSnack(context, 'Visit cancelled');
    } catch (e) {
      if (mounted) showSnack(context, describeError(e));
    }
  }

  Future<void> _reschedule(HomeVisit visit) async {
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _RescheduleSheet(visit: visit),
    );
    if (changed == true) refreshVisitData(ref, visit.id);
  }

  @override
  Widget build(BuildContext context) {
    final visit = ref.watch(visitProvider(widget.id));
    visit.whenData(_syncTracking);
    return Scaffold(
      appBar: AppBar(
        title: Text(visit.value?.reference ?? 'Home collection'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _refreshing ? null : () => _refresh(),
            icon: _refreshing
                ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2.4))
                : const Icon(LucideIcons.refreshCw),
          ),
        ],
      ),
      body: AsyncValueView<HomeVisit>(
        value: visit,
        onRetry: () => _refresh(),
        data: (v) => RefreshIndicator(
          onRefresh: () => _refresh(),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
            children: [
              _StatusCard(visit: v),
              _FreshnessLine(updatedAt: _updatedAt, failed: _lastRefreshFailed, live: v.isLive),
              if (v.isLive || v.lat != null) ...[const SizedBox(height: 8), _LiveMap(visit: v, tracking: _tracking)],
              if (v.collector != null) ...[
                const SizedBox(height: 12),
                _CollectorCard(visitId: v.id, collector: v.collector!, live: v.isLive),
              ],
              if (v.visitCode != null && !v.isClosed && v.completedAt == null) ...[
                const SizedBox(height: 12),
                _VisitCodeCard(code: v.visitCode!),
              ],
              if (v.awaitingPayment) ...[
                const SizedBox(height: 12),
                _PayCard(visit: v),
              ] else if (v.paymentMode == 'pay_on_visit' && v.paymentStatus != 'paid' && v.status != 'cancelled') ...[
                const SizedBox(height: 12),
                MedicalNotice(
                  text: 'Please pay ${formatPaise(v.totalPaise)} to the collector by cash or UPI at the visit.',
                ),
              ],
              const SectionHeader(title: 'Tests', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
              Card(
                child: Column(
                  children: [
                    for (var i = 0; i < v.tests.length; i++) ...[
                      if (i > 0) const Divider(indent: 16, endIndent: 16),
                      VisitTestRow(test: v.tests[i], sampleTaken: v.specimens.isNotEmpty),
                    ],
                  ],
                ),
              ),
              if (v.specimens.isNotEmpty) ...[
                const SectionHeader(title: 'Samples', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
                Card(
                  child: Column(
                    children: [
                      for (var i = 0; i < v.specimens.length; i++) ...[
                        if (i > 0) const Divider(indent: 68, endIndent: 16),
                        ListTile(
                          leading: const IconTile(icon: LucideIcons.testTube, size: 40),
                          title: Text(v.specimens[i].containerType),
                          subtitle: Text(
                            [
                              specimenStatusLabel(v.specimens[i].status),
                              if (v.specimens[i].collectedAt != null)
                                'collected ${formatDateTime(v.specimens[i].collectedAt!)}',
                              if (v.specimens[i].reason != null) titleCase(v.specimens[i].reason!),
                            ].join(' · '),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
              if (v.reports.isNotEmpty) ...[
                const SectionHeader(title: 'Reports', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
                for (final r in v.reports) ReportTile(report: r, onOpen: () => _openReport(r)),
              ],
              const SectionHeader(title: 'Details', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
              Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: Column(
                    children: [
                      FactRow(icon: LucideIcons.userRound, label: 'Patient', value: v.patientName),
                      FactRow(
                        icon: LucideIcons.calendar,
                        label: 'Slot',
                        value: '${DateFormat('EEE, d MMM yyyy').format(v.slotDate)} · ${v.slotLabel}',
                      ),
                      FactRow(icon: LucideIcons.mapPin, label: 'Address', value: v.addressLine),
                      FactRow(
                        icon: LucideIcons.receiptText,
                        label: 'Amount',
                        value:
                            '${formatPaise(v.totalPaise)}'
                            '${v.collectionFeePaise > 0 ? ' (incl. ${formatPaise(v.collectionFeePaise)} collection fee)' : ''}'
                            ' · ${paymentStatusLabel(v.paymentStatus == 'pay_on_visit' ? 'unpaid' : v.paymentStatus)}',
                      ),
                    ],
                  ),
                ),
              ),
              if (v.timeline.isNotEmpty) VisitTimeline(entries: v.timeline),
              const SizedBox(height: 16),
              _Actions(visit: v, onCancel: () => _cancel(v), onReschedule: () => _reschedule(v)),
            ],
          ),
        ),
      ),
    );
  }
}

/// "Live · updated 10:42:05" under the status card, or a quiet warning when
/// the last refresh failed and what's shown may be out of date.
class _FreshnessLine extends StatelessWidget {
  const _FreshnessLine({required this.updatedAt, required this.failed, required this.live});

  final DateTime? updatedAt;
  final bool failed;
  final bool live;

  @override
  Widget build(BuildContext context) {
    final at = updatedAt == null ? null : DateFormat('h:mm:ss a').format(updatedAt!);
    final color = failed ? context.status.warning : context.colors.onSurfaceVariant;
    final text = failed
        ? "Couldn't update${at == null ? '' : ' since $at'}. Pull down to try again."
        : '${live ? 'Live' : 'Updates automatically'}${at == null ? '' : ' · updated $at'}';
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 8, 4, 0),
      child: Semantics(
        liveRegion: failed,
        child: Row(
          children: [
            if (live && !failed)
              Container(
                width: 8,
                height: 8,
                margin: const EdgeInsets.only(right: 6),
                decoration: BoxDecoration(color: context.status.success, shape: BoxShape.circle),
              )
            else
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Icon(failed ? LucideIcons.wifiOff : LucideIcons.refreshCw, size: 13, color: color),
              ),
            Expanded(
              child: Text(text, style: context.text.labelSmall?.copyWith(color: color)),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusCard extends StatelessWidget {
  const _StatusCard({required this.visit});

  final HomeVisit visit;

  @override
  Widget build(BuildContext context) {
    final v = visit;
    final (icon, accent) = switch (v.stage) {
      'cancelled' || 'unsuccessful' => (LucideIcons.circleX, const Color(0xFFFF8A80)),
      'report_ready' => (LucideIcons.badgeCheck, const Color(0xFF7FE0A8)),
      'on_the_way' => (LucideIcons.bike, const Color(0xFF8AC4FF)),
      'arrived' => (LucideIcons.doorOpen, const Color(0xFF8AC4FF)),
      'awaiting_payment' => (LucideIcons.wallet, const Color(0xFFFFC56B)),
      _ => (LucideIcons.calendarCheck, Colors.white),
    };
    final radius = BorderRadius.circular(Radii.xl);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: const [BoxShadow(color: Color(0x33082C61), blurRadius: 24, offset: Offset(0, 10))],
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: DecoratedBox(
          decoration: BoxDecoration(gradient: context.tokens.heroGradient),
          child: Stack(
            children: [
              const Positioned.fill(child: GlowOrbs(intensity: 0.45)),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        GlassTile(
                          padding: const EdgeInsets.all(10),
                          child: Icon(icon, color: accent, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Semantics(
                                liveRegion: true,
                                child: Text(
                                  visitStageLabel(v.stage),
                                  style: context.text.titleMedium?.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${DateFormat('EEE, d MMM').format(v.slotDate)} · ${v.slotLabel}',
                                style: context.text.bodyMedium?.copyWith(color: Colors.white.withValues(alpha: 0.8)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (v.isDelayed && v.delayNote != null) ...[
                      const SizedBox(height: 10),
                      StatusPill(label: v.delayNote!, tone: PillTone.warning),
                    ],
                    if (v.outcomeReason != null && (v.stage == 'unsuccessful' || v.stage == 'partially_collected')) ...[
                      const SizedBox(height: 8),
                      Text(
                        v.outcomeReason!,
                        style: context.text.bodySmall?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
                      ),
                    ],
                    _Progress(stage: v.stage),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

const _steps = [
  ('Booked', {'awaiting_payment', 'awaiting_assignment'}),
  ('Collector assigned', {'collector_assigned', 'collector_confirmed'}),
  ('On the way', {'on_the_way', 'arrived'}),
  ('Collected', {'collected', 'partially_collected', 'in_transit'}),
  ('At the lab', {'at_lab', 'partial_report'}),
  ('Report ready', {'report_ready'}),
];

/// Stage tracker drawn on the status card's gradient.
class _Progress extends StatelessWidget {
  const _Progress({required this.stage});

  final String stage;

  @override
  Widget build(BuildContext context) {
    if (stage == 'cancelled' || stage == 'unsuccessful') return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: StepTracker(
        onDark: true,
        steps: [for (final s in _steps) s.$1],
        current: _steps.indexWhere((s) => s.$2.contains(stage)),
      ),
    );
  }
}

class _LiveMap extends ConsumerWidget {
  const _LiveMap({required this.visit, required this.tracking});

  final HomeVisit visit;
  final Tracking? tracking;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final config = ref.watch(appConfigProvider);
    final t = tracking;
    final pins = <MapPin>[
      if (visit.lat != null && visit.lng != null)
        MapPin(point: LatLng(visit.lat!, visit.lng!), kind: MapPinKind.home, label: 'Collection address'),
      if (visit.isLive && t != null && t.hasLocation)
        MapPin(point: LatLng(t.lat!, t.lng!), kind: MapPinKind.collector, label: 'Collector'),
    ];
    if (pins.isEmpty) return const SizedBox.shrink();
    String? eta;
    if (visit.stage == 'on_the_way' && t?.etaSeconds != null) {
      final minutes = (t!.etaSeconds! / 60).ceil().clamp(1, 600);
      final km = t.distanceM == null ? '' : ' · ${(t.distanceM! / 1000).toStringAsFixed(1)} km away';
      eta = 'About $minutes min (estimate)$km';
    } else if (visit.isLive && (t == null || !t.hasLocation)) {
      eta = 'Waiting for the collector’s location…';
    }
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 220,
            child: QxlMap(key: ValueKey(pins.length), config: config, pins: pins, fitPins: pins.length > 1, zoom: 15),
          ),
          if (eta != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Semantics(
                liveRegion: true,
                child: Row(
                  children: [
                    const Icon(LucideIcons.clock, size: 18),
                    const SizedBox(width: 8),
                    Expanded(child: Text(eta, style: context.text.titleSmall)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _CollectorCard extends ConsumerWidget {
  const _CollectorCard({required this.visitId, required this.collector, required this.live});

  final String visitId;
  final CollectorCard collector;
  final bool live;

  Future<void> _call(BuildContext context, WidgetRef ref) async {
    try {
      final (mode, phone) = await ref.read(collectRepositoryProvider).callCollector(visitId);
      if (!context.mounted) return;
      if (mode == 'bridge') {
        showSnack(context, 'QXL is calling your phone now. Pick up to be connected to your collector.');
      } else if (phone != null) {
        await Launch.phone(context, phone);
      }
    } catch (e) {
      if (context.mounted) showSnack(context, describeError(e));
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final support = ref.watch(siteSettingsProvider).value?.phoneE164;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                ClipOval(
                  child: SizedBox(
                    width: 52,
                    height: 52,
                    child: NetImage(
                      collector.photoUrl,
                      semanticLabel: collector.name,
                      fallbackIcon: LucideIcons.userRound,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(collector.name, style: context.text.titleMedium),
                      Text('QXL ID ${collector.employeeCode}', style: context.text.bodySmall),
                      if (collector.qualification != null)
                        Text(collector.qualification!, style: context.text.bodySmall),
                    ],
                  ),
                ),
                Icon(LucideIcons.shieldCheck, color: context.status.success),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'Check the collector’s QXL ID card matches this name and ID before the collection.',
              style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              children: [
                if (collector.canCall)
                  FilledButton.tonalIcon(
                    style: QxlButtons.tonal(context),
                    onPressed: () => _call(context, ref),
                    icon: const Icon(LucideIcons.phone),
                    label: const Text('Call collector'),
                  ),
                if (support != null)
                  OutlinedButton.icon(
                    onPressed: () => Launch.phone(context, support),
                    icon: const Icon(LucideIcons.headset),
                    label: const Text('QXL support'),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _VisitCodeCard extends StatelessWidget {
  const _VisitCodeCard({required this.code});

  final String code;

  @override
  Widget build(BuildContext context) {
    return BrandCard(
      color: context.colors.primaryContainer.withValues(alpha: context.isDark ? 0.6 : 1),
      borderColor: context.colors.primary.withValues(alpha: 0.2),
      child: Row(
        children: [
          const IconTile(icon: LucideIcons.hash, size: 44),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'Visit code — the collector may ask for it to confirm your booking.',
              style: context.text.bodyMedium?.copyWith(color: context.colors.onPrimaryContainer),
            ),
          ),
          const SizedBox(width: 8),
          Semantics(
            label: 'Visit code ${code.split('').join(' ')}',
            excludeSemantics: true,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: context.tokens.card,
                borderRadius: BorderRadius.circular(Radii.md),
                border: Border.all(color: context.colors.primary.withValues(alpha: 0.25)),
              ),
              child: Text(
                code,
                style: context.text.headlineSmall?.copyWith(color: context.colors.onPrimaryContainer, letterSpacing: 4),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PayCard extends ConsumerWidget {
  const _PayCard({required this.visit});

  final HomeVisit visit;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).value;
    return Card(
      color: context.status.warningContainer,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Payment pending', style: context.text.titleMedium),
            const SizedBox(height: 4),
            const Text('Your visit is confirmed and a collector assigned once payment is received.'),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: () => context.push(
                '/pay',
                extra: PayRequest(
                  visitId: visit.id,
                  prefill: PaymentPrefill(name: visit.patientName, phone: user?.phone, email: user?.email),
                ),
              ),
              icon: const Icon(LucideIcons.lockKeyhole),
              label: Text('Pay ${formatPaise(visit.totalPaise)}'),
            ),
          ],
        ),
      ),
    );
  }
}

class VisitTestRow extends StatelessWidget {
  const VisitTestRow({super.key, required this.test, this.sampleTaken = false});

  final VisitTest test;

  /// The collector has taken the samples, so a test the lab hasn't received
  /// yet is on its way rather than waiting for a sample.
  final bool sampleTaken;

  @override
  Widget build(BuildContext context) {
    final tone = switch (test.labStatus) {
      'authorized' => PillTone.success,
      'partial' => PillTone.info,
      'delayed' || 'on_hold' => PillTone.warning,
      'not_received' => PillTone.neutral,
      _ => PillTone.info,
    };
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          const IconTile(icon: LucideIcons.flaskConical, size: 36),
          const SizedBox(width: 12),
          Expanded(
            child: Text(test.name, style: context.text.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
          ),
          const SizedBox(width: 8),
          StatusPill(
            label: sampleTaken && test.labStatus == 'not_received' ? 'On the way to the lab' : labStatusLabel(test.labStatus),
            tone: tone,
          ),
        ],
      ),
    );
  }
}

/// Released report row; superseded versions are shown but can't be opened.
class ReportTile extends StatelessWidget {
  const ReportTile({super.key, required this.report, required this.onOpen});

  final ReportSummary report;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final r = report;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: BrandCard(
        onTap: r.isCurrent ? onOpen : null,
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            IconTile(
              icon: LucideIcons.fileText,
              color: r.isCurrent ? context.colors.primary : context.colors.outline,
              size: 44,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(r.title, style: context.text.titleSmall),
                  const SizedBox(height: 2),
                  Text(
                    [
                      if (r.patientName != null) r.patientName!,
                      if (r.version > 1) 'Version ${r.version}',
                      if (r.isPartial) 'Partial',
                      if (!r.isCurrent) 'Replaced by a newer version',
                      if (r.releasedAt != null) formatDate(r.releasedAt!),
                    ].join(' · '),
                    style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                  ),
                ],
              ),
            ),
            if (r.isCurrent) ...[
              const SizedBox(width: 8),
              Icon(LucideIcons.externalLink, size: 20, color: context.tokens.link),
            ],
          ],
        ),
      ),
    );
  }
}

String _eventLabel(String event) => switch (event) {
  'booked' => 'Booking received',
  'payment_verified' => 'Payment received',
  'paid_at_visit' => 'Paid at the visit',
  'job_opened' => 'Added to the collection schedule',
  'assigned' => 'Collector assigned',
  'reassigned' => 'Collector changed',
  'acknowledged' => 'Collector confirmed the visit',
  'journey_started' => 'Collector started the journey',
  'approaching' => 'Collector is nearby',
  'arrived' => 'Collector arrived',
  'collected' => 'Samples collected',
  'partially_collected' => 'Some samples collected',
  'unsuccessful' => 'Collection not completed',
  'manifested' || 'custody_accepted' => 'Samples on the way to the lab',
  'lab_received' => 'Samples received at the lab',
  'lab_accepted' => 'Sample accepted for testing',
  'recollection_required' => 'A new sample is needed',
  'report_released' => 'Report released',
  'amended_report_released' => 'Corrected report released',
  'rescheduled' => 'Visit rescheduled',
  'cancelled' => 'Visit cancelled',
  'exception_delay' => 'Collector running late',
  _ => titleCase(event.replaceAll('lab_', '')),
};

class VisitTimeline extends StatelessWidget {
  const VisitTimeline({super.key, required this.entries});

  final List<TimelineEntry> entries;

  @override
  Widget build(BuildContext context) {
    final items = entries.reversed.toList();
    return Card(
      margin: const EdgeInsets.only(top: 12),
      child: ExpansionTile(
        leading: const IconTile(icon: LucideIcons.history, size: 38),
        title: const Text('Activity'),
        subtitle: Text('${items.length} update${items.length == 1 ? '' : 's'}'),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        children: [
          for (var i = 0; i < items.length; i++)
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    width: 22,
                    child: Column(
                      children: [
                        const SizedBox(height: 6),
                        Container(
                          width: 10,
                          height: 10,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: i == 0 ? context.colors.primary : context.colors.outline.withValues(alpha: 0.5),
                          ),
                        ),
                        if (i < items.length - 1)
                          Expanded(child: Container(width: 2, color: context.colors.outlineVariant)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _eventLabel(items[i].event),
                            style: context.text.bodyMedium?.copyWith(
                              fontWeight: i == 0 ? FontWeight.w700 : FontWeight.w500,
                            ),
                          ),
                          Text(
                            [
                              formatDateTime(items[i].at),
                              if (items[i].details?['reason'] != null) '${items[i].details!['reason']}',
                              if (items[i].details?['note'] != null) '${items[i].details!['note']}',
                            ].join(' · '),
                            style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _Actions extends ConsumerWidget {
  const _Actions({required this.visit, required this.onCancel, required this.onReschedule});

  final HomeVisit visit;
  final VoidCallback onCancel;
  final VoidCallback onReschedule;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final support = ref.watch(siteSettingsProvider).value;
    if (visit.status == 'cancelled') return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (visit.canReschedule)
          OutlinedButton.icon(
            onPressed: onReschedule,
            icon: const Icon(LucideIcons.calendarCog),
            label: const Text('Reschedule'),
          ),
        if (visit.canCancel) ...[
          const SizedBox(height: 8),
          TextButton(onPressed: onCancel, child: const Text('Cancel visit')),
        ],
        if (!visit.canCancel && support?.phoneE164 != null) ...[
          Text(
            'Need to change this visit, or have a question about a report? Contact QXL support.',
            style: context.text.bodySmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            onPressed: () => Launch.phone(context, support!.phoneE164!),
            icon: const Icon(LucideIcons.phone),
            label: const Text('Call support'),
          ),
          if (support?.whatsappNumber != null)
            TextButton.icon(
              onPressed: () => Launch.whatsapp(context, support!.whatsappNumber!, text: 'Booking ${visit.reference}'),
              icon: const Icon(LucideIcons.messageCircle),
              label: const Text('WhatsApp support'),
            ),
        ],
      ],
    );
  }
}

class _RescheduleSheet extends ConsumerStatefulWidget {
  const _RescheduleSheet({required this.visit});

  final HomeVisit visit;

  @override
  ConsumerState<_RescheduleSheet> createState() => _RescheduleSheetState();
}

class _RescheduleSheetState extends ConsumerState<_RescheduleSheet> {
  late final List<DateTime> _days = List.generate(14, (i) {
    final n = DateTime.now();
    return DateTime(n.year, n.month, n.day + i);
  });
  late DateTime _day = _days.first;
  List<VisitSlot>? _slots;
  Object? _loadError;
  String? _slot;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final v = widget.visit;
    final day = _day;
    setState(() {
      _slots = null;
      _loadError = null;
    });
    try {
      // Coverage can be matched by the map pin rather than the PIN code, so
      // send the visit's pin too (as booking does) or no slots come back.
      final slots = await ref.read(collectRepositoryProvider).slots(day, v.pincode, lat: v.lat, lng: v.lng);
      if (mounted && day == _day) setState(() => _slots = slots);
    } catch (e) {
      if (mounted && day == _day) setState(() => _loadError = e);
    }
  }

  bool _isCurrent(VisitSlot s) => s.label == widget.visit.slotLabel && DateUtils.isSameDay(_day, widget.visit.slotDate);

  Future<void> _save() async {
    if (_slot == null) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(collectRepositoryProvider).reschedule(widget.visit.id, _day, _slot!);
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) setState(() => _error = describeError(e));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Pick a new time', style: context.text.titleLarge),
            const SizedBox(height: 12),
            SizedBox(
              height: 64,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  for (final d in _days)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(DateFormat('EEE d MMM').format(d)),
                        selected: d == _day,
                        onSelected: (_) {
                          setState(() {
                            _day = d;
                            _slot = null;
                          });
                          _load();
                        },
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            if (_slots == null && _loadError != null)
              ErrorState(error: _loadError!, compact: true, onRetry: _load)
            else if (_slots == null)
              const Shimmer(
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    SkeletonBox(width: 140, height: 40, radius: 20),
                    SkeletonBox(width: 140, height: 40, radius: 20),
                  ],
                ),
              )
            else if (_slots!.isEmpty)
              Text(
                'No collection slots on this day. Try another date.',
                style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
              )
            else
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final s in _slots!)
                    ChoiceChip(
                      label: SlotChipLabel(
                        label: s.label,
                        hint: _isCurrent(s)
                            ? 'Current'
                            : s.available
                            ? (s.remaining > 0 && s.remaining <= 3 ? '${s.remaining} left' : null)
                            : switch (s.reason) {
                                'past' => 'Passed',
                                'full' => 'Full',
                                'closed' => 'Closed',
                                _ => 'Unavailable',
                              },
                      ),
                      selected: _slot == s.label,
                      onSelected: s.available && !_isCurrent(s) ? (_) => setState(() => _slot = s.label) : null,
                    ),
                ],
              ),
            if (_error != null) ...[
              const SizedBox(height: 8),
              Text(_error!, style: TextStyle(color: context.colors.error)),
            ],
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _slot == null || _saving ? null : _save,
                child: _saving
                    ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5))
                    : const Text('Confirm new time'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
