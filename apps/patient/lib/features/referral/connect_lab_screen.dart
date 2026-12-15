import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

import '../../data/models/referral.dart';
import '../../routing/router.dart';
import 'referral_providers.dart';

/// "Add Referral Lab": find the lab by name, enter the code QXL gave it,
/// and connect this account to it.
class ConnectLabScreen extends ConsumerStatefulWidget {
  const ConnectLabScreen({super.key});

  @override
  ConsumerState<ConnectLabScreen> createState() => _ConnectLabScreenState();
}

class _ConnectLabScreenState extends ConsumerState<ConnectLabScreen> {
  final _search = TextEditingController();
  final _code = TextEditingController();
  final _searchFocus = FocusNode();
  final _codeFocus = FocusNode();

  Timer? _debounce;
  CancelToken? _inFlight;
  String _lastQuery = '';
  bool _searching = false;
  Object? _searchError;
  List<ReferralLabMatch> _results = const [];

  ReferralLabMatch? _lab;
  bool _connecting = false;
  String? _error;
  ReferralConnection? _connected;

  @override
  void dispose() {
    _debounce?.cancel();
    _inFlight?.cancel();
    _search.dispose();
    _code.dispose();
    _searchFocus.dispose();
    _codeFocus.dispose();
    super.dispose();
  }

  void _onQuery(String value) {
    _debounce?.cancel();
    final q = value.trim();
    if (q.length < 2) {
      _inFlight?.cancel();
      setState(() {
        _lastQuery = q;
        _results = const [];
        _searching = false;
        _searchError = null;
      });
      return;
    }
    setState(() => _searching = true);
    _debounce = Timer(const Duration(milliseconds: 300), () => _run(q));
  }

  Future<void> _run(String q) async {
    _inFlight?.cancel();
    final token = _inFlight = CancelToken();
    try {
      final found = await ref.read(referralRepositoryProvider).searchLabs(q, cancelToken: token);
      if (!mounted || token.isCancelled) return;
      setState(() {
        _lastQuery = q;
        _results = found;
        _searching = false;
        _searchError = null;
      });
    } catch (e) {
      if (!mounted || token.isCancelled) return;
      setState(() {
        _lastQuery = q;
        _searching = false;
        _searchError = e;
      });
    }
  }

  void _pick(ReferralLabMatch lab) {
    setState(() {
      _lab = lab;
      _error = null;
    });
    _codeFocus.requestFocus();
  }

  void _changeLab() {
    setState(() {
      _lab = null;
      _code.clear();
      _error = null;
    });
    _searchFocus.requestFocus();
  }

