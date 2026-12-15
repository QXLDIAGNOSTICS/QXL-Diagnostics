import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/collect.dart';
import '../../routing/router.dart';
import '../auth/auth_controller.dart';
import '../catalog/explore_screen.dart';
import '../bookings/bookings_screen.dart';
import 'collect_providers.dart';
import 'visit_screen.dart';

/// Home visits list (Bookings tab).
class VisitsList extends ConsumerWidget {
  const VisitsList({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final visits = ref.watch(myVisitsProvider);
    return AsyncValueView<List<HomeVisit>>(
      value: visits,
      loading: const SkeletonList(itemHeight: 110),
      onRetry: () => ref.invalidate(myVisitsProvider),
      // Stages change as the collector moves; keep open visits current.
      data: (list) => Poller(
        interval: const Duration(seconds: 20),
        enabled: list.any((v) => !v.isClosed),
        onTick: () => ref.invalidate(myVisitsProvider),
        child: RefreshIndicator(
          onRefresh: () => ref.refresh(myVisitsProvider.future),
          child: list.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [
                    const SizedBox(height: 48),
                    EmptyState(
                      icon: LucideIcons.housePlus,
                      title: 'No home collections yet',
                      message: 'Add tests to your cart and choose home sample collection.',
                      action: FilledButton(
                        onPressed: () => context.go(Routes.exploreTab(ExploreTab.tests)),
                        child: const Text('Browse tests'),
                      ),
                    ),
                  ],
                )
              : ListView.separated(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: EdgeInsets.fromLTRB(16, 8, 16, context.bottomClearance),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (_, i) => VisitCard(visit: list[i]),
                ),
        ),
      ),
    );
  }
}

class VisitCard extends StatelessWidget {
  const VisitCard({super.key, required this.visit, this.highlight = false});

  final HomeVisit visit;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final v = visit;
    final tone = switch (v.stage) {
      'report_ready' => PillTone.success,
      'cancelled' || 'unsuccessful' => PillTone.danger,
      'awaiting_payment' => PillTone.warning,
      'on_the_way' || 'arrived' => PillTone.info,
      _ => PillTone.neutral,
    };
    final dark = context.isDark;
    return BrandCard(
      onTap: () => context.push('/visits/${v.id}'),
      color: highlight ? (dark ? const Color(0xFF112A50) : const Color(0xFFEAF4FE)) : null,
      borderColor: highlight ? context.colors.primary.withValues(alpha: dark ? 0.45 : 0.25) : null,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          IconTile(icon: v.isLive ? LucideIcons.navigation : LucideIcons.housePlus, size: 44),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  highlight ? 'Your home collection' : v.patientName,
                  style: context.text.titleSmall,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                StatusPill(label: visitStageLabel(v.stage), tone: tone),
                const SizedBox(height: 6),
                Text(
                  '${DateFormat('EEE, d MMM').format(v.slotDate)} · ${v.slotLabel}',
                  style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                ),
                const SizedBox(height: 6),
                Text(
                  v.tests.map((t) => t.name).join(', '),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.bodySmall,
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        highlight ? '${v.patientName} · Ref ${v.reference}' : 'Ref ${v.reference}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.labelSmall?.copyWith(color: context.colors.onSurfaceVariant),
                      ),
                    ),
                    if (highlight)
                      Text(
                        v.isLive ? 'Track live' : 'View details',
                        style: context.text.labelLarge?.copyWith(color: context.tokens.link),
                      ),
                    Icon(
                      LucideIcons.chevronRight,
                      size: 20,
                      color: highlight ? context.tokens.link : context.colors.outline,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Bookings tab with home visits and other (centre / website) bookings.
class BookingsTabsScreen extends ConsumerWidget {
  const BookingsTabsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('My bookings'),
          bottom: auth.value == null
              ? null
              : const PillTabBar(
                  tabs: [
                    Tab(text: 'Home collections'),
                    Tab(text: 'Other bookings'),
                  ],
                ),
        ),
        body: auth.when(
          loading: () => const LoadingState(),
          error: (e, _) => ErrorState(error: e, onRetry: () => ref.read(authControllerProvider.notifier).reload()),
          data: (user) => user == null
              ? const SignInPrompt(
                  icon: LucideIcons.calendarDays,
                  title: 'Your bookings and reports',
                  message: 'Sign in with your mobile number to see your home collections, bookings and reports.',
                )
              : const TabBarView(children: [VisitsList(), BookingsList()]),
        ),
      ),
    );
  }
}

