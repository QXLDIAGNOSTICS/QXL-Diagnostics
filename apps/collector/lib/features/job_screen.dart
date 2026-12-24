import 'dart:async';

import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../data/job_actions.dart';
import '../data/models.dart';
import '../data/providers.dart';
import '../tracking/location_sharing.dart';
import 'home_screen.dart';
import 'scan_screen.dart';

const checklistLabels = {
  'labels_verified_with_patient': 'Labels checked with the patient’s name and DOB',
  'pressure_applied_bleeding_stopped': 'Pressure applied; bleeding stopped',
  'patient_feeling_well': 'Patient feeling well; aftercare advice given',
  'sharps_disposed_safely': 'Sharps and waste disposed safely',
  'samples_stored_correctly': 'Samples stored at the right temperature',
};

class JobScreen extends ConsumerStatefulWidget {
  const JobScreen({super.key, required this.id});

  final String id;

  @override
  ConsumerState<JobScreen> createState() => _JobScreenState();
}

class _JobScreenState extends ConsumerState<JobScreen> {
  JobDetail? _job;
  bool _busy = false;
  bool _sharingResumed = false;

  JobDetail? _current(AsyncValue<(JobDetail, bool)> value) => _job ?? value.value?.$1;

  /// Runs a field action. [onError] may claim an error (return true) to
  /// handle it itself instead of the generic dialog.
  Future<void> _act(
    Future<ActionOutcome> Function() action, {
    String? done,
    bool Function(Object error)? onError,
  }) async {
    setState(() => _busy = true);
    try {
      final outcome = await action();
      if (!mounted) return;
      setState(() => _job = outcome.job);
      ref.invalidate(jobsProvider('today'));
      ref.invalidate(jobsProvider('upcoming'));
      // Keeps the "done · to go" counters in the home header current.
      unawaited(ref.read(sessionProvider.notifier).refreshProfile());
      if (outcome.queued) {
        showSnack(context, 'Saved on this phone — it will sync when you’re back online.');
      } else if (done != null) {
        showSnack(context, done);
      }
    } catch (e) {
      if (onError != null && onError(e)) return;
      if (mounted) {
        unawaited(HapticFeedback.heavyImpact());
        await showDialog<void>(
          context: context,
          builder: (context) => AlertDialog(
            icon: Icon(LucideIcons.circleAlert, color: context.colors.error),
            title: const Text('Can’t do that yet'),
            content: Text(describeError(e)),
            actions: [FilledButton(onPressed: () => Navigator.pop(context), child: const Text('OK'))],
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// No location: explain, and offer to fix it (or carry on without).
  /// Returns true to carry on without a location fix.
  Future<bool> _locationProblem(LocationProblem problem) async {
    final choice = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        icon: Icon(LucideIcons.mapPinOff, color: context.status.warning),
        title: Text(problem.title),
        content: Text(problem.message),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, 'skip'), child: const Text('Continue without')),
          FilledButton(onPressed: () => Navigator.pop(context, 'fix'), child: Text(problem.action)),
        ],
      ),
    );
    if (choice == 'fix') {
      if (problem == LocationProblem.permissionDenied) {
        await Geolocator.requestPermission();
      } else {
        await LocationSharing.openSettingsFor(problem);
      }
      return false;
    }
    return choice == 'skip';
  }

  Future<void> _start(JobDetail job) async {
    final sharing = ref.read(locationSharingProvider);
    final (fix, problem) = await LocationSharing.prepare();
    if (!mounted) return;
    if (problem != null && !await _locationProblem(problem)) return;
    await _act(
      () => ref.read(jobActionsProvider).startJourney(job, lat: fix?.latitude, lng: fix?.longitude),
      done: 'Journey started',
    );
    if (_job?.status == 'en_route' && problem == null) {
      final ok = await sharing.start(job.id);
      if (!ok && mounted) showSnack(context, sharing.error ?? 'Location sharing is off.');
    }
  }

  Future<void> _arrive(JobDetail job, {String? reason, Position? knownFix}) async {
    // Use the live journey fix if it is recent; otherwise take a new one.
    final shared = ref.read(locationSharingProvider).lastPosition;
    final recent = shared != null && DateTime.now().difference(shared.timestamp).inSeconds < 30;
    Position? fix = knownFix ?? (recent ? shared : null);
    if (fix == null && reason == null) {
      final (fresh, problem) = await LocationSharing.prepare();
      if (!mounted) return;
      if (problem != null && !await _locationProblem(problem)) return;
      fix = fresh ?? shared;
    } else {
      fix ??= shared;
    }
    ApiException? outside;
    await _act(
      () => ref.read(jobActionsProvider).arrive(job, lat: fix?.latitude, lng: fix?.longitude, reason: reason),
      done: 'Arrival recorded',
      onError: (e) {
        if (e is ApiException && e.code == 'arrival_outside_fence') {
          outside = e;
          return true;
        }
        return false;
      },
    );
    if (outside != null) {
      if (!mounted) return;
      final why = await _askArrivalReason(job, outside!);
      if (why != null && mounted) await _arrive(job, reason: why, knownFix: fix);
      return;
    }
    // Sharing carries on at the door and on the way to the lab; the profile
    // refresh after each action tells it when the trip is over.
  }

