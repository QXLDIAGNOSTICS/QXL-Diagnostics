import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/providers.dart';
import '../../routing/router.dart';
import '../auth/auth_controller.dart';

final _deletionCheckProvider = FutureProvider.autoDispose((ref) => ref.watch(authRepositoryProvider).deletionCheck());

/// Deletes the patient's own account: explains what goes and what the lab
/// must keep, lists anything that blocks it (a home collection still to
/// happen), then confirms with a one-time code sent to the phone.
class DeleteAccountScreen extends ConsumerStatefulWidget {
  const DeleteAccountScreen({super.key});

  @override
  ConsumerState<DeleteAccountScreen> createState() => _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends ConsumerState<DeleteAccountScreen> {
  final _code = TextEditingController();
  final _codeFocus = FocusNode();
  String? _challengeId;
  String? _sentTo;
  bool _busy = false;
  String? _error;
  int _resendIn = 0;
  Timer? _ticker;

  @override
  void dispose() {
    _ticker?.cancel();
    _code.dispose();
    _codeFocus.dispose();
    super.dispose();
  }

  Future<void> _sendCode() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final sent = await ref.read(authRepositoryProvider).startDeletion();
      if (!mounted) return;
      setState(() {
        _challengeId = sent.challengeId;
        _sentTo = sent.emailSentTo == null ? sent.sentTo : '${sent.sentTo} and ${sent.emailSentTo}';
        _code.clear();
        _resendIn = 30;
      });
      _ticker?.cancel();
      _ticker = Timer.periodic(const Duration(seconds: 1), (t) {
        if (!mounted || _resendIn <= 1) {
          t.cancel();
          if (mounted) setState(() => _resendIn = 0);
          return;
        }
        setState(() => _resendIn--);
      });
      _codeFocus.requestFocus();
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = describeError(e));
      // Something changed (e.g. a home visit was booked meanwhile).
      ref.invalidate(_deletionCheckProvider);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _confirm() async {
    final id = _challengeId;
    final code = _code.text.trim();
    if (id == null || code.length < 4) return;
    final sure = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        icon: Icon(LucideIcons.triangleAlert, color: context.colors.error),
        title: const Text('Delete your account?'),
        content: const Text('This can’t be undone. You’ll be signed out on every device.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Keep account')),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: context.colors.error,
              foregroundColor: context.colors.onError,
            ),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete account'),
          ),
        ],
      ),
    );
    if (sure != true || !mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(authRepositoryProvider).confirmDeletion(challengeId: id, code: code);
      await ref.read(authControllerProvider.notifier).accountDeleted();
      if (!mounted) return;
      unawaited(HapticFeedback.mediumImpact());
      context.go(Routes.home);
      showSnack(context, 'Your account was deleted', tone: SnackTone.success);
    } catch (e) {
      if (mounted) setState(() => _error = describeError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).value;
    final check = ref.watch(_deletionCheckProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Delete account')),
      body: user == null
          ? const EmptyState(
              icon: LucideIcons.userRound,
              title: 'You’re signed out',
              message: 'Sign in to manage your account.',
            )
          : ListView(
              padding: EdgeInsets.fromLTRB(16, 8, 16, 24 + MediaQuery.paddingOf(context).bottom),
              children: [
                _Notice(
                  icon: LucideIcons.trash2,
                  color: context.colors.error,
                  title: 'Deleting your account is permanent',
                  body: 'You’ll be signed out on every device, and this can’t be undone.',
                ),
                const SizedBox(height: 16),
                const _Facts(
                  title: 'What gets deleted',
                  icon: LucideIcons.circleX,
                  items: [
                    'Your login and sign-ins on every device',
                    'Saved addresses and family members',
                    'Uploaded prescriptions and files',
                    'Assistant chats and notifications',
                  ],
                ),
                const SizedBox(height: 12),
                const _Facts(
                  title: 'What QXL keeps',
                  icon: LucideIcons.archive,
                  items: [
                    'Test bookings, reports and payment records, which a diagnostic lab must keep by law. '
                        'They’re no longer linked to a login.',
                  ],
                ),
                const SizedBox(height: 20),
                AsyncValueView<({bool canDelete, List<String> problems})>(
                  value: check,
                  loading: const Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(child: CircularProgressIndicator()),
                  ),
                  onRetry: () => ref.invalidate(_deletionCheckProvider),
                  data: (c) => c.canDelete ? _steps(context) : _blocked(context, c.problems),
                ),
              ],
            ),
    );
  }

  Widget _blocked(BuildContext context, List<String> problems) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _Notice(
          icon: LucideIcons.calendarClock,
          color: context.status.warning,
          title: 'Not just yet',
          body: problems.join('\n'),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: () => context.go(Routes.bookings),
          icon: const Icon(LucideIcons.calendarDays),
          label: const Text('Go to my bookings'),
        ),
        TextButton(onPressed: () => ref.invalidate(_deletionCheckProvider), child: const Text('Check again')),
      ],
    );
  }

  Widget _steps(BuildContext context) {
    final destructive = FilledButton.styleFrom(
      backgroundColor: context.colors.error,
      foregroundColor: context.colors.onError,
      minimumSize: const Size.fromHeight(52),
    );
    if (_challengeId == null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'We’ll send a code to your mobile number to make sure it’s you.',
            style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            style: destructive,
            onPressed: _busy ? null : _sendCode,
            icon: _busy
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(LucideIcons.send),
            label: const Text('Send code'),
          ),
          if (_error != null) ...[const SizedBox(height: 12), FormErrorText(_error)],
        ],
      );
    }
    return AutofillGroup(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Enter the code sent to $_sentTo.',
            style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _code,
            focusNode: _codeFocus,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.done,
            autofillHints: const [AutofillHints.oneTimeCode],
            inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(8)],
            textAlign: TextAlign.center,
            style: context.text.headlineSmall?.copyWith(letterSpacing: 8),
            decoration: const InputDecoration(labelText: 'One-time code', counterText: ''),
            onChanged: (_) => setState(() {}),
            onSubmitted: (_) => _confirm(),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            style: destructive,
            onPressed: _busy || _code.text.trim().length < 4 ? null : _confirm,
            icon: _busy
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(LucideIcons.trash2),
            label: const Text('Delete my account'),
          ),
          if (_error != null) ...[const SizedBox(height: 12), FormErrorText(_error)],
          const SizedBox(height: 4),
          TextButton(
            onPressed: _busy || _resendIn > 0 ? null : _sendCode,
            child: Text(_resendIn > 0 ? 'Send a new code in ${_resendIn}s' : 'Send a new code'),
          ),
          TextButton(onPressed: _busy ? null : () => context.pop(), child: const Text('Keep my account')),
        ],
      ),
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice({required this.icon, required this.color, required this.title, required this.body});

  final IconData icon;
  final Color color;
  final String title;
  final String body;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 22),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.text.titleSmall?.copyWith(color: color)),
                const SizedBox(height: 4),
                Text(body, style: context.text.bodyMedium),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Facts extends StatelessWidget {
  const _Facts({required this.title, required this.icon, required this.items});

  final String title;
  final IconData icon;
  final List<String> items;

  @override
  Widget build(BuildContext context) {
    return BrandCard(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: context.text.titleSmall),
          const SizedBox(height: 8),
          for (final item in items)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 3),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: Icon(icon, size: 16, color: context.colors.onSurfaceVariant),
                  ),
                  const SizedBox(width: 8),
                  Expanded(child: Text(item, style: context.text.bodyMedium)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
