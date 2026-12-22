import 'dart:async';

import 'package:flutter/widgets.dart';

/// Calls [onTick] every [interval] while this widget is visible and the app
/// is in the foreground, and once right away when the app comes back. Pauses
/// when its route is covered or its tab is offstage (TickerMode off), so
/// hidden screens don't keep polling the server.
class Poller extends StatefulWidget {
  const Poller({
    super.key,
    required this.interval,
    required this.onTick,
    required this.child,
    this.enabled = true,
  });

  final Duration interval;
  final VoidCallback onTick;
  final Widget child;

  /// Turn off when there's nothing that can change (e.g. every item closed).
  final bool enabled;

  @override
  State<Poller> createState() => _PollerState();
}

class _PollerState extends State<Poller> with WidgetsBindingObserver {
  Timer? _timer;
  bool _foreground = true;
  bool _visible = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _restart();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final visible = TickerMode.valuesOf(context).enabled;
    if (visible != _visible) {
      _visible = visible;
      // This runs while the tree is building (e.g. a covering route was just
      // popped). onTick usually invalidates a provider, which may not happen
      // mid-build, so refresh right after this frame instead.
      if (visible) WidgetsBinding.instance.addPostFrameCallback((_) => _tick());
    }
  }

  @override
  void didUpdateWidget(Poller old) {
    super.didUpdateWidget(old);
    if (old.interval != widget.interval || old.enabled != widget.enabled) _restart();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final foreground = state == AppLifecycleState.resumed;
    if (foreground && !_foreground) _tick();
    _foreground = foreground;
  }

  void _restart() {
    _timer?.cancel();
    _timer = widget.enabled ? Timer.periodic(widget.interval, (_) => _tick()) : null;
  }

  void _tick() {
    if (!mounted || !widget.enabled || !_foreground || !_visible) return;
    widget.onTick();
  }

  @override
  void dispose() {
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
