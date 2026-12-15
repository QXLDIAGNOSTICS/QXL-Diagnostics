import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/catalog.dart';
import '../../data/models/collect.dart';
import '../../data/models/referral.dart';
import '../../data/providers.dart';
import '../../routing/router.dart';
import '../cart/cart_controller.dart';
import 'referral_providers.dart';

const _bookingDays = 14;

String _newIdempotencyKey() {
  final r = Random.secure();
  return List.generate(32, (_) => r.nextInt(16).toRadixString(16)).join();
}

String _itemsKey(List<CartItem> items) => items.map((i) => '${i.kind.name}:${i.id}').join(',');

/// Lab-rate prices for a set of items, keyed by [_itemsKey].
final _quoteProvider = FutureProvider.autoDispose.family<ReferralQuote, String>((ref, key) {
  final items = [
    for (final part in key.split(','))
      (kind: part.substring(0, part.indexOf(':')), id: part.substring(part.indexOf(':') + 1)),
  ];
  return ref.watch(referralRepositoryProvider).quote(items);
});

final _pickupSlotsProvider = FutureProvider.autoDispose.family<List<VisitSlot>, String>(
  (ref, day) => ref.watch(referralRepositoryProvider).pickupSlots(DateTime.parse(day)),
);

/// A partner lab refers one patient: details, tests, and how the samples
/// reach QXL (QXL picks up at the lab, or the lab sends them).
class NewReferralScreen extends ConsumerStatefulWidget {
  const NewReferralScreen({super.key});

  @override
  ConsumerState<NewReferralScreen> createState() => _NewReferralScreenState();
}

class _NewReferralScreenState extends ConsumerState<NewReferralScreen> {
  final String _idempotencyKey = _newIdempotencyKey();
  late final List<DateTime> _days = List.generate(_bookingDays, (i) {
    final now = DateTime.now();
    return DateTime(now.year, now.month, now.day + i);
  });

  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _labRef = TextEditingController();
  final _notes = TextEditingController();
  DateTime? _dob;
  String? _gender;