class ReportsScreen extends ConsumerWidget {
  const ReportsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reports = ref.watch(myReportsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('My reports')),
      body: AsyncValueView<List<ReportSummary>>(
        value: reports,
        onRetry: () => ref.invalidate(myReportsProvider),
        data: (list) => list.isEmpty
            ? const EmptyState(
                icon: LucideIcons.fileText,
                title: 'No reports yet',
                message: 'Reports appear here once the lab has authorized and released them.',
              )
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  const MedicalNotice(
                    text:
                        'Reports open through a secure link that expires in a few minutes. '
                        'Please discuss your results with a qualified doctor.',
                  ),
                  const SizedBox(height: 12),
                  for (final r in list)
                    ReportTile(
                      report: r,
                      onOpen: () async {
                        try {
                          final link = await ref.read(collectRepositoryProvider).reportLink(r.id);
                          if (context.mounted) await Launch.web(context, link);
                        } catch (e) {
                          if (context.mounted) showSnack(context, describeError(e));
                        }
                      },
                    ),
                ],
              ),
      ),
    );
  }
}

class InboxScreen extends ConsumerWidget {
  const InboxScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final inbox = ref.watch(inboxProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if ((inbox.value?.unread ?? 0) > 0)
            TextButton(
              onPressed: () async {
                await ref.read(collectRepositoryProvider).markInboxRead();
                ref.invalidate(inboxProvider);
              },
              child: const Text('Mark all read'),
            ),
        ],
      ),
      body: AsyncValueView(
        value: inbox,
        onRetry: () => ref.invalidate(inboxProvider),
        data: (data) => data.items.isEmpty
            ? const EmptyState(icon: LucideIcons.bell, title: 'No notifications yet')
            : RefreshIndicator(
                onRefresh: () => ref.refresh(inboxProvider.future),
                child: ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                  itemCount: data.items.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (_, i) {
                    final item = data.items[i];
                    return BrandCard(
                      padding: const EdgeInsets.all(14),
                      color: item.read ? null : (context.isDark ? const Color(0xFF102544) : const Color(0xFFF0F7FF)),
                      onTap: () async {
                        if (!item.read) {
                          await ref.read(collectRepositoryProvider).markInboxRead([item.id]);
                          ref.invalidate(inboxProvider);
                        }
                        if (!context.mounted) return;
                        if (item.visitId != null) {
                          await context.push(Routes.visit(item.visitId!));
                        } else if (item.referralId != null) {
                          await context.push(Routes.referral(item.referralId!));
                        } else if (item.kind == 'referral_connected') {
                          await context.push(Routes.partnerLab);
                        }
                      },
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          IconTile(
                            icon: item.read ? LucideIcons.bell : LucideIcons.bellRing,
                            color: item.read ? context.colors.onSurfaceVariant : context.colors.primary,
                            size: 40,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        item.title,
                                        style: context.text.titleSmall?.copyWith(
                                          fontWeight: item.read ? FontWeight.w600 : FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    if (!item.read)
                                      Semantics(
                                        label: 'Unread',
                                        child: Container(
                                          width: 8,
                                          height: 8,
                                          decoration: BoxDecoration(
                                            color: context.colors.primary,
                                            shape: BoxShape.circle,
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  item.body,
                                  style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  formatDateTime(item.createdAt),
                                  style: context.text.labelSmall?.copyWith(color: context.colors.outline),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
      ),
    );
  }
}