  Future<void> _connect() async {
    final lab = _lab;
    final code = _code.text.trim();
    if (lab == null) {
      setState(() => _error = 'Choose your lab from the list first.');
      return;
    }
    if (code.length < 4) {
      setState(() => _error = 'Enter the Referral Lab Code QXL gave your lab.');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _connecting = true;
      _error = null;
    });
    try {
      final result = await ref.read(referralRepositoryProvider).connect(lab.id, code);
      // The confirmation stays on screen; the rest of the app learns about the
      // connection when the user moves on (see [_leave]).
      if (mounted) setState(() => _connected = result);
    } catch (e) {
      if (mounted) setState(() => _error = describeError(e));
    } finally {
      if (mounted) setState(() => _connecting = false);
    }
  }

  /// Leave the confirmation: refresh the connection so Account and the
  /// partner-lab page switch over, then go to [route] if given.
  void _leave([String? route]) {
    ref.invalidate(referralConnectionProvider);
    if (route != null) context.push(route);
  }

  @override
  Widget build(BuildContext context) {
    final connected = _connected;
    return PopScope(
      onPopInvokedWithResult: (didPop, _) {
        if (didPop && _connected != null) ref.invalidate(referralConnectionProvider);
      },
      child: Scaffold(
        appBar: AppBar(title: const Text('Add Referral Lab')),
        body: connected != null && connected.lab != null
            ? _ConnectedView(lab: connected.lab!, onRefer: () => _leave(Routes.referralNew), onOpen: _leave)
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                children: [
                  Text(
                    'Labs that refer patients to QXL can connect here with the code QXL gave them. '
                    'Once connected, you can send referrals and see your patients’ reports in this app.',
                    style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                  ),
                  const SizedBox(height: 16),
                  FormSectionCard(
                    title: 'Your lab',
                    icon: LucideIcons.building2,
                    child: _lab == null ? _searchBox(context) : _selectedLab(context, _lab!),
                  ),
                  const SizedBox(height: 12),
                  FormSectionCard(
                    title: 'Referral Lab Code',
                    icon: LucideIcons.keyRound,
                    child: TextField(
                      controller: _code,
                      focusNode: _codeFocus,
                      enabled: !_connecting,
                      textCapitalization: TextCapitalization.characters,
                      autocorrect: false,
                      enableSuggestions: false,
                      inputFormatters: [
                        FilteringTextInputFormatter.allow(RegExp('[A-Za-z0-9-]')),
                        LengthLimitingTextInputFormatter(16),
                        _UpperCase(),
                      ],
                      textInputAction: TextInputAction.done,
                      onSubmitted: (_) => _connect(),
                      style: context.text.titleMedium?.copyWith(letterSpacing: 1.5, fontWeight: FontWeight.w700),
                      decoration: const InputDecoration(
                        hintText: 'RL-XXXXXX',
                        helperText: 'Ask your lab admin or QXL for this code.',
                        prefixIcon: Icon(LucideIcons.hash),
                      ),
                    ),
                  ),
                  if (_error != null) ...[const SizedBox(height: 12), FormErrorText(_error!)],
                ],
              ),
        bottomNavigationBar: connected != null
            ? null
            : BottomActionBar(
                child: GradientButton(
                  label: 'Connect lab',
                  icon: LucideIcons.link,
                  busy: _connecting,
                  onPressed: _connecting ? null : _connect,
                ),
              ),
      ),
    );
  }

  Widget _searchBox(BuildContext context) {
    final q = _search.text.trim();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: _search,
          focusNode: _searchFocus,
          autofocus: true,
          textInputAction: TextInputAction.search,
          textCapitalization: TextCapitalization.words,
          onChanged: _onQuery,
          decoration: InputDecoration(
            hintText: 'Type your lab’s name',
            prefixIcon: const Icon(LucideIcons.search),
            suffixIcon: _searching
                ? const Padding(
                    padding: EdgeInsets.all(14),
                    child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
                  )
                : q.isEmpty
                ? null
                : IconButton(
                    tooltip: 'Clear',
                    icon: const Icon(LucideIcons.x),
                    onPressed: () {
                      _search.clear();
                      _onQuery('');
                    },
                  ),
          ),
        ),
        if (q.length < 2)
          Padding(
            padding: const EdgeInsets.only(top: 10, left: 4),
            child: Text('Type at least 2 letters to see matching labs.', style: context.text.bodySmall),
          )
        else if (_searchError != null && !_searching)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: ErrorState(error: _searchError!, compact: true, onRetry: () => _run(q)),
          )
        else if (!_searching && _lastQuery == q && _results.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 12, left: 4),
            child: Text(
              'No partner lab matches “$q”. Check the spelling, or ask QXL to onboard your lab.',
              style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
            ),
          )
        else if (_results.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Material(
              type: MaterialType.transparency,
              child: Column(
                children: [
                  for (var i = 0; i < _results.length; i++) ...[
                    if (i > 0) const Divider(height: 1, indent: 56),
                    ListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                      leading: const IconTile(icon: LucideIcons.flaskConical, size: 40),
                      title: _Highlight(text: _results[i].name, query: q),
                      subtitle: _results[i].place.isEmpty ? null : Text(_results[i].place),
                      trailing: Icon(LucideIcons.chevronRight, color: context.colors.outline),
                      onTap: () => _pick(_results[i]),
                    ),
                  ],
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _selectedLab(BuildContext context, ReferralLabMatch lab) {
    return Row(
      children: [
        IconTile(icon: LucideIcons.flaskConical, color: context.status.success, size: 44),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(lab.name, style: context.text.titleSmall),
              if (lab.place.isNotEmpty)
                Text(lab.place, style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant)),
            ],
          ),
        ),
        TextButton(onPressed: _connecting ? null : _changeLab, child: const Text('Change')),
      ],
    );
  }
}

class _ConnectedView extends StatelessWidget {
  const _ConnectedView({required this.lab, required this.onRefer, required this.onOpen});

  final ReferralLab lab;
  final VoidCallback onRefer;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 48, 24, 24),
      children: [
        Center(
          child: Container(
            width: 96,
            height: 96,
            decoration: BoxDecoration(shape: BoxShape.circle, color: context.status.successContainer),
            child: Icon(LucideIcons.badgeCheck, size: 52, color: context.status.success),
          ),
        ),
        const SizedBox(height: 20),
        Text('Connected to Partner Lab', textAlign: TextAlign.center, style: context.text.headlineSmall),
        const SizedBox(height: 8),
        Text(lab.name, textAlign: TextAlign.center, style: context.text.titleMedium),
        if (lab.address.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              lab.address,
              textAlign: TextAlign.center,
              style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
            ),
          ),
        const SizedBox(height: 16),
        Text(
          'You can now refer patients to QXL. Tests are charged at your lab’s rate'
          '${lab.discountPercent > 0 ? ' (${lab.discountLabel} off)' : ''} and billed to the lab each month. '
          'Reports appear in this app as soon as QXL releases them.',
          textAlign: TextAlign.center,
          style: context.text.bodyMedium,
        ),
        const SizedBox(height: 28),
        GradientButton(label: 'Refer a patient', icon: LucideIcons.userPlus, onPressed: onRefer),
        const SizedBox(height: 8),
        TextButton(onPressed: onOpen, child: const Text('Open partner lab')),
      ],
    );
  }
}

/// Bold the part of [text] that matches [query].
class _Highlight extends StatelessWidget {
  const _Highlight({required this.text, required this.query});

  final String text;
  final String query;

  @override
  Widget build(BuildContext context) {
    final i = text.toLowerCase().indexOf(query.toLowerCase());
    if (query.isEmpty || i < 0) return Text(text);
    final base = context.text.bodyLarge;
    return Text.rich(
      TextSpan(
        style: base,
        children: [
          TextSpan(text: text.substring(0, i)),
          TextSpan(
            text: text.substring(i, i + query.length),
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          TextSpan(text: text.substring(i + query.length)),
        ],
      ),
    );
  }
}

class _UpperCase extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) =>
      newValue.copyWith(text: newValue.text.toUpperCase());
}
