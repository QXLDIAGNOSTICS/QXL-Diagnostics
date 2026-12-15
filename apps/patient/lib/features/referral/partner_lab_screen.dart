import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/collect.dart';
import '../../data/models/referral.dart';
import '../../routing/router.dart';
import '../visits/visit_screen.dart';
import 'connect_lab_screen.dart';
import 'referral_providers.dart';

/// Home for a connected partner lab: its referrals and its patients' reports.
/// Shows "Add Referral Lab" when this account isn't connected yet.
class PartnerLabScreen extends ConsumerWidget {
  const PartnerLabScreen({super.key});

  Future<void> _disconnect(BuildContext context, WidgetRef ref, ReferralLab lab) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Disconnect from this lab?'),
        content: Text(
          'You will stop seeing ${lab.name}’s referrals and reports in this app. '
          'Referrals already sent carry on as normal. You can connect again with the lab’s code.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Disconnect')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ref.read(referralRepositoryProvider).disconnect();
      ref.invalidate(referralConnectionProvider);
      if (context.mounted) showSnack(context, 'Disconnected from ${lab.name}');
    } catch (e) {
      if (context.mounted) showSnack(context, describeError(e), tone: SnackTone.error);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final connection = ref.watch(referralConnectionProvider);
    final value = connection.value;
    if (value != null && !value.connected) return const ConnectLabScreen();
    if (value == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Partner lab')),
        body: AsyncValueView<ReferralConnection>(
          value: connection,
          onRetry: () => ref.invalidate(referralConnectionProvider),
          data: (_) => const SizedBox.shrink(),
        ),
      );
    }
    final lab = value.lab!;
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Partner lab'),
          actions: [
            PopupMenuButton<String>(
              tooltip: 'More',
              icon: const Icon(LucideIcons.ellipsisVertical),
              onSelected: (v) {
                if (v == 'disconnect') _disconnect(context, ref, lab);
              },
              itemBuilder: (_) => const [PopupMenuItem(value: 'disconnect', child: Text('Disconnect from this lab'))],
            ),
          ],
        ),
        body: NestedScrollView(
          headerSliverBuilder: (context, _) => [
            SliverToBoxAdapter(child: _LabCard(lab: lab)),
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.only(top: 4),
                child: PillTabBar(
                  tabs: [
                    Tab(text: 'Referrals'),
                    Tab(text: 'Reports'),
                  ],
                ),
              ),
            ),
          ],
          body: lab.isActive
              ? const TabBarView(children: [_ReferralsTab(), _ReportsTab()])
              : const EmptyState(
                  icon: LucideIcons.circlePause,
                  title: 'This lab is paused',
                  message: 'QXL has paused referrals from your lab. Contact QXL to resume.',
                ),
        ),
        bottomNavigationBar: lab.isActive
            ? BottomActionBar(
                child: GradientButton(
                  label: 'Refer a patient',
                  icon: LucideIcons.userPlus,
                  onPressed: () => context.push(Routes.referralNew),
                ),
              )
            : null,
      ),
    );
  }
}

class _LabCard extends StatelessWidget {
  const _LabCard({required this.lab});

