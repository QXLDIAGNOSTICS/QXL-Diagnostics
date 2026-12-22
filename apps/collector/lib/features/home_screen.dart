import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../data/models.dart';
import '../data/providers.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(sessionProvider).value;
    if (me == null) return const Scaffold(body: LoadingState());
    if (me.isCourier) return const _CourierHome();
    // Created here so a trip in progress resumes sharing after a restart.
    ref.watch(locationSharingProvider);
    return DefaultTabController(
      length: 3,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.light,
        child: Builder(
          builder: (context) {
            final tabs = DefaultTabController.of(context);
            return Scaffold(
              // Lists scroll underneath the floating glass dock.
              extendBody: true,
              body: Column(
                children: [
                  HeroHeader(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(
                          height: 44,
                          child: Align(
                            alignment: Alignment.centerLeft,
                            child: QxlWordmark(size: 36, subtitle: 'Collector', onDark: true),
                          ),
                        ),
                        const SizedBox(height: 18),
                        _Header(me: me),
                      ],
                    ),
                  ),
                  const SyncBanner(),
                  ListenableBuilder(
                    listenable: tabs,
                    builder: (context, _) => Padding(
                      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: Semantics(
                          header: true,
                          child: Text(
                            const ['Today’s visits', 'Upcoming visits', 'Past visits'][tabs.index],
                            style: context.text.titleLarge,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const Expanded(
                    child: TabBarView(children: [_JobList('today'), _JobList('upcoming'), _JobList('history')]),
                  ),
                ],
              ),
              bottomNavigationBar: ListenableBuilder(
                listenable: tabs,
                builder: (context, _) => FloatingBar(
                  child: GlassDock(
                    selectedIndex: tabs.index,
                    onSelected: (i) {
                      if (i < 3) {
                        tabs.animateTo(i);
                      } else if (i == 3) {
                        context.push('/handover');
                      } else {
                        context.push('/profile');
                      }
                    },
                    items: const [
                      GlassDockItem(icon: LucideIcons.sun, activeIcon: LucideIcons600.sun, label: 'Today'),
                      GlassDockItem(
                        icon: LucideIcons.calendarPlus,
                        activeIcon: LucideIcons600.calendarPlus,
                        label: 'Upcoming',
                      ),
                      GlassDockItem(icon: LucideIcons.history, activeIcon: LucideIcons600.history, label: 'History'),
                      GlassDockItem(
                        icon: LucideIcons.package,
                        activeIcon: LucideIcons600.package,
                        label: 'Specimens with me',
                      ),
                      GlassDockItem(
                        icon: LucideIcons.circleUserRound,
                        activeIcon: LucideIcons600.circleUserRound,
                        label: 'Profile',
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _Header extends ConsumerWidget {
  const _Header({required this.me});

  final CollectorMe me;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final hour = DateTime.now().hour;
    final greeting = hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening');
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '$greeting, ${me.name.split(' ').first}',
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.titleLarge?.copyWith(color: Colors.white),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${me.employeeCode} · ${titleCase(me.zone)} · ${me.shiftStart}–${me.shiftEnd}',
                    style: context.text.bodySmall?.copyWith(color: Colors.white.withValues(alpha: 0.75)),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            _DutySwitch(me: me),
          ],
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            _Stat(
              value: me.completedToday,
              label: 'Done',
              icon: LucideIcons.circleCheckBig,
              color: const Color(0xFF7FE0A8),
            ),
            const SizedBox(width: 8),
            _Stat(value: me.pendingToday, label: 'To go', icon: LucideIcons.clock, color: const Color(0xFF8AC4FF)),
            const SizedBox(width: 8),
            _Stat(
              value: me.unsuccessfulToday,
              label: 'Unsuccessful',
              icon: LucideIcons.octagonAlert,
              color: const Color(0xFFFFB4A8),
            ),
          ],
        ),
        if (me.tripsToday case final t? when t.any) ...[const SizedBox(height: 8), _TripsToday(totals: t)],
      ],
    );
  }
}

/// "12.4 km · 1 h 40 min spent · expected 1 h 10 min" for today's trips.
class _TripsToday extends StatelessWidget {
  const _TripsToday({required this.totals});

  final TripTotals totals;

  @override
  Widget build(BuildContext context) {
    final delta = (totals.spentMin - totals.expectedMin).round();
    final over = delta > 15 ? const Color(0xFFFFB4A8) : (delta > 5 ? const Color(0xFFFFD58A) : const Color(0xFF7FE0A8));
    final muted = Colors.white.withValues(alpha: 0.75);
    return GlassTile(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: Row(
        children: [
          const Icon(LucideIcons.route, size: 16, color: Color(0xFF8AC4FF)),
          const SizedBox(width: 8),
          Expanded(
            child: Text.rich(
              TextSpan(
                children: [
                  TextSpan(
                    text: '${totals.km.toStringAsFixed(1)} km',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                  ),
                  TextSpan(
                    text: '  ·  ${formatMinutes(totals.spentMin)}',
                    style: const TextStyle(color: Colors.white),
                  ),
                  TextSpan(
                    text: ' / expected ${formatMinutes(totals.expectedMin)}',
                    style: TextStyle(color: muted),
                  ),
                ],
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.bodySmall,
            ),
          ),
          // While a trip is on the road, its expected time is for the whole
          // trip, so the day's difference isn't meaningful yet.
          if (totals.spentMin > 0 && totals.running == 0)
            Text(
              '${delta >= 0 ? '+' : '−'}${formatMinutes(delta.abs().toDouble())}',
              style: context.text.labelMedium?.copyWith(color: over, fontWeight: FontWeight.w700),
            ),
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.value, required this.label, required this.icon, required this.color});

  final int value;
  final String label;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Semantics(
        label: '$value $label',
        excludeSemantics: true,
        child: GlassTile(
          padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text('$value', style: context.text.headlineSmall?.copyWith(color: Colors.white, height: 1.1)),
                  const Spacer(),
                  Icon(icon, size: 18, color: color),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: context.text.labelMedium?.copyWith(color: Colors.white.withValues(alpha: 0.75)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DutySwitch extends ConsumerStatefulWidget {
  const _DutySwitch({required this.me});

  final CollectorMe me;

  @override
  ConsumerState<_DutySwitch> createState() => _DutySwitchState();
}

class _DutySwitchState extends ConsumerState<_DutySwitch> {
  bool _busy = false;

  Future<void> _toggle(bool value) async {
    setState(() => _busy = true);
    try {
      await ref.read(repositoryProvider).setDuty(value);
      await ref.read(sessionProvider.notifier).refreshProfile();
    } catch (e) {
      if (mounted) showSnack(context, describeError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final on = widget.me.onDuty;
    return Semantics(
      toggled: on,
      button: true,
      label: 'Duty',
      value: on ? 'On duty' : 'Off duty',
      excludeSemantics: true,
      onTap: _busy ? null : () => _toggle(!on),
      child: Material(
        color: on ? const Color(0xFF16A34A).withValues(alpha: 0.22) : Colors.white.withValues(alpha: 0.12),
        shape: const StadiumBorder(),
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: _busy ? null : () => _toggle(!on),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 6, 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 8,
                  height: 8,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: on ? const Color(0xFF4ADE80) : Colors.white54,
                  ),
                ),
                const SizedBox(width: 8),
                Text(on ? 'On duty' : 'Off duty', style: context.text.labelLarge?.copyWith(color: Colors.white)),
                const SizedBox(width: 4),
                SizedBox(
                  height: 32,
                  child: FittedBox(
                    child: Switch(
                      value: on,
                      onChanged: _busy ? null : _toggle,
                      activeThumbColor: Colors.white,
                      activeTrackColor: const Color(0xFF16A34A),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Offline / pending-sync indicator shown across the app.
class SyncBanner extends ConsumerWidget {
  const SyncBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final queue = ref.watch(offlineQueueProvider);
    // Plain "you're offline" is the app-wide notice; this shows queued work.
    if (queue.pendingCount == 0 && queue.attentionCount == 0) return const SizedBox.shrink();
    final attention = queue.attentionCount;
    final (bg, fg, text) = attention > 0
        ? (context.colors.errorContainer, context.colors.onErrorContainer, '$attention action(s) need your attention')
        : !queue.online
        ? (
            context.status.warningContainer,
            context.colors.onSurface,
            'Offline — ${queue.pendingCount} action(s) waiting to sync',
          )
        : (context.status.infoContainer, context.colors.onSurface, 'Syncing ${queue.pendingCount} action(s)…');
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(Radii.md),
        child: InkWell(
          borderRadius: BorderRadius.circular(Radii.md),
          onTap: () => context.push('/sync'),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(
              children: [
                Icon(attention > 0 ? LucideIcons.circleAlert : LucideIcons.cloudOff, color: fg, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Semantics(
                    liveRegion: true,
                    child: Text(text, style: TextStyle(color: fg)),
                  ),
                ),
                Icon(LucideIcons.chevronRight, color: fg),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _JobList extends ConsumerWidget {
  const _JobList(this.scope);

  final String scope;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final jobs = ref.watch(jobsProvider(scope));
    // New assignments from dispatch show up without pulling down. History
    // doesn't change on its own, so it isn't polled.
    return Poller(
      interval: const Duration(seconds: 30),
      enabled: scope != 'history',
      onTick: () {
        ref.invalidate(jobsProvider(scope));
        unawaited(ref.read(sessionProvider.notifier).refreshProfile());
      },
      child: AsyncValueView<(List<JobSummary>, bool)>(
        value: jobs,
        loading: const SkeletonList(itemHeight: 110),
        onRetry: () => ref.invalidate(jobsProvider(scope)),
        data: (result) {
          final (list, cached) = result;
          return RefreshIndicator(
            onRefresh: () async {
              await ref.read(offlineQueueProvider).flush();
              ref.invalidate(jobsProvider(scope));
              await ref.read(sessionProvider.notifier).refreshProfile();
            },
            child: list.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      const SizedBox(height: 48),
                      switch (scope) {
                        'today' => const EmptyState(
                          icon: LucideIcons.calendarCheck,
                          title: 'No visits assigned today',
                          message: 'New assignments appear here. Pull down to refresh.',
                        ),
                        'upcoming' => const EmptyState(
                          icon: LucideIcons.calendarRange,
                          title: 'No upcoming visits',
                          message: 'Visits assigned for the coming days appear here.',
                        ),
                        _ => const EmptyState(
                          icon: LucideIcons.history,
                          title: 'No past visits yet',
                          message: 'Completed and closed visits appear here.',
                        ),
                      },
                    ],
                  )
                : ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.fromLTRB(16, 12, 16, context.bottomClearance),
                    itemCount: list.length + (cached ? 1 : 0),
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, i) {
                      if (cached && i == 0) {
                        return Text(
                          'Showing the last saved list (offline).',
                          style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                        );
                      }
                      return JobCard(job: list[i - (cached ? 1 : 0)]);
                    },
                  ),
          );
        },
      ),
    );
  }
}

class JobCard extends StatelessWidget {
  const JobCard({super.key, required this.job});

  final JobSummary job;

  @override
  Widget build(BuildContext context) {
    final j = job;
    return BrandCard(
      onTap: () => context.push('/jobs/${j.id}'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.fromLTRB(8, 5, 10, 5),
                decoration: BoxDecoration(
                  color: context.colors.primaryContainer,
                  borderRadius: BorderRadius.circular(Radii.pill),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(LucideIcons.clock, size: 16, color: context.colors.onPrimaryContainer),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        '${DateFormat('EEE d MMM').format(j.slotDate)} · ${j.slotLabel}',
                        style: context.text.labelLarge?.copyWith(color: context.colors.onPrimaryContainer),
                      ),
                    ),
                  ],
                ),
              ),
              StatusPill(label: jobStatusLabel(j.status), tone: jobTone(j.status)),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const IconTile(icon: LucideIcons.userRound, size: 40),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(j.patientName, style: context.text.titleMedium?.copyWith(fontSize: 17)),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(LucideIcons.mapPin, size: 16, color: context.colors.onSurfaceVariant),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            '${j.locality} · ${j.pincode}',
                            style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Icon(LucideIcons.chevronRight, color: context.colors.outline),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: context.colors.surfaceContainer,
              borderRadius: BorderRadius.circular(Radii.sm),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(LucideIcons.flaskConical, size: 16, color: context.colors.onSurfaceVariant),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    j.tests.join(', '),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.bodySmall,
                  ),
                ),
              ],
            ),
          ),
          if (j.isReferral || j.kind == 'recollection' || j.paymentMode == 'pay_on_visit' || j.isDelayed || j.lat == null) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                if (j.isReferral) Tag('Lab pickup', color: context.colors.primary, icon: LucideIcons.flaskConical),
                if (j.kind == 'recollection')
                  Tag('Recollection', color: context.colors.error, icon: LucideIcons.rotateCcw),
                // Only while the visit is still to be done; after collection it's settled.
                if (j.paymentMode == 'pay_on_visit' && j.isOpen)
                  Tag('Collect payment', color: context.colors.primary, icon: LucideIcons.wallet),
                if (j.isDelayed) Tag('Delayed', color: context.status.warning),
                if (j.lat == null) Tag('No map pin', color: context.colors.error, icon: LucideIcons.mapPinOff),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _CourierHome extends ConsumerWidget {
  const _CourierHome();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(sessionProvider).value;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        extendBody: true,
        bottomNavigationBar: FloatingBar(
          child: GlassDock(
            selectedIndex: 0,
            onSelected: (i) {
              if (i == 1) context.push('/profile');
            },
            items: const [
              GlassDockItem(icon: LucideIcons.truck, activeIcon: LucideIcons600.truck, label: 'Specimen runs'),
              GlassDockItem(
                icon: LucideIcons.circleUserRound,
                activeIcon: LucideIcons600.circleUserRound,
                label: 'Profile',
              ),
            ],
          ),
        ),
        body: Column(
          children: [
            HeroHeader(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Align(
                          alignment: Alignment.centerLeft,
                          child: QxlWordmark(size: 36, subtitle: 'Courier', onDark: true),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Text(
                    me == null ? 'Specimen runs' : 'Hello, ${me.name.split(' ').first}',
                    style: context.text.titleLarge?.copyWith(color: Colors.white),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Scan every tube to accept custody, then hand over at the lab.',
                    style: context.text.bodySmall?.copyWith(color: Colors.white.withValues(alpha: 0.75)),
                  ),
                ],
              ),
            ),
            const SyncBanner(),
            const Expanded(child: CourierManifests()),
          ],
        ),
      ),
    );
  }
}

/// Manifests waiting for this courier's scan, or in their custody.
class CourierManifests extends ConsumerWidget {
  const CourierManifests({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final me = ref.watch(sessionProvider).value;
    final manifests = ref.watch(courierManifestsProvider);
    return Poller(
      interval: const Duration(seconds: 30),
      onTick: () => ref.invalidate(courierManifestsProvider),
      child: AsyncValueView<List<Manifest>>(
        value: manifests,
        onRetry: () => ref.invalidate(courierManifestsProvider),
        data: (list) => RefreshIndicator(
          onRefresh: () => ref.refresh(courierManifestsProvider.future),
          child: list.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: const [
                    SizedBox(height: 48),
                    EmptyState(
                      icon: LucideIcons.truck,
                      title: 'No specimens to carry',
                      message: 'Pull down to refresh.',
                    ),
                  ],
                )
              : ListView.separated(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: EdgeInsets.fromLTRB(16, 16, 16, context.bottomClearance),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (_, i) {
                    final m = list[i];
                    final mine = m.status == 'in_transit' && m.custodianName == me?.name;
                    return BrandCard(
                      padding: const EdgeInsets.all(14),
                      onTap: () => context.push('/manifests/${m.id}', extra: m),
                      child: Row(
                        children: [
                          IconTile(icon: mine ? LucideIcons.truck : LucideIcons.scanLine, size: 44),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(m.reference, style: context.text.titleSmall),
                                const SizedBox(height: 2),
                                Text(
                                  '${m.specimens.length} specimen(s) · ${mine ? 'with you' : 'waiting for your scan'}'
                                  '${m.destinationName != null ? ' · to ${m.destinationName}' : ''}',
                                  style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                                ),
                              ],
                            ),
                          ),
                          Icon(LucideIcons.chevronRight, color: context.colors.outline),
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
