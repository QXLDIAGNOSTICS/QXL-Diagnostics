import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/collect.dart';
import '../../data/models/referral.dart';
import '../visits/visit_screen.dart';
import 'new_referral_screen.dart';
import 'partner_lab_screen.dart';
import 'referral_providers.dart';

/// One referred patient: where the samples are, test status, reports.
class ReferralDetailScreen extends ConsumerWidget {
  const ReferralDetailScreen({super.key, required this.id});

  final String id;

  Future<void> _cancel(BuildContext context, WidgetRef ref, ReferralDetail d) async {
    final reason = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancel this referral?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              d.isPickup
                  ? 'QXL won’t come to pick up these samples, and nothing is billed.'
                  : 'QXL won’t expect these samples, and nothing is billed.',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reason,
              decoration: const InputDecoration(labelText: 'Reason (optional)'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Keep referral')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Cancel referral')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ref
          .read(referralRepositoryProvider)
          .cancel(d.visit.id, reason.text.trim().isEmpty ? null : reason.text.trim());
      refreshReferralData(ref, d.visit.id);
      if (context.mounted) showSnack(context, 'Referral cancelled');
    } catch (e) {
      if (context.mounted) showSnack(context, describeError(e), tone: SnackTone.error);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final order = ref.watch(referralOrderProvider(id));
    return Scaffold(
      appBar: AppBar(title: Text(order.value?.visit.reference ?? 'Referral')),
      body: AsyncValueView<ReferralDetail>(
        value: order,
        onRetry: () => ref.invalidate(referralOrderProvider(id)),
        data: (d) {
          final v = d.visit;
          final open = v.status != 'cancelled' && v.stage != 'report_ready';
          return Poller(
            interval: const Duration(seconds: 30),
            enabled: open,
            onTick: () => ref.invalidate(referralOrderProvider(id)),
            child: RefreshIndicator(
              onRefresh: () => ref.refresh(referralOrderProvider(id).future),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
                children: [
                  _Status(detail: d),
                  if (!d.isPickup && v.stage == 'awaiting_dropoff' && v.status != 'cancelled') ...[
                    const SizedBox(height: 12),
                    MedicalNotice(
                      text:
                          'Label each tube with a QXL barcode and send it with reference ${v.reference}. '
                          'QXL registers the tubes when they arrive.',
                    ),
                  ],
                  if (d.isPickup && v.collector != null) ...[
                    const SizedBox(height: 12),
                    BrandCard(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          const IconTile(icon: LucideIcons.bike, size: 44),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(v.collector!.name, style: context.text.titleSmall),
                                Text(
                                  [
                                    'QXL collector',
                                    if (v.collector!.employeeCode.isNotEmpty) v.collector!.employeeCode,
                                  ].join(' · '),
                                  style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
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
                                  if (i < d.barcodes.length && d.barcodes[i] != null) d.barcodes[i]!,
                                  specimenStatusLabel(v.specimens[i].status),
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
                    for (final r in v.reports)
                      ReportTile(report: r, onOpen: () => openReferralReport(context, ref, r.id)),
                  ],
                  const SectionHeader(title: 'Details', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      child: Column(
                        children: [
                          FactRow(
                            icon: LucideIcons.userRound,
                            label: 'Patient',
                            value: [
                              v.patientName,
                              if (d.patientGender != null) titleCase(d.patientGender!),
                              if (d.patientDob != null) 'born ${formatDate(d.patientDob!)}',
                            ].join(' · '),
                          ),
                          if (d.patientPhone != null)
                            FactRow(icon: LucideIcons.phone, label: 'Mobile', value: d.patientPhone!),
                          if (d.labPatientRef != null)
                            FactRow(icon: LucideIcons.idCard, label: 'Your patient ID', value: d.labPatientRef!),
                          FactRow(
                            icon: d.isPickup ? LucideIcons.bike : LucideIcons.packageOpen,
                            label: d.isPickup ? 'QXL pickup' : 'Lab drop-off',
                            value: referralWhen(d),
                          ),
                          FactRow(
                            icon: LucideIcons.receiptText,
                            label: 'Billed to your lab',
                            value: formatPaise(v.totalPaise),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (v.timeline.isNotEmpty) VisitTimeline(entries: v.timeline),
                  if (v.canCancel) ...[
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: context.colors.error,
                        side: BorderSide(color: context.colors.error.withValues(alpha: 0.4)),
                      ),
                      onPressed: () => _cancel(context, ref, d),
                      icon: const Icon(LucideIcons.circleX),
                      label: const Text('Cancel referral'),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _Status extends StatelessWidget {
  const _Status({required this.detail});

  final ReferralDetail detail;

  @override
  Widget build(BuildContext context) {
    final v = detail.visit;
    return BrandCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(v.patientName, style: context.text.titleLarge)),
              IconButton(
                tooltip: 'Copy reference',
                icon: const Icon(LucideIcons.copy, size: 18),
                onPressed: () {
                  Clipboard.setData(ClipboardData(text: v.reference));
                  showSnack(context, 'Reference copied');
                },
              ),
            ],
          ),
          const SizedBox(height: 6),
          StatusPill(
            label: referralStageLabel(v.stage, pickup: detail.isPickup),
            tone: referralTone(v.stage),
          ),
          const SizedBox(height: 10),
          Text(
            [v.reference, if (detail.labName != null) 'Referred by ${detail.labName}'].join(' · '),
            style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}