  final ReferralLab lab;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
      child: BrandCard(
        color: dark ? const Color(0xFF0F2D4F) : const Color(0xFFE7F2FD),
        borderColor: context.colors.primary.withValues(alpha: dark ? 0.4 : 0.22),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const IconTile(icon: LucideIcons.flaskConical, size: 48),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          lab.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: context.text.titleMedium,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Icon(LucideIcons.badgeCheck, size: 18, color: context.status.success),
                    ],
                  ),
                  if (lab.address.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      lab.address,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Text(
                    lab.discountPercent > 0
                        ? 'Your rate: ${lab.discountLabel} off QXL prices, billed monthly'
                        : 'QXL prices, billed to your lab monthly',
                    style: context.text.labelMedium?.copyWith(color: context.tokens.link),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReferralsTab extends ConsumerStatefulWidget {
  const _ReferralsTab();

  @override
  ConsumerState<_ReferralsTab> createState() => _ReferralsTabState();
}

class _ReferralsTabState extends ConsumerState<_ReferralsTab> {
  final _search = TextEditingController();
  Timer? _debounce;
  String _query = '';

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onQuery(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () {
      if (mounted) setState(() => _query = value.trim());
    });
  }

  @override
  Widget build(BuildContext context) {
    final orders = ref.watch(referralOrdersProvider(_query));
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
          child: TextField(
            controller: _search,
            onChanged: _onQuery,
            textInputAction: TextInputAction.search,
            decoration: const InputDecoration(
              hintText: 'Search patient, phone or ID',
              prefixIcon: Icon(LucideIcons.search),
              isDense: true,
            ),
          ),
        ),
        Expanded(
          child: AsyncValueView<({int count, List<ReferralOrder> items})>(
            value: orders,
            loading: const SkeletonList(itemHeight: 120),
            onRetry: () => ref.invalidate(referralOrdersProvider(_query)),
            data: (page) => Poller(
              interval: const Duration(seconds: 30),
              enabled: page.items.any((o) => o.isOpen),
              onTick: () => ref.invalidate(referralOrdersProvider(_query)),
              child: RefreshIndicator(
                onRefresh: () => ref.refresh(referralOrdersProvider(_query).future),
                child: page.items.isEmpty
                    ? ListView(
                        physics: const AlwaysScrollableScrollPhysics(),
                        children: [
                          const SizedBox(height: 32),
                          EmptyState(
                            icon: LucideIcons.clipboardList,
                            title: _query.isEmpty ? 'No referrals yet' : 'No referrals match “$_query”',
                            message: _query.isEmpty
                                ? 'Refer a patient to send their details and tests to QXL.'
                                : 'Try the patient’s name, phone number or your lab’s patient ID.',
                          ),
                        ],
                      )
                    : ListView.separated(
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                        itemCount: page.items.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, i) => ReferralCard(order: page.items[i]),
                      ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

PillTone referralTone(String stage) => switch (stage) {
  'report_ready' => PillTone.success,
  'partial_report' => PillTone.success,
  'cancelled' || 'unsuccessful' => PillTone.danger,
  'awaiting_dropoff' => PillTone.warning,
  'on_the_way' || 'arrived' || 'in_transit' => PillTone.info,
  _ => PillTone.neutral,
};

class ReferralCard extends StatelessWidget {
  const ReferralCard({super.key, required this.order});

  final ReferralOrder order;

  @override
  Widget build(BuildContext context) {
    final o = order;
    return BrandCard(
      padding: const EdgeInsets.all(14),
      onTap: () => context.push(Routes.referral(o.id)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  o.patientName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleSmall,
                ),
              ),
              if (o.reports > 0) ...[
                Icon(LucideIcons.fileText, size: 16, color: context.status.success),
                const SizedBox(width: 4),
                Text(
                  o.reports == 1 ? '1 report' : '${o.reports} reports',
                  style: context.text.labelMedium?.copyWith(color: context.status.success),
                ),
              ],
            ],
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              StatusPill(
                label: referralStageLabel(o.stage, pickup: o.isPickup),
                tone: referralTone(o.stage),
              ),
              _ModeChip(pickup: o.isPickup),
            ],
          ),
          const SizedBox(height: 8),
          Text(o.tests.join(', '), maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.bodyMedium),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: Text(
                  [
                    DateFormat('d MMM').format(o.slotDate),
                    if (o.isPickup) o.slotLabel,
                    if (o.labPatientRef != null) 'ID ${o.labPatientRef}',
                    o.reference,
                  ].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.labelSmall?.copyWith(color: context.colors.onSurfaceVariant),
                ),
              ),
              Text(formatPaise(o.billedPaise), style: context.text.labelLarge),
            ],
          ),
        ],
      ),
    );
  }
}

class _ModeChip extends StatelessWidget {
  const _ModeChip({required this.pickup});

  final bool pickup;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(Radii.pill),
        border: Border.all(color: context.colors.outlineVariant),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(pickup ? LucideIcons.bike : LucideIcons.packageOpen, size: 14, color: context.colors.onSurfaceVariant),
          const SizedBox(width: 4),
          Text(
            pickup ? 'QXL pickup' : 'Lab drop-off',
            style: context.text.labelSmall?.copyWith(color: context.colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _ReportsTab extends ConsumerWidget {
  const _ReportsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reports = ref.watch(referralReportsProvider);
    return AsyncValueView<List<ReportSummary>>(
      value: reports,
      loading: const SkeletonList(itemHeight: 76),
      onRetry: () => ref.invalidate(referralReportsProvider),
      data: (list) => RefreshIndicator(
        onRefresh: () => ref.refresh(referralReportsProvider.future),
        child: list.isEmpty
            ? ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                children: const [
                  SizedBox(height: 32),
                  EmptyState(
                    icon: LucideIcons.fileText,
                    title: 'No reports yet',
                    message: 'Your patients’ reports appear here as soon as QXL releases them.',
                  ),
                ],
              )
            : ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                children: [
                  const MedicalNotice(
                    text:
                        'Reports open through a secure link that expires in a few minutes. '
                        'Share them only with the patient and their doctor.',
                  ),
                  const SizedBox(height: 12),
                  for (final r in list) ReportTile(report: r, onOpen: () => openReferralReport(context, ref, r.id)),
                ],
              ),
      ),
    );
  }
}

Future<void> openReferralReport(BuildContext context, WidgetRef ref, String reportId) async {
  try {
    final link = await ref.read(referralRepositoryProvider).reportLink(reportId);
    if (context.mounted) await Launch.web(context, link);
  } catch (e) {
    if (context.mounted) showSnack(context, describeError(e), tone: SnackTone.error);
  }
}