  final List<CartItem> _items = [];
  String _mode = 'pickup';
  late DateTime _day = _days.first;
  VisitSlot? _slot;
  bool _consent = false;
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _labRef.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _dob ?? DateTime(now.year - 30, now.month, now.day),
      firstDate: DateTime(now.year - 120),
      lastDate: now,
      helpText: 'Patient’s date of birth',
    );
    if (picked != null) setState(() => _dob = picked);
  }

  Future<void> _addTests() async {
    final picked = await showModalBottomSheet<List<CartItem>>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => _TestPickerSheet(initial: _items),
    );
    if (picked != null) {
      setState(() {
        _items
          ..clear()
          ..addAll(picked);
      });
    }
  }

  String? _validate() {
    if (_name.text.trim().length < 2) return 'Enter the patient’s full name.';
    if (!RegExp(r'^[6-9]\d{9}$').hasMatch(_phone.text.trim())) return 'Enter the patient’s 10-digit mobile number.';
    if (_items.isEmpty) return 'Add at least one test.';
    if (_mode == 'pickup' && _slot == null) return 'Choose a pickup time.';
    if (!_consent) return 'Confirm the patient has agreed to QXL testing their sample.';
    return null;
  }

  Future<void> _submit() async {
    final problem = _validate();
    if (problem != null) {
      setState(() => _error = problem);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final created = await ref
          .read(referralRepositoryProvider)
          .createOrder(
            idempotencyKey: _idempotencyKey,
            body: {
              'patient': {
                'name': _name.text.trim(),
                'phone': _phone.text.trim(),
                'date_of_birth': _dob == null ? null : isoDate(_dob!),
                'gender': _gender,
                'lab_patient_ref': _labRef.text.trim().isEmpty ? null : _labRef.text.trim(),
              },
              'items': [
                for (final i in _items) {'kind': i.kind.name, 'id': i.id},
              ],
              'mode': _mode,
              'slot_date': isoDate(_day),
              'slot_label': _mode == 'pickup' ? _slot?.label : null,
              'consent_accepted': true,
              'notes': _notes.text.trim().isEmpty ? null : _notes.text.trim(),
            },
          );
      refreshReferralData(ref);
      if (!mounted) return;
      showSnack(context, 'Referral sent to QXL', tone: SnackTone.success);
      context.pushReplacement(Routes.referral(created.visit.id));
    } catch (e) {
      if (mounted) setState(() => _error = describeError(e));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lab = ref.watch(referralConnectionProvider).value?.lab;
    final quote = _items.isEmpty ? null : ref.watch(_quoteProvider(_itemsKey(_items)));
    return Scaffold(
      appBar: AppBar(title: const Text('Refer a patient')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: [
          FormSectionCard(
            title: 'Patient',
            icon: LucideIcons.userRound,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(labelText: 'Full name'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)],
                  decoration: const InputDecoration(labelText: 'Mobile number', prefixText: '+91 '),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(alignment: Alignment.centerLeft, minimumSize: const Size(0, 52)),
                  onPressed: _pickDob,
                  icon: const Icon(LucideIcons.cake),
                  label: Text(_dob == null ? 'Date of birth (optional)' : 'Born ${formatDate(_dob!)}'),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final g in const ['male', 'female', 'other'])
                      ChoiceChip(
                        label: Text(titleCase(g)),
                        selected: _gender == g,
                        onSelected: (on) => setState(() => _gender = on ? g : null),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _labRef,
                  textInputAction: TextInputAction.done,
                  decoration: const InputDecoration(
                    labelText: 'Your lab’s patient ID (optional)',
                    helperText: 'Shown on reports so you can match them to your records.',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          FormSectionCard(
            title: 'Tests',
            icon: LucideIcons.flaskConical,
            trailing: _items.isEmpty
                ? null
                : TextButton.icon(
                    onPressed: _addTests,
                    icon: const Icon(LucideIcons.plus, size: 18),
                    label: const Text('Add tests'),
                  ),
            child: _items.isEmpty
                ? OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                    onPressed: _addTests,
                    icon: const Icon(LucideIcons.plus),
                    label: const Text('Add tests or packages'),
                  )
                : Column(
                    children: [
                      for (final i in _items)
                        _ItemRow(
                          item: i,
                          labPaise: quote?.value?.labPaiseFor(i.id),
                          onRemove: () => setState(() => _items.remove(i)),
                        ),
                    ],
                  ),
          ),
          const SizedBox(height: 12),
          FormSectionCard(
            title: 'How the samples reach QXL',
            icon: LucideIcons.truck,
            child: Column(
              children: [
                _ModeOption(
                  icon: LucideIcons.bike,
                  title: 'QXL picks up',
                  body: 'A QXL collector comes to ${lab?.name ?? 'your lab'} at the time you choose.',
                  selected: _mode == 'pickup',
                  onTap: () => setState(() => _mode = 'pickup'),
                ),
                const SizedBox(height: 8),
                _ModeOption(
                  icon: LucideIcons.packageOpen,
                  title: 'We’ll send them',
                  body: 'Your lab labels the tubes and sends them to the QXL lab.',
                  selected: _mode == 'dropoff',
                  onTap: () => setState(() {
                    _mode = 'dropoff';
                    _slot = null;
                  }),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          FormSectionCard(
            title: _mode == 'pickup' ? 'Pickup date and time' : 'When you’ll send them',
            icon: LucideIcons.calendar,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  height: 76,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _days.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (_, i) {
                      final d = _days[i];
                      return DayPill(
                        day: d,
                        isToday: i == 0,
                        selected: d == _day,
                        onTap: () => setState(() {
                          _day = d;
                          _slot = null;
                        }),
                      );
                    },
                  ),
                ),
                if (_mode == 'pickup') ...[const SizedBox(height: 12), _slots(context)],
              ],
            ),
          ),
          const SizedBox(height: 12),
          FormSectionCard(
            title: 'Notes for QXL',
            icon: LucideIcons.notebookPen,
            child: TextField(
              controller: _notes,
              maxLines: 3,
              maxLength: 1000,
              decoration: const InputDecoration(hintText: 'Clinical notes, fasting status, or pickup instructions'),
            ),
          ),
          const SizedBox(height: 12),
          BrandCard(
            padding: const EdgeInsets.fromLTRB(4, 4, 12, 4),
            child: CheckboxListTile(
              value: _consent,
              onChanged: (v) => setState(() => _consent = v ?? false),
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(
                'The patient has agreed to QXL testing their sample and using their details to deliver this service.',
                style: context.text.bodyMedium,
              ),
            ),
          ),
          if (_error != null) ...[const SizedBox(height: 12), FormErrorText(_error!)],
        ],
      ),
      bottomNavigationBar: BottomActionBar(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_items.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _TotalLine(quote: quote, labName: lab?.name),
              ),
            GradientButton(
              label: 'Send referral',
              icon: LucideIcons.send,
              busy: _submitting,
              onPressed: _submitting ? null : _submit,
            ),
          ],
        ),
      ),
    );
  }

  Widget _slots(BuildContext context) {
    final slots = ref.watch(_pickupSlotsProvider(isoDate(_day)));
    return slots.when(
      loading: () => const Shimmer(
        child: Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [SkeletonBox(width: 150, height: 40, radius: 20), SkeletonBox(width: 150, height: 40, radius: 20)],
        ),
      ),
      error: (e, _) =>
          ErrorState(error: e, compact: true, onRetry: () => ref.invalidate(_pickupSlotsProvider(isoDate(_day)))),
      data: (list) => list.isEmpty
          ? Text(
              'No pickup times on this day. Try another date, or choose “We’ll send them”.',
              style: context.text.bodyMedium,
            )
          : Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final s in list)
                  ChoiceChip(
                    label: SlotChipLabel(
                      label: s.label,
                      hint: s.available
                          ? null
                          : switch (s.reason) {
                              'past' => 'Passed',
                              'full' => 'Full',
                              'closed' => 'Closed',
                              _ => 'Unavailable',
                            },
                    ),
                    selected: _slot?.label == s.label,
                    onSelected: s.available ? (_) => setState(() => _slot = s) : null,
                  ),
              ],
            ),
    );
  }
}

