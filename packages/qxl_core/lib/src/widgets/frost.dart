import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';

/// Frosted-glass button surfaces, painted through `ButtonStyle.backgroundBuilder`
/// so every Filled/Outlined/tonal button in both apps gets the same look:
/// a translucent body, a bright hairline rim, a gloss along the top edge and
/// a soft coloured glow. Press feedback is painted here too (a white wash),
/// because an opaque background would hide Material ink.
abstract final class Frost {
  static const _radius = BorderRadius.all(Radius.circular(Radii.pill));

  static bool _pressed(Set<WidgetState> s) => s.contains(WidgetState.pressed);
  static bool _disabled(Set<WidgetState> s) => s.contains(WidgetState.disabled);

  /// Brand-blue glass for the primary action.
  static Widget filled(BuildContext context, Set<WidgetState> states, Widget? child) {
    if (_disabled(states)) return child ?? const SizedBox.shrink();
    final pressed = _pressed(states);
    return _Shell(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [const Color(0xFF3A6DFF).withValues(alpha: 0.96), const Color(0xFF1838C4).withValues(alpha: 0.94)],
      ),
      rim: Colors.white.withValues(alpha: 0.38),
      gloss: 0.30,
      glow: Brand.blue.withValues(alpha: pressed ? 0.18 : 0.32),
      pressed: pressed,
      child: child,
    );
  }

  /// Clear frosted glass for secondary actions.
  static Widget outlined(BuildContext context, Set<WidgetState> states, Widget? child) {
    final dark = context.isDark;
    final pressed = _pressed(states);
    final disabled = _disabled(states);
    return _Shell(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: dark
            ? [Colors.white.withValues(alpha: 0.14), Colors.white.withValues(alpha: 0.05)]
            : [Colors.white.withValues(alpha: 0.92), Colors.white.withValues(alpha: 0.62)],
      ),
      rim: dark ? Colors.white.withValues(alpha: 0.22) : const Color(0xFFC9D8EE),
      gloss: dark ? 0.10 : 0.55,
      glow: disabled ? null : Brand.navy.withValues(alpha: dark ? 0.0 : 0.08),
      pressed: pressed,
      child: child,
    );
  }

  /// Tinted glass (brand blue wash) for secondary actions that should still
  /// stand out — pass with `FilledButton.tonal(style: QxlButtons.tonal(context))`.
  static Widget tonal(BuildContext context, Set<WidgetState> states, Widget? child) {
    if (_disabled(states)) return child ?? const SizedBox.shrink();
    final dark = context.isDark;
    final tint = context.colors.primary;
    return _Shell(
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [tint.withValues(alpha: dark ? 0.30 : 0.16), tint.withValues(alpha: dark ? 0.16 : 0.08)],
      ),
      rim: dark ? Colors.white.withValues(alpha: 0.20) : tint.withValues(alpha: 0.28),
      gloss: dark ? 0.10 : 0.45,
      glow: null,
      pressed: _pressed(states),
      child: child,
    );
  }
}

class _Shell extends StatelessWidget {
  const _Shell({
    required this.gradient,
    required this.rim,
    required this.gloss,
    required this.glow,
    required this.pressed,
    required this.child,
  });

  final Gradient gradient;
  final Color rim;
  final double gloss;
  final Color? glow;
  final bool pressed;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: Frost._radius,
        gradient: gradient,
        border: Border.all(color: rim, width: 1.1),
        boxShadow: glow == null ? null : [BoxShadow(color: glow!, blurRadius: 16, offset: const Offset(0, 6))],
      ),
      child: Stack(
        fit: StackFit.passthrough,
        children: [
          // Gloss: a bright band fading out by the middle of the button.
          Positioned.fill(
            child: IgnorePointer(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: Frost._radius,
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.center,
                    colors: [Colors.white.withValues(alpha: gloss), Colors.white.withValues(alpha: 0)],
                  ),
                ),
              ),
            ),
          ),
          if (pressed)
            Positioned.fill(
              child: IgnorePointer(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: Frost._radius,
                    color: Colors.white.withValues(alpha: 0.14),
                  ),
                ),
              ),
            ),
          ?child,
        ],
      ),
    );
  }
}

/// Round frosted icon button for actions on cards and panels (call,
/// navigate, share). Real backdrop blur, a hairline rim and a gloss; the
/// icon takes the [color] (brand blue by default). 48 dp touch target.
class FrostIconButton extends StatelessWidget {
  const FrostIconButton({
    super.key,
    required this.icon,
    required this.tooltip,
    required this.onPressed,
    this.color,
    this.size = 48,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;
  final Color? color;
  final double size;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    final tint = color ?? context.colors.primary;
    final enabled = onPressed != null;
    return Tooltip(
      message: tooltip,
      child: Semantics(
        button: true,
        enabled: enabled,
        label: tooltip,
        excludeSemantics: true,
        child: Opacity(
          opacity: enabled ? 1 : 0.45,
          child: ClipOval(
            child: BackdropFilter(
              filter: ui.ImageFilter.blur(sigmaX: 10, sigmaY: 10),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Color.lerp(Colors.white, tint, dark ? 0.35 : 0.10)!.withValues(alpha: dark ? 0.22 : 0.88),
                      Color.lerp(Colors.white, tint, dark ? 0.25 : 0.18)!.withValues(alpha: dark ? 0.08 : 0.55),
                    ],
                  ),
                  border: Border.all(
                    color: dark ? Colors.white.withValues(alpha: 0.24) : tint.withValues(alpha: 0.22),
                    width: 1.1,
                  ),
                ),
                child: Material(
                  type: MaterialType.transparency,
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: onPressed,
                    splashColor: tint.withValues(alpha: 0.16),
                    child: SizedBox.square(
                      dimension: size,
                      child: Icon(icon, size: size * 0.44, color: dark ? Colors.white : tint),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