  /// The server says we're outside the pin's fence (or have no GPS).
  Future<String?> _askArrivalReason(JobDetail job, ApiException error) {
    final detail = error.detail is Map ? asJson(error.detail) : const <String, dynamic>{};
    final distance = intOrNull(detail['distance_m']);
    final radius = intOrNull(detail['radius_m']) ?? job.arrivalRadiusM;
    return showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => _ArrivalReasonSheet(distanceM: distance, radiusM: radius, message: error.message),
    );
  }

  Future<void> _decline(JobDetail job) async {
    final reason = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => const _DeclineSheet(),
    );
    if (reason == null || !mounted) return;
    setState(() => _busy = true);
    try {
      await ref.read(repositoryProvider).declineJob(job.id, reason);
      ref.invalidate(jobsProvider('today'));
      ref.invalidate(jobsProvider('upcoming'));
      if (!mounted) return;
      showSnack(context, 'Sent back to dispatch. They’ll reassign it.');
      Navigator.of(context).maybePop();
    } catch (e) {
      if (mounted) showSnack(context, describeError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _call(JobDetail job) async {
    try {
      final (mode, phone) = await ref.read(repositoryProvider).callPatient(job.id);
      if (!mounted) return;
      if (mode == 'bridge') {
        showSnack(context, 'QXL is calling your phone now. Pick up to be connected to the patient.');
      } else if (phone != null) {
        await Launch.phone(context, phone);
      }
    } on ApiException catch (e) {
      // Offline: fall back to the number we have, if any.
      if (e.kind == ApiErrorKind.offline && job.patientPhone != null && mounted) {
        await Launch.phone(context, job.patientPhone!);
      } else if (mounted) {
        showSnack(context, e.message);
      }
    }
  }

  Future<void> _verify(JobDetail job) async {
    final result = await showModalBottomSheet<(bool, DateTime, String?)>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _IdentitySheet(patientName: job.patientName, needsCode: job.patientDob == null),
    );
    if (result == null) return;
    await _act(
      () => ref
          .read(jobActionsProvider)
          .verifyIdentity(job, nameConfirmed: result.$1, statedDob: result.$2, visitCode: result.$3),
      done: 'Identity verified',
    );
  }

  Future<void> _scan(JobDetail job, {String? recollectOf}) async {
    final code = await scanBarcode(context);
    if (code == null || !mounted) return;
    final details = await showModalBottomSheet<_SpecimenInput>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _SpecimenSheet(job: job, barcode: code),
    );
    if (details == null) return;
    await _act(
      () => ref
          .read(jobActionsProvider)
          .addSpecimen(
            job,
            barcode: code,
            containerType: details.container,
            bookingIds: details.bookingIds,
            volumeMl: details.volume,
            observations: details.observations,
            recollectOf: recollectOf,
          ),
      done: 'Label $code linked',
    );
  }

  Future<void> _void(JobDetail job, String barcode) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Void label $barcode?'),
        content: const Text('Use this only if the label was scanned by mistake. Discard that tube’s label.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Void label')),
        ],
      ),
    );
    if (ok == true) await _act(() => ref.read(jobActionsProvider).voidSpecimen(job, barcode, 'Scanned in error'));
  }

  Future<void> _complete(JobDetail job) async {
    final input = await Navigator.of(context)
        .push<_CompletionInput>(MaterialPageRoute(builder: (_) => _CompleteScreen(job: job), fullscreenDialog: true));
    if (input == null) return;
    await _act(
      () => ref
          .read(jobActionsProvider)
          .complete(
            job,
            outcome: input.outcome,
            reason: input.reason,
            checklist: input.checklist,
            paymentMode: input.paymentMode,
            paymentReference: input.paymentReference,
          ),
      done: 'Visit closed',
    );
  }

  Future<void> _unsuccessful(JobDetail job) async {
    final reason = await _pickReason(context, 'Why couldn’t the collection happen?', const [
      'Patient not available',
      'Patient declined',
      'Patient not fasting as required',
      'Unable to draw sample',
      'Address not found',
      'Unsafe to proceed',
    ]);
    if (reason == null) return;
    await _act(
      () => ref.read(jobActionsProvider).complete(job, outcome: 'unsuccessful', reason: reason),
      done: 'Recorded',
    );
  }

  Future<void> _issue(JobDetail job) async {
    final type = await showModalBottomSheet<String>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final (key, label, icon) in const [
              ('delay', 'Running late', LucideIcons.clock),
              ('address_issue', 'Address or map pin is wrong', LucideIcons.mapPinX),
              ('patient_unavailable', 'Patient not reachable', LucideIcons.phoneMissed),
              ('patient_unwell', 'Patient unwell', LucideIcons.thermometer),
              ('vehicle_issue', 'Vehicle problem', LucideIcons.bike),
              ('other', 'Something else', LucideIcons.flag),
            ])
              ListTile(
                leading: IconTile(icon: icon, size: 40),
                title: Text(label),
                trailing: Icon(LucideIcons.chevronRight, color: context.colors.outline),
                onTap: () => Navigator.pop(context, key),
              ),
          ],
        ),
      ),
    );
    if (type == null || !mounted) return;
    final note = TextEditingController();
    final eta = TextEditingController();
    final send = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Tell dispatch'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (type == 'delay')
              TextField(
                controller: eta,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Minutes late (approx.)'),
              ),
            TextField(
              controller: note,
              decoration: const InputDecoration(labelText: 'Details'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Send')),
        ],
      ),
    );
    if (send != true) return;
    await _act(
      () => ref
          .read(jobActionsProvider)
          .reportException(
            job,
            type: type,
            note: note.text.trim().isEmpty ? null : note.text.trim(),
            etaMinutes: int.tryParse(eta.text.trim()),
          ),
      done: 'Dispatch informed',
    );
  }

  /// Quiet background refresh; skipped while an action is in flight so it
  /// can't overwrite the action's result.
  Future<void> _poll() async {
    if (_busy) return;
    try {
      final (fresh, _) = await ref.refresh(jobProvider(widget.id).future);
      if (mounted && !_busy) setState(() => _job = fresh);
    } catch (_) {
      // Offline or a blip: keep showing what we have; the next tick retries.
    }
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(jobProvider(widget.id));
    final sharing = ref.watch(locationSharingProvider);
    final job = _current(value);
    if (job == null) {
      return Scaffold(
        appBar: AppBar(),
        body: AsyncValueView(
          value: value,
          onRetry: () => ref.invalidate(jobProvider(widget.id)),
          data: (_) => const SizedBox(),
        ),
      );
    }
    // Reopened mid-trip (app restarted or killed): resume sharing, unless
    // another trip is already being shared.
    if (job.shareLocation && !_sharingResumed) {
      _sharingResumed = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final sharing = ref.read(locationSharingProvider);
        if (mounted && !sharing.active) unawaited(sharing.ensure(job.id));
      });
    }
    final pendingSync = ref.watch(offlineQueueProvider).hasPendingFor(job.id);
    return Scaffold(
      appBar: AppBar(
        title: Text(job.reference),
        actions: [
          if (job.isOpen)
            IconButton(
              tooltip: 'Report an issue',
              onPressed: _busy ? null : () => _issue(job),
              icon: const Icon(LucideIcons.flag),
            ),
        ],
      ),
      body: Poller(
        interval: const Duration(seconds: 30),
        // Keeps the trip figures and any change made by dispatch current.
        enabled: job.isOpen || job.shareLocation,
        onTick: _poll,
        child: RefreshIndicator(
          onRefresh: () async {
            await ref.read(offlineQueueProvider).flush();
            setState(() => _job = null);
            ref.invalidate(jobProvider(widget.id));
          },
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              const SyncBanner(),
              const SizedBox(height: 4),
              BrandCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(LucideIcons.clock, size: 20, color: context.colors.primary),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            '${DateFormat('EEE d MMM').format(job.slotDate)} · ${job.slotLabel}',
                            style: context.text.titleMedium,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    StatusPill(label: jobStatusLabel(job.status), tone: jobTone(job.status)),
                    if (_jobStep(job.status) >= 0) ...[
                      const SizedBox(height: 16),
                      StepTracker(steps: _jobSteps, current: _jobStep(job.status)),
                    ],
                  ],
                ),
              ),
              if (pendingSync)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text('Changes on this job are waiting to sync.', style: context.text.bodySmall),
                ),
              if (job.kind == 'recollection')
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: MedicalNotice(
                    text:
                        'Recollection: the lab could not use the earlier sample'
                        '${job.recollect.isNotEmpty ? ' (${job.recollect.map((r) => '${r['container_type']}: ${r['reason'] ?? 'rejected'}').join(', ')})' : ''}. '
                        'Use NEW labels.',
                  ),
                ),
              if (job.isReferral) ...[const SizedBox(height: 12), _ReferralCard(job: job)],
              const SizedBox(height: 12),
              _PatientCard(job: job, onCall: () => _call(job)),
              const SizedBox(height: 12),
              ListenableBuilder(
                listenable: sharing,
                builder: (context, _) => Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _AddressCard(job: job, myPosition: sharing.activeJobId == job.id ? sharing.lastPosition : null),
                    if (job.shareLocation) _SharingLine(job: job, sharing: sharing),
                  ],
                ),
              ),
              if (job.trip case final trip? when trip.started) ...[const SizedBox(height: 12), _TripCard(trip: trip)],
              const SectionHeader(title: 'Tests & containers', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
              for (final r in job.requirements) _RequirementTile(req: r),
              if (job.notes != null) ...[const SizedBox(height: 8), MedicalNotice(text: 'Booking note: ${job.notes}')],
              if (job.status == 'arrived' || job.specimens.isNotEmpty) ...[
                const SectionHeader(title: 'Specimens', padding: EdgeInsets.fromLTRB(0, 20, 0, 8)),
                if (job.specimens.isEmpty)
                  Text('No labels scanned yet.', style: context.text.bodyMedium)
                else
                  for (final s in job.specimens)
                    Card(
                      margin: const EdgeInsets.only(bottom: 8),
                      child: ListTile(
                        leading: const IconTile(icon: LucideIcons.qrCode, size: 40),
                        title: Text(s.barcode),
                        subtitle: Text(
                          '${s.containerType} · ${s.bookingIds.length} test(s)${s.pendingSync ? ' · waiting to sync' : ''}',
                        ),
                        trailing: job.status == 'arrived' && !s.pendingSync
                            ? IconButton(
                                tooltip: 'Void label ${s.barcode}',
                                icon: const Icon(LucideIcons.trash2),
                                onPressed: _busy ? null : () => _void(job, s.barcode),
                              )
                            : null,
                      ),
                    ),
                if (job.status == 'arrived' && job.uncovered.isNotEmpty)
                  Text(
                    'Still needed: ${job.uncovered.map((r) => r.name).join(', ')}',
                    style: context.text.bodySmall?.copyWith(color: context.status.warning),
                  ),
              ],
              if (!job.isOpen) ...[
                const SizedBox(height: 16),
                MedicalNotice(
                  text: job.outcomeReason == null
                      ? 'This visit is closed (${jobStatusLabel(job.status)}).'
                      : 'Closed: ${job.outcomeReason}',
                ),
              ],
            ],
          ),
        ),
      ),
      bottomNavigationBar: job.isOpen && job.visitStatus != 'cancelled'
          ? BottomActionBar(child: _primaryActions(job))
          : null,
    );
  }

  Widget _primaryActions(JobDetail job) {
    Widget button(String label, IconData icon, VoidCallback onTap) =>
        GradientButton(label: label, icon: icon, busy: _busy, onPressed: onTap);
    final secondary = TextButton(
      onPressed: _busy ? null : () => _unsuccessful(job),
      child: const Text('Couldn’t collect'),
    );
    final decline = TextButton(onPressed: _busy ? null : () => _decline(job), child: const Text('Can’t take this job'));
    return switch (job.status) {
      'assigned' => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          button('Accept visit', LucideIcons.check, () => _act(() => ref.read(jobActionsProvider).acknowledge(job))),
          decline,
        ],
      ),
      'acknowledged' => Column(
        mainAxisSize: MainAxisSize.min,
        children: [button('Start journey', LucideIcons.navigation, () => _start(job)), decline],
      ),
      'en_route' => Column(
        mainAxisSize: MainAxisSize.min,
        children: [button('I have arrived', LucideIcons.doorOpen, () => _arrive(job)), secondary],
      ),
      'arrived' when job.needsIdentity => Column(
        mainAxisSize: MainAxisSize.min,
        children: [button('Verify patient identity', LucideIcons.idCard, () => _verify(job)), secondary],
      ),
      'arrived' => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _busy
                      ? null
                      : () => _scan(
                          job,
                          recollectOf: job.recollect.isNotEmpty ? job.recollect.first['barcode'] as String? : null,
                        ),
                  icon: const Icon(LucideIcons.scanLine),
                  label: const Text('Scan label'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: GradientButton(
                  label: 'Finish',
                  icon: LucideIcons.circleCheckBig,
                  busy: _busy,
                  onPressed: job.specimens.isEmpty ? null : () => _complete(job),
                ),
              ),
            ],
          ),
          secondary,
        ],
      ),
      _ => const SizedBox.shrink(),
    };
  }
}