class _TotalLine extends StatelessWidget {
  const _TotalLine({required this.quote, required this.labName});

  final AsyncValue<ReferralQuote>? quote;
  final String? labName;

  @override
  Widget build(BuildContext context) {
    final q = quote;
    if (q == null) return const SizedBox.shrink();
    if (q.hasError && !q.hasValue) {
      return Text(describeError(q.error!), style: TextStyle(color: context.colors.error));
    }
    final value = q.value;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Text(
            'Billed to ${labName ?? 'your lab'} monthly',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
          ),
        ),
        if (value == null)
          const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
        else ...[
          if (value.cataloguePaise > value.totalPaise) ...[
            Text(
              formatPaise(value.cataloguePaise),
              style: context.text.bodySmall?.copyWith(
                decoration: TextDecoration.lineThrough,
                color: context.colors.onSurfaceVariant,
              ),
            ),
            const SizedBox(width: 6),
          ],
          Text(formatPaise(value.totalPaise), style: context.text.titleMedium),
        ],
      ],
    );
  }
}

class _ItemRow extends StatelessWidget {
  const _ItemRow({required this.item, required this.labPaise, required this.onRemove});

  final CartItem item;
  final int? labPaise;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final catalogue = item.priceRupees * 100;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(
            item.kind == CatalogKind.package ? LucideIcons.package : LucideIcons.testTube,
            size: 20,
            color: context.colors.onSurfaceVariant,
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(item.name, style: context.text.bodyMedium)),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(formatPaise(labPaise ?? catalogue), style: context.text.labelLarge),
              if (labPaise != null && labPaise! < catalogue)
                Text(
                  formatPaise(catalogue),
                  style: context.text.labelSmall?.copyWith(
                    decoration: TextDecoration.lineThrough,
                    color: context.colors.onSurfaceVariant,
                  ),
                ),
            ],
          ),
          IconButton(tooltip: 'Remove ${item.name}', icon: const Icon(LucideIcons.x, size: 18), onPressed: onRemove),
        ],
      ),
    );
  }
}

