import 'dart:ui' as ui;

import 'package:flutter/services.dart';

import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';

/// A frosted surface. Blur is opt-in and reserved for floating chrome that
/// sits over scrolling content (navigation, cart and action bars), so the
/// cost stays at one backdrop filter per screen.
class Glass extends StatelessWidget {
  const Glass({
    super.key,
    required this.child,
    this.borderRadius = Radii.card,
    this.blur = 0,
    this.padding,
    this.fill,
    this.borderColor,
    this.shadow = true,
  });

  final Widget child;
  final BorderRadius borderRadius;

  /// Backdrop blur sigma; 0 draws a translucent fill without blurring.
  final double blur;
  final EdgeInsetsGeometry? padding;
  final Color? fill;
  final Color? borderColor;
  final bool shadow;

  @override
  Widget build(BuildContext context) {
    final tokens = context.tokens;
    Widget body = DecoratedBox(
      decoration: BoxDecoration(
        color: fill ?? tokens.glassFill,
        borderRadius: borderRadius,
        border: Border.all(color: borderColor ?? tokens.glassBorder),
      ),
      child: padding == null ? child : Padding(padding: padding!, child: child),
    );
    if (blur > 0) {
      body = ClipRRect(
        borderRadius: borderRadius,
        child: BackdropFilter(
          filter: ui.ImageFilter.blur(sigmaX: blur, sigmaY: blur),
          child: body,
        ),
      );
    }
    if (!shadow) return body;
    return DecoratedBox(
      decoration: BoxDecoration(borderRadius: borderRadius, boxShadow: tokens.glassShadow),
      child: body,
    );
  }
}

/// Soft colour glows painted behind hero content: radial gradients only, no
/// blur filters, so they cost the same as a plain gradient.
class GlowOrbs extends StatelessWidget {
  const GlowOrbs({super.key, this.colors, this.intensity = 0.55});

  final List<Color>? colors;
  final double intensity;

  @override
  Widget build(BuildContext context) {
    final c = colors ?? context.tokens.orbs;
    return IgnorePointer(
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth.isFinite ? box.maxWidth : 400.0;
          final h = box.maxHeight.isFinite ? box.maxHeight : 300.0;
          Widget orb(Color color, double size, double left, double top) => Positioned(
            left: left,
            top: top,
            width: size,
            height: size,
            child: DecoratedBox(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    color.withValues(alpha: intensity),
                    color.withValues(alpha: 0),
                  ],
                ),
              ),
            ),
          );
          return Stack(
            clipBehavior: Clip.hardEdge,
            children: [
              orb(c[0], w * 0.95, w * 0.45, -h * 0.55),
              if (c.length > 1) orb(c[1], w * 0.7, -w * 0.3, h * 0.25),
              if (c.length > 2) orb(c[2], w * 0.55, w * 0.62, h * 0.45),
            ],
          );
        },
      ),
    );
  }
}