Future<String?> _pickReason(BuildContext context, String title, List<String> options) async {
  final other = TextEditingController();
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    builder: (context) => SafeArea(
      child: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          children: [
            Text(title, style: context.text.titleLarge),
            const SizedBox(height: 12),
            Card(
              child: Column(
                children: [
                  for (var i = 0; i < options.length; i++) ...[
                    if (i > 0) const Divider(indent: 16, endIndent: 16),
                    ListTile(
                      shape: const RoundedRectangleBorder(),
                      title: Text(options[i]),
                      trailing: Icon(LucideIcons.chevronRight, color: context.colors.outline),
                      onTap: () => Navigator.pop(context, options[i]),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: other,
              decoration: const InputDecoration(labelText: 'Other reason'),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: () => other.text.trim().isEmpty ? null : Navigator.pop(context, other.text.trim()),
              child: const Text('Use this reason'),
            ),
          ],
        ),
      ),
    ),
  );
}

/// Pickup at a partner lab: who to ask for, and a direct line to the lab.
class _ReferralCard extends StatelessWidget {
  const _ReferralCard({required this.job});

  final JobDetail job;

  @override
  Widget build(BuildContext context) {
    final phone = job.referralLabPhone;
    return Card(
      color: context.colors.primaryContainer,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            const IconTile(icon: LucideIcons.flaskConical, size: 48),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Referral pickup', style: context.text.labelLarge?.copyWith(color: context.colors.primary)),
                  Text(job.referralLabName ?? 'Partner lab', style: context.text.titleMedium),
                  Text(
                    [
                      if (job.referralContact != null) 'Ask for ${job.referralContact}',
                      'Tubes are ready at the lab. No payment, no ID check.',
                    ].join(' · '),
                    style: context.text.bodySmall,
                  ),
                ],
              ),
            ),
            if (phone != null && job.isOpen)
              FrostIconButton(
                icon: LucideIcons.phone,
                tooltip: 'Call the lab',
                onPressed: () => Launch.phone(context, phone),
              ),
          ],
        ),
      ),
    );
  }
}

