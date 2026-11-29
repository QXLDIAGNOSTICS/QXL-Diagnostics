import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';

/// The colour field behind every screen: a pale (or deep navy) base with
/// saturated cobalt, cyan, violet and teal glows. Glass surfaces above it
/// pick these colours up. Painted once per route and cached, so it costs
/// nothing while content scrolls.
class QxlBackdrop extends StatelessWidget {
  const QxlBackdrop({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        const RepaintBoundary(child: _Field()),
        child,
      ],
    );
  }
}

class _Field extends StatelessWidget {
  const _Field();

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final dark = context.isDark;
    final a = dark ? 0.42 : 0.42;
    return IgnorePointer(
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth.isFinite ? box.maxWidth : 400.0;
          final h = box.maxHeight.isFinite ? box.maxHeight : 800.0;
          Widget glow(Color c, double size, double x, double y, double alpha) => Positioned(
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: size,
            child: DecoratedBox(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    c.withValues(alpha: alpha),
                    c.withValues(alpha: alpha * 0.45),
                    c.withValues(alpha: 0),
                  ],
                  stops: const [0, 0.45, 1],
                ),
              ),
            ),
          );
          return DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: dark
                    ? const [Color(0xFF07112B), Color(0xFF050B1D), Color(0xFF060A1A)]
                    : const [Color(0xFFDCE7FF), Color(0xFFEAF1FF), Color(0xFFE4EEFF)],
              ),
            ),
            child: Stack(
              clipBehavior: Clip.hardEdge,
              children: [
                glow(t.orbs[0], w * 1.15, w * 0.95, h * 0.06, a),
                glow(t.orbs[2], w * 0.95, w * 0.02, h * 0.38, a * 0.8),
                glow(t.orbs[1], w * 1.0, w * 1.0, h * 0.68, a * 0.85),
                if (t.orbs.length > 3) glow(t.orbs[3], w * 0.9, w * 0.05, h * 0.98, a * 0.8),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// Wraps a platform page transition so every route carries its own
/// [QxlBackdrop]. Pages stay opaque during transitions while their
/// scaffolds can be transparent.
class QxlPageTransitionsBuilder extends PageTransitionsBuilder {
  const QxlPageTransitionsBuilder(this.inner);

  final PageTransitionsBuilder inner;

  @override
  DelegatedTransitionBuilder? get delegatedTransition => inner.delegatedTransition;

  @override
  Duration get transitionDuration => inner.transitionDuration;

  @override
  Duration get reverseTransitionDuration => inner.reverseTransitionDuration;

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) => inner.buildTransitions(route, context, animation, secondaryAnimation, QxlBackdrop(child: child));
}