/// The signature gradient header: deep navy to brand blue with soft glows,
/// rounded bottom corners and white content. Extends under the status bar.
class HeroHeader extends StatelessWidget {
  const HeroHeader({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.fromLTRB(Space.page, Space.sm, Space.page, Space.lg),
    this.bottomRadius = Radii.xl,
    this.safeTop = true,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double bottomRadius;
  final bool safeTop;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.vertical(bottom: Radius.circular(bottomRadius));
    return ClipRRect(
      borderRadius: radius,
      child: DecoratedBox(
        decoration: BoxDecoration(gradient: context.tokens.heroGradient),
        child: Stack(
          children: [
            const Positioned.fill(child: GlowOrbs()),
            SafeArea(
              top: safeTop,
              bottom: false,
              child: Padding(
                padding: padding,
                child: IconTheme.merge(
                  data: const IconThemeData(color: Colors.white),
                  child: DefaultTextStyle.merge(
                    style: const TextStyle(color: Colors.white),
                    child: child,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Translucent tile for use on a [HeroHeader] (stats, chips, info).
class GlassTile extends StatelessWidget {
  const GlassTile({super.key, required this.child, this.padding = const EdgeInsets.all(Space.sm), this.radius = 18});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Colors.white.withValues(alpha: 0.16), Colors.white.withValues(alpha: 0.07)],
        ),
        border: Border.all(color: Colors.white.withValues(alpha: 0.18)),
      ),
      child: child,
    );
  }
}

/// Round translucent icon button for use on gradient headers.
class GlassIconButton extends StatelessWidget {
  const GlassIconButton({super.key, required this.icon, required this.tooltip, required this.onPressed, this.badge});

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;

  /// Optional count shown as a badge (visual only; put it in [tooltip]).
  final int? badge;

  @override
  Widget build(BuildContext context) {
    final count = badge ?? 0;
    return Tooltip(
      message: tooltip,
      child: Semantics(
        button: true,
        label: tooltip,
        excludeSemantics: true,
        child: Material(
          color: Colors.white.withValues(alpha: 0.12),
          shape: CircleBorder(side: BorderSide(color: Colors.white.withValues(alpha: 0.18))),
          child: InkWell(
            customBorder: const CircleBorder(),
            onTap: onPressed,
            child: SizedBox(
              width: 44,
              height: 44,
              child: Center(
                child: Badge(
                  isLabelVisible: count > 0,
                  label: Text('$count'),
                  child: Icon(icon, color: Colors.white, size: 22),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Segmented, pill-shaped [TabBar] on a soft track. Use as an app bar
/// `bottom` or inline; the tabs keep the theme's pill indicator.
class PillTabBar extends StatelessWidget implements PreferredSizeWidget {
  const PillTabBar({
    super.key,
    required this.tabs,
    this.controller,
    this.isScrollable = false,
    this.onTap,
    this.margin = const EdgeInsets.fromLTRB(Space.page, Space.xxs, Space.page, Space.xs),
    this.onHero = false,
  });

  final List<Widget> tabs;
  final TabController? controller;
  final bool isScrollable;
  final ValueChanged<int>? onTap;
  final EdgeInsetsGeometry margin;

  /// Draws a translucent track for use on a [HeroHeader].
  final bool onHero;

  static const _height = 52.0;

  @override
  Size get preferredSize => const Size.fromHeight(_height + Space.xxs + Space.xs);

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    final track = onHero
        ? Colors.white.withValues(alpha: 0.12)
        : (dark ? const Color(0xFF101D33) : const Color(0xFFE7EFF9));
    return Padding(
      padding: margin,
      child: Container(
        height: _height,
        padding: const EdgeInsets.all(2),
        decoration: BoxDecoration(
          color: track,
          borderRadius: BorderRadius.circular(Radii.pill),
          border: onHero ? Border.all(color: Colors.white.withValues(alpha: 0.16)) : null,
        ),
        child: TabBar(
          controller: controller,
          isScrollable: isScrollable,
          tabAlignment: isScrollable ? TabAlignment.start : TabAlignment.fill,
          onTap: onTap,
          // 48dp tap targets; the pill sits 2dp inside each tab.
          indicatorPadding: const EdgeInsets.all(2),
          labelColor: onHero ? Brand.navy : null,
          unselectedLabelColor: onHero ? Colors.white.withValues(alpha: 0.82) : null,
          indicator: onHero
              ? const ShapeDecoration(
                  shape: StadiumBorder(),
                  color: Colors.white,
                  shadows: [BoxShadow(color: Color(0x26000000), blurRadius: 8, offset: Offset(0, 2))],
                )
              : null,
          tabs: tabs,
        ),
      ),
    );
  }
}

/// Floating frosted bottom bar (navigation and an optional strip above it).
/// The page extends underneath it, so lists must pad by
/// [ThemeX.bottomClearance].
class FloatingBar extends StatelessWidget {
  const FloatingBar({super.key, required this.child, this.top});

  final Widget child;

  /// Content shown above the main bar inside the same floating group.
  final Widget? top;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(12, 0, 12, bottomInset > 0 ? bottomInset : 12),
      child: MediaQuery.removePadding(
        context: context,
        removeBottom: true,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ?top,
            Glass(blur: 24, borderRadius: BorderRadius.circular(26), child: child),
          ],
        ),
      ),
    );
  }
}

/// A pinned gradient app bar whose expanded area holds [expanded] content
/// (greeting, profile, stats) that fades out as the bar collapses. The
/// status bar always sits on the gradient, so its icons stay legible.
class HeroSliverAppBar extends StatelessWidget {
  const HeroSliverAppBar({
    super.key,
    required this.expanded,
    required this.expandedContentHeight,
    this.title,
    this.actions,
    this.leading,
    this.automaticallyImplyLeading = true,
    this.toolbarHeight = 64,
  });

  /// Content shown under the toolbar while expanded.
  final Widget expanded;

  /// Height [expanded] needs at the default text size; scaled for larger text.
  final double expandedContentHeight;
  final Widget? title;
  final List<Widget>? actions;
  final Widget? leading;
  final bool automaticallyImplyLeading;
  final double toolbarHeight;

  @override
  Widget build(BuildContext context) {
    final scale = MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 2.0);
    return SliverAppBar(
      pinned: true,
      expandedHeight: toolbarHeight + expandedContentHeight * (0.6 + 0.4 * scale) + 8,
      toolbarHeight: toolbarHeight,
      titleSpacing: Space.md,
      leading: leading,
      automaticallyImplyLeading: automaticallyImplyLeading,
      backgroundColor: Brand.navyDeep,
      foregroundColor: Colors.white,
      iconTheme: const IconThemeData(color: Colors.white),
      actionsIconTheme: const IconThemeData(color: Colors.white),
      systemOverlayStyle: SystemUiOverlayStyle.light,
      titleTextStyle: context.text.titleLarge?.copyWith(color: Colors.white, fontSize: 20),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(bottom: Radius.circular(Radii.xl))),
      clipBehavior: Clip.antiAlias,
      title: title,
      actions: actions,
      flexibleSpace: _HeroFlexible(toolbarHeight: toolbarHeight, child: expanded),
    );
  }
}

class _HeroFlexible extends StatelessWidget {
  const _HeroFlexible({required this.toolbarHeight, required this.child});

  final double toolbarHeight;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top + toolbarHeight;
    final settings = context.dependOnInheritedWidgetOfExactType<FlexibleSpaceBarSettings>();
    final range = settings == null ? 0.0 : settings.maxExtent - settings.minExtent;
    final visible = settings == null || range <= 0
        ? 1.0
        : ((settings.currentExtent - settings.minExtent) / range).clamp(0.0, 1.0);
    return ClipRRect(
      borderRadius: const BorderRadius.vertical(bottom: Radius.circular(Radii.xl)),
      child: DecoratedBox(
        decoration: BoxDecoration(gradient: context.tokens.heroGradient),
        child: Stack(
          fit: StackFit.expand,
          children: [
            const GlowOrbs(),
            Positioned(
              left: Space.page,
              right: Space.page,
              top: top,
              bottom: 6,
              child: Opacity(
                opacity: Curves.easeIn.transform(visible),
                child: IgnorePointer(
                  ignoring: visible < 0.5,
                  child: ClipRect(
                    child: OverflowBox(
                      alignment: Alignment.bottomCenter,
                      maxHeight: double.infinity,
                      child: Padding(
                        padding: const EdgeInsets.only(bottom: 14),
                        child: IconTheme.merge(
                          data: const IconThemeData(color: Colors.white),
                          child: DefaultTextStyle.merge(
                            style: const TextStyle(color: Colors.white),
                            child: child,
                          ),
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
    );
  }
}