class _PatientCard extends StatelessWidget {
  const _PatientCard({required this.job, required this.onCall});

  final JobDetail job;
  final VoidCallback onCall;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            const IconTile(icon: LucideIcons.userRound, size: 48),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(job.patientName, style: context.text.titleMedium),
                  Text(
                    [
                      if (job.patientAge != null) '${job.patientAge} yrs',
                      if (job.patientGender != null) titleCase(job.patientGender!),
                      if (job.identityVerified) 'identity verified',
                      if (job.labPatientRef != null) 'lab ID ${job.labPatientRef}',
                    ].join(' · '),
                    style: context.text.bodySmall,
                  ),
                  if (job.amountDuePaise > 0)
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Tag(
                        'Collect ${formatPaise(job.amountDuePaise)} (cash or UPI)',
                        color: context.colors.primary,
                        icon: LucideIcons.wallet,
                      ),
                    ),
                ],
              ),
            ),
            if (job.canCall)
              FrostIconButton(
                icon: LucideIcons.phone,
                tooltip: job.maskedCalls ? 'Call patient (via QXL number)' : 'Call patient',
                onPressed: onCall,
              ),
          ],
        ),
      ),
    );
  }
}

class _AddressCard extends ConsumerWidget {
  const _AddressCard({required this.job, this.myPosition});

