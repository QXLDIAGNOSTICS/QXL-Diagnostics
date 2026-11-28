import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';
import 'common.dart';

/// The primary call to action: a pill with the website's sky → blue
/// gradient and a soft gloss along the top edge.
class GradientButton extends StatelessWidget {
  const GradientButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.busy = false,
    this.height = 54,
    this.onDark = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final bool busy;
  final double height;

  /// On a dark/gradient background: a white pill with navy text instead.
  final bool onDark;

  /// Forward arrows sit after the label; other icons lead.
  bool get _trailing =>
      icon == Icons.arrow_forward || icon == Icons.arrow_forward_rounded || icon == Icons.chevron_right;

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !busy;
    final fg = onDark ? Brand.navy : Colors.white;
    final radius = BorderRadius.circular(Radii.pill);
    return Semantics(
      button: true,
      enabled: enabled,
      label: busy ? '$label, please wait' : label,
      excludeSemantics: true,
      child: AnimatedOpacity(
        duration: Motion.fast,
        opacity: enabled || busy ? 1 : 0.45,
        child: DecoratedBox(
          decoration: BoxDecoration(
            gradient: onDark ? null : Brand.ctaGradient,
            color: onDark ? Colors.white : null,
            borderRadius: radius,
            boxShadow: enabled
                ? [
                    BoxShadow(
                      color: (onDark ? Colors.black : Brand.blue).withValues(alpha: onDark ? 0.18 : 0.30),
                      blurRadius: 18,
                      offset: const Offset(0, 8),
                    ),
                  ]
                : null,
          ),
          child: Stack(
            children: [
              if (!onDark)
                Positioned.fill(
                  child: IgnorePointer(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: radius,
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.center,
                          colors: [Colors.white.withValues(alpha: 0.20), Colors.white.withValues(alpha: 0)],
                        ),
                      ),
                    ),
                  ),
                ),
              Material(
                type: MaterialType.transparency,
                child: InkWell(
                  borderRadius: radius,
                  onTap: enabled ? onPressed : null,
                  splashColor: fg.withValues(alpha: 0.12),
                  highlightColor: fg.withValues(alpha: 0.06),
                  child: SizedBox(
                    height: height,
                    child: Center(
                      child: AnimatedSwitcher(
                        duration: Motion.fast,
                        child: busy
                            ? SizedBox(
                                key: const ValueKey('busy'),
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(strokeWidth: 2.5, color: fg),
                              )
                            : Padding(
                                key: const ValueKey('label'),
                                padding: const EdgeInsets.symmetric(horizontal: 20),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    if (icon != null && !_trailing) ...[
                                      Icon(icon, color: fg, size: 20),
                                      const SizedBox(width: 8),
                                    ],
                                    Flexible(
                                      child: Text(
                                        label,
                                        overflow: TextOverflow.ellipsis,
                                        style: context.text.labelLarge?.copyWith(
                                          color: fg,
                                          fontSize: 15.5,
                                          letterSpacing: 0.2,
                                        ),
                                      ),
                                    ),
                                    if (icon != null && _trailing) ...[
                                      const SizedBox(width: 8),
                                      Icon(icon, color: fg, size: 20),
                                    ],
                                  ],
                                ),
                              ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The standard content card: solid surface, hairline edge and a soft,
/// navy-tinted shadow in light mode.
class BrandCard extends StatelessWidget {
  const BrandCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.onTap,
    this.color,
    this.radius = Radii.lg,
    this.borderColor,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? color;
  final double radius;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final tokens = context.tokens;
    final r = BorderRadius.circular(radius);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: color ?? tokens.card,
        borderRadius: r,
        border: Border.all(color: borderColor ?? tokens.cardBorder),
        boxShadow: tokens.cardShadow,
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: r,
          onTap: onTap,
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}

/// Logo + "QXL Diagnostics / Super Speciality Lab" lock-up, as in the site header.
class QxlWordmark extends StatelessWidget {
  const QxlWordmark({super.key, this.size = 40, this.subtitle = 'Super Speciality Lab', this.onDark = false});

  final double size;
  final String subtitle;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final dark = onDark || context.isDark;
    final title = dark ? Colors.white : Brand.navy;
    final sub = dark ? Colors.white.withValues(alpha: 0.72) : Brand.muted;
    return Semantics(
      label: 'QXL Diagnostics',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(size * 0.26),
              boxShadow: const [BoxShadow(color: Color(0x1A000000), blurRadius: 8, offset: Offset(0, 2))],
            ),
            child: QxlLogo(size: size),
          ),
          SizedBox(width: size * 0.28),
          Flexible(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'QXL Diagnostics',
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleMedium?.copyWith(color: title, fontWeight: FontWeight.w800, height: 1.15),
                ),
                Text(
                  subtitle,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.labelSmall?.copyWith(color: sub, letterSpacing: 0.4),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Rounded icon tile with a soft tinted gradient, used in lists and quick actions.
class IconTile extends StatelessWidget {
  const IconTile({super.key, required this.icon, this.color, this.size = 44});

  final IconData icon;
  final Color? color;
  final double size;

  @override
  Widget build(BuildContext context) {
    final c = color ?? context.colors.primary;
    final dark = context.isDark;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.32),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            c.withValues(alpha: dark ? 0.26 : 0.16),
            c.withValues(alpha: dark ? 0.12 : 0.06),
          ],
        ),
        border: Border.all(color: c.withValues(alpha: dark ? 0.22 : 0.10)),
      ),
      child: Icon(icon, color: c, size: size * 0.5),
    );
  }
}

/// Top-of-page summary for a detail screen: a softly tinted card with a
/// large icon in the corner and a gentle glow.
class SummaryCard extends StatelessWidget {
  const SummaryCard({super.key, required this.child, this.icon});

  final Widget child;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    final radius = BorderRadius.circular(Radii.xl);
    return Container(
      decoration: BoxDecoration(
        borderRadius: radius,
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: dark ? const [Color(0xFF132B52), Color(0xFF0E1A2E)] : const [Color(0xFFE6F2FE), Colors.white],
        ),
        border: Border.all(color: dark ? const Color(0x24FFFFFF) : const Color(0xFFD6E6F8)),
        boxShadow: context.tokens.cardShadow,
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: child),
            if (icon != null) ...[const SizedBox(width: 12), IconTile(icon: icon!, size: 52)],
          ],
        ),
      ),
    );
  }
}
