import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../network/api_client.dart';
import '../theme/app_theme.dart';

/// A small notice at the top of every screen while the server can't be
/// reached, and "Back online" for a moment when it can again. Screens keep
/// what they last loaded; [onReconnect] lets the app refresh them.
class ConnectionBanner extends StatefulWidget {
  const ConnectionBanner({super.key, required this.status, required this.child, this.onReconnect});

  final ConnectionStatus status;
  final Widget child;
  final VoidCallback? onReconnect;

  @override
  State<ConnectionBanner> createState() => _ConnectionBannerState();
}

class _ConnectionBannerState extends State<ConnectionBanner> {
  late bool _online = widget.status.online;
  bool _backOnline = false;
  Timer? _hide;

  @override
  void initState() {
    super.initState();
    widget.status.addListener(_changed);
  }

  @override
  void didUpdateWidget(ConnectionBanner old) {
    super.didUpdateWidget(old);
    if (old.status != widget.status) {
      old.status.removeListener(_changed);
      widget.status.addListener(_changed);
      _online = widget.status.online;
    }
  }

  @override
  void dispose() {
    _hide?.cancel();
    widget.status.removeListener(_changed);
    super.dispose();
  }

  void _changed() {
    final online = widget.status.online;
    if (online == _online) return;
    _hide?.cancel();
    setState(() {
      _online = online;
      _backOnline = online;
    });
    if (online) {
      widget.onReconnect?.call();
      _hide = Timer(const Duration(seconds: 3), () {
        if (mounted) setState(() => _backOnline = false);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final show = !_online || _backOnline;
    final (bg, fg, icon, text) = _online
        ? (const Color(0xFF0B7A5A), Colors.white, LucideIcons.wifi, 'Back online')
        : (Brand.navy, Colors.white, LucideIcons.wifiOff, "You're offline. Showing what was last loaded.");
    return Stack(
      children: [
        widget.child,
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          child: SafeArea(
            bottom: false,
            child: IgnorePointer(
              child: AnimatedSlide(
                offset: show ? Offset.zero : const Offset(0, -1.6),
                duration: const Duration(milliseconds: 260),
                curve: Curves.easeOutCubic,
                child: AnimatedOpacity(
                  opacity: show ? 1 : 0,
                  duration: const Duration(milliseconds: 200),
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 6, 16, 0),
                      child: Semantics(
                        liveRegion: true,
                        child: Material(
                          color: bg,
                          elevation: 6,
                          shadowColor: const Color(0x33061F45),
                          borderRadius: BorderRadius.circular(999),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(icon, size: 16, color: fg),
                                const SizedBox(width: 8),
                                Flexible(
                                  child: Text(
                                    text,
                                    style: TextStyle(color: fg, fontSize: 13, fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