  final JobDetail job;
  final Position? myPosition;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final config = ref.watch(appConfigProvider);
    final pins = [
      if (job.hasPin) MapPin(point: LatLng(job.lat!, job.lng!), kind: MapPinKind.home, label: 'Patient location'),
      if (myPosition != null)
        MapPin(point: LatLng(myPosition!.latitude, myPosition!.longitude), kind: MapPinKind.collector, label: 'You'),
    ];
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (pins.isNotEmpty)
            SizedBox(
              height: 200,
              child: QxlMap(config: config, pins: pins, fitPins: pins.length > 1, zoom: 17),
            ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(job.addressLine, style: context.text.bodyLarge),
                if (job.addressInstructions != null) ...[
                  const SizedBox(height: 6),
                  Text('Directions: ${job.addressInstructions}', style: context.text.bodyMedium),
                ],
                if (!job.hasPin)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      'No map pin — call the patient if the address is unclear.',
                      style: TextStyle(color: context.colors.error),
                    ),
                  ),
                const SizedBox(height: 10),
                FilledButton.tonalIcon(
                  style: QxlButtons.tonal(context),
                  onPressed: () => Launch.directions(context, lat: job.lat, lng: job.lng, query: job.addressLine),
                  icon: const Icon(LucideIcons.navigation),
                  label: const Text('Navigate'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RequirementTile extends StatelessWidget {
  const _RequirementTile({required this.req});

  final Requirement req;

  @override
  Widget build(BuildContext context) {
    final lines = [
      if (req.containerType != null) 'Container: ${req.containerType}',
      if (req.sampleType != null) 'Sample: ${req.sampleType}',
      if (req.fastingRequired == true) 'Fasting required',
      if (req.preparation != null) req.preparation!,
      if (req.instructions != null) req.instructions!,
    ];
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: IconTile(icon: LucideIcons.testTube, color: _accent(context, req.containerType ?? req.name), size: 40),
        title: Text(req.name),
        subtitle: Text(lines.isEmpty ? 'Container not specified in catalogue — follow lab SOP.' : lines.join('\n')),
        isThreeLine: lines.length > 1,
      ),
    );
  }
}

class _IdentitySheet extends StatefulWidget {
  const _IdentitySheet({required this.patientName, required this.needsCode});

  final String patientName;

  /// No date of birth on file (an older website booking): the visit code
  /// is the check instead.
  final bool needsCode;

  @override
  State<_IdentitySheet> createState() => _IdentitySheetState();
}

class _IdentitySheetState extends State<_IdentitySheet> {
  bool _nameMatches = false;
  final _dob = TextEditingController();
  final _code = TextEditingController();
  String? _error;

  DateTime? _parseDob() {
    final parts = _dob.text.trim().split(RegExp(r'[/\-. ]'));
    if (parts.length != 3) return null;
    final d = int.tryParse(parts[0]), m = int.tryParse(parts[1]), y = int.tryParse(parts[2]);
    if (d == null || m == null || y == null || y < 1900) return null;
    final date = DateTime(y, m, d);
    return date.day == d && date.month == m ? date : null;
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          children: [
            Text('Verify the patient', style: context.text.titleLarge),
            const SizedBox(height: 6),
            const Text('Ask the patient to say their full name and date of birth. Don’t read them out yourself.'),
            if (widget.needsCode) ...[
              const SizedBox(height: 12),
              const MedicalNotice(
                text: 'This booking has no date of birth on file. Ask for the 4-digit visit code from their '
                    'booking confirmation or the QXL app.',
              ),
            ],
            const SizedBox(height: 12),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _nameMatches,
              onChanged: (v) => setState(() => _nameMatches = v ?? false),
              title: Text('The name they said matches: ${widget.patientName}'),
            ),
            TextField(
              controller: _dob,
              keyboardType: TextInputType.datetime,
              inputFormatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[0-9/]')),
                LengthLimitingTextInputFormatter(10),
              ],
              decoration: const InputDecoration(labelText: 'Date of birth they said', hintText: 'DD/MM/YYYY'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _code,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(4)],
              decoration: InputDecoration(
                labelText: widget.needsCode ? 'Visit code' : 'Visit code (optional)',
                helperText: widget.needsCode
                    ? 'Needed for this booking.'
                    : 'Ask for the 4-digit code in their QXL app if anything is unclear.',
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 8),
              Text(_error!, style: TextStyle(color: context.colors.error)),
            ],
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () {
                final dob = _parseDob();
                if (dob == null) {
                  setState(() => _error = 'Enter the date of birth as DD/MM/YYYY.');
                  return;
                }
                if (widget.needsCode && _code.text.trim().length != 4) {
                  setState(() => _error = 'Enter the 4-digit visit code the patient gives you.');
                  return;
                }
                Navigator.pop(context, (_nameMatches, dob, _code.text.trim().isEmpty ? null : _code.text.trim()));
              },
              child: const Text('Check identity'),
            ),
          ],
        ),
      ),
    );
  }
}