class _ModeOption extends StatelessWidget {
  const _ModeOption({
    required this.icon,
    required this.title,
    required this.body,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String body;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    return Semantics(
      selected: selected,
      button: true,
      child: Material(
        color: selected ? primary.withValues(alpha: context.isDark ? 0.18 : 0.08) : Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(Radii.lg),
          side: BorderSide(color: selected ? primary : context.colors.outlineVariant, width: selected ? 1.6 : 1),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(Radii.lg),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(icon, color: selected ? primary : context.colors.onSurfaceVariant),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: context.text.titleSmall),
                      const SizedBox(height: 2),
                      Text(body, style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant)),
                    ],
                  ),
                ),
                Icon(
                  selected ? LucideIcons.circleCheck : LucideIcons.circle,
                  color: selected ? primary : context.colors.outline,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Search the catalogue and tick several tests or packages at once.
class _TestPickerSheet extends ConsumerStatefulWidget {
  const _TestPickerSheet({required this.initial});

  final List<CartItem> initial;

  @override
  ConsumerState<_TestPickerSheet> createState() => _TestPickerSheetState();
}

class _TestPickerSheetState extends ConsumerState<_TestPickerSheet> {
  late final List<CartItem> _picked = [...widget.initial];
  String _query = '';

  bool _isPicked(String id) => _picked.any((i) => i.id == id);

  void _toggle(CartItem item) {
    setState(() {
      if (_isPicked(item.id)) {
        _picked.removeWhere((i) => i.id == item.id);
      } else if (_picked.length < 20) {
        _picked.add(item);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final tests = ref.watch(allTestsProvider);
    final packages = ref.watch(allPackagesProvider);
    final q = _query.toLowerCase();
    bool matches(String name) => q.isEmpty || name.toLowerCase().contains(q);

    final options = <CartItem>[
      ...?packages.value?.where((p) => p.isBookableOnline && p.homeCollectionAvailable && matches(p.name)).map(CartItem.fromPackage),
      ...?tests.value
          ?.where((t) => t.isBookableOnline && t.homeCollectionAvailable && matches(t.name))
          .map(CartItem.fromTest),
    ];
    final loading = (tests.isLoading && !tests.hasValue) || (packages.isLoading && !packages.hasValue);
    final error = tests.error ?? packages.error;

    return SizedBox(
      height: MediaQuery.sizeOf(context).height * 0.85,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: TextField(
              autofocus: true,
              onChanged: (v) => setState(() => _query = v.trim()),
              textInputAction: TextInputAction.search,
              decoration: const InputDecoration(
                hintText: 'Search tests and packages',
                prefixIcon: Icon(LucideIcons.search),
              ),
            ),
          ),
          Expanded(
            child: loading
                ? const SkeletonList(itemHeight: 56)
                : error != null && options.isEmpty
                ? ErrorState(
                    error: error,
                    onRetry: () {
                      ref.invalidate(allTestsProvider);
                      ref.invalidate(allPackagesProvider);
                    },
                  )
                : options.isEmpty
                ? EmptyState(icon: LucideIcons.searchX, title: 'Nothing matches “$_query”')
                : Material(
                    type: MaterialType.transparency,
                    child: ListView.builder(
                      itemCount: options.length,
                      itemBuilder: (_, i) {
                        final o = options[i];
                        return CheckboxListTile(
                          value: _isPicked(o.id),
                          onChanged: (_) => _toggle(o),
                          secondary: Icon(
                            o.kind == CatalogKind.package ? LucideIcons.package : LucideIcons.testTube,
                            color: context.colors.onSurfaceVariant,
                          ),
                          title: Text(o.name),
                          subtitle: Text(
                            '${o.kind == CatalogKind.package ? 'Package' : 'Test'} · ${formatRupees(o.priceRupees)}',
                          ),
                        );
                      },
                    ),
                  ),
          ),
          BottomActionBar(
            child: FilledButton(
              style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
              onPressed: () => Navigator.pop(context, _picked),
              child: Text(_picked.isEmpty ? 'Done' : 'Add ${_picked.length} ${_picked.length == 1 ? 'item' : 'items'}'),
            ),
          ),
        ],
      ),
    );
  }
}

/// Used by the order screen for its date line.
String referralWhen(ReferralDetail d) {
  final day = DateFormat('EEE, d MMM').format(d.visit.slotDate);
  return d.isPickup ? '$day · ${d.visit.slotLabel}' : 'Sending on $day';
}