class _SpecimenInput {
  const _SpecimenInput(this.container, this.bookingIds, this.volume, this.observations);
  final String container;
  final List<String> bookingIds;
  final double? volume;
  final String? observations;
}

class _SpecimenSheet extends StatefulWidget {
  const _SpecimenSheet({required this.job, required this.barcode});

  final JobDetail job;
  final String barcode;

  @override
  State<_SpecimenSheet> createState() => _SpecimenSheetState();
}

class _SpecimenSheetState extends State<_SpecimenSheet> {
  late String _container;
  late final Set<String> _tests;
  final _volume = TextEditingController();
  final _notes = TextEditingController();

  @override
  void initState() {
    super.initState();
    final first = widget.job.uncovered.isNotEmpty ? widget.job.uncovered.first : null;
    final suggested = first?.containerType;
    _container = containerTypes.firstWhere(
      (c) => suggested != null && suggested.toLowerCase().contains(c.toLowerCase().split(' ').first),
      orElse: () => containerTypes.first,
    );
    // Preselect uncovered tests that need the same container.
    _tests = {
      for (final r in widget.job.uncovered)
        if (first == null || r.containerType == first.containerType) r.bookingId,
    };
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          children: [
            Text('Label ${widget.barcode}', style: context.text.titleLarge),
            const SizedBox(height: 4),
            Text(
              widget.job.isReferral
                  ? 'Stick this label on the lab\'s tube for ${widget.job.patientName}. Check the name on the tube first.'
                  : 'Stick this label on the tube in front of the patient before drawing.',
              style: context.text.bodySmall,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              isExpanded: true,
              initialValue: _container,
              decoration: const InputDecoration(labelText: 'Container'),
              items: [for (final c in containerTypes) DropdownMenuItem(value: c, child: Text(c))],
              onChanged: (v) => setState(() => _container = v ?? _container),
            ),
            const SizedBox(height: 8),
            Text('Tests in this tube', style: context.text.titleSmall),
            for (final r in widget.job.requirements)
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                value: _tests.contains(r.bookingId),
                onChanged: (v) => setState(() => v == true ? _tests.add(r.bookingId) : _tests.remove(r.bookingId)),
                title: Text(r.name),
                subtitle: r.containerType == null ? null : Text('Needs ${r.containerType}'),
              ),
            TextField(
              controller: _volume,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'Volume (ml, optional)'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _notes,
              decoration: const InputDecoration(labelText: 'Observations (optional)'),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _tests.isEmpty
                  ? null
                  : () => Navigator.pop(
                      context,
                      _SpecimenInput(
                        _container,
                        _tests.toList(),
                        double.tryParse(_volume.text.trim()),
                        _notes.text.trim().isEmpty ? null : _notes.text.trim(),
                      ),
                    ),
              child: const Text('Link label'),
            ),
          ],
        ),
      ),
    );
  }
}

class _CompletionInput {
  const _CompletionInput(this.outcome, this.reason, this.checklist, this.paymentMode, this.paymentReference);
  final String outcome;
  final String? reason;
  final Map<String, bool> checklist;
  final String? paymentMode;
  final String? paymentReference;
}

class _CompleteScreen extends StatefulWidget {
  const _CompleteScreen({required this.job});

  final JobDetail job;

  @override
  State<_CompleteScreen> createState() => _CompleteScreenState();
}

class _CompleteScreenState extends State<_CompleteScreen> {
  late String _outcome = widget.job.uncovered.isEmpty ? 'collected' : 'partially_collected';
  final _reason = TextEditingController();
  final _ref = TextEditingController();
  late final Map<String, bool> _checks = {for (final k in widget.job.checklistKeys) k: false};
  String? _payMode;

  bool get _ready =>
      _checks.values.every((v) => v) &&
      (_outcome == 'collected' || _reason.text.trim().isNotEmpty) &&
      (widget.job.amountDuePaise == 0 || (_payMode == 'cash' || (_payMode == 'upi' && _ref.text.trim().isNotEmpty)));

  @override
  Widget build(BuildContext context) {
    final job = widget.job;
    return Scaffold(
      appBar: AppBar(title: const Text('Finish collection')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          RadioGroup<String>(
            groupValue: _outcome,
            onChanged: (v) => setState(() => _outcome = v ?? _outcome),
            child: Column(
              children: [
                RadioListTile<String>(
                  value: 'collected',
                  enabled: job.uncovered.isEmpty,
                  title: const Text('All samples collected'),
                  subtitle: job.uncovered.isEmpty
                      ? null
                      : Text('Missing: ${job.uncovered.map((r) => r.name).join(', ')}'),
                ),
                const RadioListTile<String>(value: 'partially_collected', title: Text('Partly collected')),
              ],
            ),
          ),
          if (_outcome == 'partially_collected')
            TextField(
              controller: _reason,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(labelText: 'Why is it partial?'),
            ),
          if (_checks.isNotEmpty)
            const SectionHeader(title: 'Aftercare checklist', padding: EdgeInsets.fromLTRB(0, 20, 0, 4)),
          for (final key in _checks.keys)
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _checks[key],
              onChanged: (v) => setState(() => _checks[key] = v ?? false),
              title: Text(checklistLabels[key] ?? titleCase(key)),
            ),
          if (job.amountDuePaise > 0) ...[
            const SectionHeader(title: 'Payment', padding: EdgeInsets.fromLTRB(0, 20, 0, 4)),
            Text('Collect ${formatPaise(job.amountDuePaise)} from the patient.', style: context.text.titleMedium),
            RadioGroup<String>(
              groupValue: _payMode,
              onChanged: (v) => setState(() => _payMode = v),
              child: const Column(
                children: [
                  RadioListTile<String>(value: 'cash', title: Text('Cash received')),
                  RadioListTile<String>(value: 'upi', title: Text('UPI received')),
                ],
              ),
            ),
            if (_payMode == 'upi')
              TextField(
                controller: _ref,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(labelText: 'UPI transaction reference'),
              ),
          ],
        ],
      ),
      bottomNavigationBar: BottomActionBar(
        child: FilledButton(
          onPressed: _ready
              ? () => Navigator.pop(
                  context,
                  _CompletionInput(
                    _outcome,
                    _reason.text.trim().isEmpty ? null : _reason.text.trim(),
                    _checks,
                    _payMode,
                    _ref.text.trim().isEmpty ? null : _ref.text.trim(),
                  ),
                )
              : null,
          child: const Text('Close the visit'),
        ),
      ),
    );
  }
}

const _jobSteps = ['Assigned', 'Confirmed', 'On the way', 'Arrived', 'Collected'];

/// Position of a job status on [_jobSteps]; -1 hides the tracker.
int _jobStep(String status) => switch (status) {
  'assigned' => 0,
  'acknowledged' => 1,
  'en_route' => 2,
  'arrived' => 3,
  'collected' || 'partially_collected' => 4,
  _ => -1,
};

/// Readable tint of a category accent in both themes.
Color _accent(BuildContext context, String key) =>
    Color.lerp(Brand.accentFor(key), context.isDark ? Colors.white : Colors.black, context.isDark ? 0.3 : 0.25)!;

/// Choice list + "something else" field. Returns the chosen reason.
class _ReasonSheet extends StatefulWidget {
  const _ReasonSheet({
    required this.icon,
    required this.title,
    required this.message,
    required this.options,
    required this.action,
  });

  final IconData icon;
  final String title;
  final String message;
  final List<String> options;
  final String action;

  @override
  State<_ReasonSheet> createState() => _ReasonSheetState();
}

class _ReasonSheetState extends State<_ReasonSheet> {
  String? _picked;
  final _other = TextEditingController();

  @override
  void dispose() {
    _other.dispose();
    super.dispose();
  }

  String? get _reason {
    if (_picked == null) return null;
    if (_picked != 'other') return _picked;
    final text = _other.text.trim();
    return text.isEmpty ? null : text;
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconTile(icon: widget.icon, size: 44, color: context.status.warning),
              const SizedBox(width: 12),
              Expanded(child: Text(widget.title, style: context.text.titleMedium)),
            ],
          ),
          const SizedBox(height: 10),
          Text(widget.message, style: context.text.bodyMedium),
          const SizedBox(height: 12),
          RadioGroup<String>(
            groupValue: _picked,
            onChanged: (v) => setState(() => _picked = v),
            child: Column(
              children: [
                for (final o in widget.options)
                  RadioListTile<String>(value: o, title: Text(o), contentPadding: EdgeInsets.zero),
                const RadioListTile<String>(
                  value: 'other',
                  title: Text('Something else'),
                  contentPadding: EdgeInsets.zero,
                ),
              ],
            ),
          ),
          if (_picked == 'other')
            TextField(
              controller: _other,
              autofocus: true,
              maxLength: 300,
              decoration: const InputDecoration(labelText: 'Tell dispatch what happened'),
              onChanged: (_) => setState(() {}),
            ),
          const SizedBox(height: 8),
          GradientButton(
            label: widget.action,
            onPressed: _reason == null ? null : () => Navigator.pop(context, _reason),
          ),
        ],
      ),
    );
  }
}

class _ArrivalReasonSheet extends StatelessWidget {
  const _ArrivalReasonSheet({required this.distanceM, required this.radiusM, required this.message});

  final int? distanceM;
  final int radiusM;
  final String message;

  @override
  Widget build(BuildContext context) {
    final far = distanceM == null
        ? 'We can’t see your location'
        : 'You’re ${distanceM! >= 1000 ? '${(distanceM! / 1000).toStringAsFixed(1)} km' : '$distanceM m'} from the pin';
    return _ReasonSheet(
      icon: LucideIcons.mapPinOff,
      title: far,
      message: message,
      options: const [
        'GPS is inaccurate here',
        'Patient met me at a different spot',
        'The map pin is wrong; I’m at the address',
      ],
      action: 'Mark arrival and tell dispatch',
    );
  }
}

class _DeclineSheet extends StatelessWidget {
  const _DeclineSheet();

  @override
  Widget build(BuildContext context) {
    return const _ReasonSheet(
      icon: LucideIcons.undo2,
      title: 'Can’t take this job?',
      message: 'It goes back to dispatch to reassign. The patient isn’t told until a new collector is assigned.',
      options: ['I’m unwell', 'Vehicle problem', 'Clash with another visit', 'Too far from my area'],
      action: 'Send back to dispatch',
    );
  }
}

/// Whether this trip's location is reaching dispatch (and the patient).
class _SharingLine extends StatelessWidget {
  const _SharingLine({required this.job, required this.sharing});

  final JobDetail job;
  final LocationSharing sharing;

  @override
  Widget build(BuildContext context) {
    final mine = sharing.activeJobId == job.id;
    final problem = mine ? sharing.error : null;
    final (icon, color, text) = !mine
        ? (LucideIcons.mapPinOff, context.colors.onSurfaceVariant, 'Location isn’t being shared for this visit.')
        : problem != null
        ? (LucideIcons.mapPinOff, context.status.warning, problem)
        : job.status == 'en_route'
        ? (LucideIcons.mapPinned, context.status.success, 'Sharing your location with the patient and dispatch')
        : (
            LucideIcons.mapPinned,
            context.status.success,
            'Sharing your trip with dispatch until the samples are handed over',
          );
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Semantics(
        liveRegion: true,
        child: Row(
          children: [
            Icon(icon, color: color, size: 18),
            const SizedBox(width: 6),
            Expanded(child: Text(text, style: context.text.bodySmall)),
          ],
        ),
      ),
    );
  }
}

/// Distance and time for this visit against a normal day with traffic.
class _TripCard extends StatelessWidget {
  const _TripCard({required this.trip});

  final Trip trip;

  @override
  Widget build(BuildContext context) {
    final spent = trip.spentMin;
    // Mid-trip the expected time covers the whole trip, so a difference only
    // means something once it's done, or once a leg is running late.
    final delta = spent == null
        ? null
        : trip.done
        ? (spent - trip.expectedMin).round()
        : trip.late
        ? (trip.deltaMin ?? 0).round()
        : null;
    final tone = delta == null || delta <= 5
        ? context.status.success
        : delta <= 15
        ? context.status.warning
        : context.colors.error;
    return BrandCard(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(LucideIcons.route, size: 18, color: context.colors.primary),
              const SizedBox(width: 8),
              Expanded(child: Text('Trip', style: context.text.titleSmall)),
              Text('${trip.km.toStringAsFixed(1)} km', style: context.text.titleSmall),
            ],
          ),
          const SizedBox(height: 6),
          if (trip.stale)
            Text(
              'Open since ${trip.startedAt == null ? 'an earlier day' : DateFormat('d MMM, h:mm a').format(trip.startedAt!)}. '
              'Finish this visit, or tell dispatch so they can close it.',
              style: context.text.bodyMedium?.copyWith(color: context.colors.error),
            )
          else
            Text.rich(
              TextSpan(
                children: [
                  TextSpan(text: 'Spent ${spent == null ? '—' : formatMinutes(spent)}${trip.done ? '' : ' so far'}'),
                  TextSpan(
                    text: ' · expected ${formatMinutes(trip.expectedMin)}',
                    style: TextStyle(color: context.colors.onSurfaceVariant),
                  ),
                  if (delta != null)
                    TextSpan(
                      text: trip.done
                          ? '  ${delta >= 0 ? '+' : '−'}${formatMinutes(delta.abs().toDouble())}'
                          : '  running late',
                      style: TextStyle(color: tone, fontWeight: FontWeight.w700),
                    ),
                ],
              ),
              style: context.text.bodyMedium,
            ),
          const SizedBox(height: 8),
          for (final leg in trip.legs)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 2),
              child: Row(
                children: [
                  Icon(
                    leg.done ? LucideIcons.circleCheck : (leg.running ? LucideIcons.circleDot : LucideIcons.circle),
                    size: 14,
                    color: leg.done
                        ? context.status.success
                        : (leg.running ? context.colors.primary : context.colors.outline),
                  ),
                  const SizedBox(width: 8),
                  Expanded(child: Text(leg.label, style: context.text.bodySmall)),
                  Text(
                    '${leg.spentMin == null ? '—' : formatMinutes(leg.spentMin!)} / '
                    '${leg.expectedMin == null ? '—' : formatMinutes(leg.expectedMin!)}',
                    style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
