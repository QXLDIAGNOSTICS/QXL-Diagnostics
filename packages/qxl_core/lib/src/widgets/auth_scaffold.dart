import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';
import 'brand.dart';
import 'glass.dart';

/// Branded frame for sign-in, password and verification screens: a gradient
/// header with the QXL lock-up, title and subtitle, and the form on a card
/// that overlaps the header.
class QxlAuthScaffold extends StatelessWidget {
  const QxlAuthScaffold({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.children,
    this.wordmarkSubtitle = 'Super Speciality Lab',
    this.onBack,
    this.backTooltip = 'Back',
    this.footer,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final List<Widget> children;
  final String wordmarkSubtitle;

  /// Back action; defaults to popping the route when there is one.
  final VoidCallback? onBack;
  final String backTooltip;

  /// Shown under the card (privacy note, staff notice).
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final back = onBack ?? (Navigator.canPop(context) ? () => Navigator.maybePop(context) : null);
    final statusBar = MediaQuery.paddingOf(context).top;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: Stack(
          children: [
            CustomScrollView(
              controller: PrimaryScrollController.maybeOf(context),
              slivers: [
                // Header and card share one sliver so the card paints on top.
                SliverToBoxAdapter(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      HeroHeader(
                        bottomRadius: 36,
                        padding: const EdgeInsets.fromLTRB(20, 8, 20, 64),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SizedBox(
                              height: 48,
                              child: Row(
                                children: [
                                  if (back != null) ...[
                                    GlassIconButton(
                                      icon: Icons.arrow_back_rounded,
                                      tooltip: backTooltip,
                                      onPressed: back,
                                    ),
                                    const SizedBox(width: 12),
                                  ],
                                  Flexible(child: QxlWordmark(size: 36, subtitle: wordmarkSubtitle, onDark: true)),
                                ],
                              ),
                            ),
                            const SizedBox(height: 28),
                            Semantics(
                              header: true,
                              child: Text(title, style: context.text.headlineMedium?.copyWith(color: Colors.white)),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              subtitle,
                              style: context.text.bodyLarge?.copyWith(color: Colors.white.withValues(alpha: 0.82)),
                            ),
                          ],
                        ),
                      ),
                      Transform.translate(
                        offset: const Offset(0, -40),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: Space.page),
                          child: BrandCard(
                            radius: Radii.xl,
                            padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Align(
                                  alignment: Alignment.centerLeft,
                                  child: IconTile(icon: icon, size: 48),
                                ),
                                const SizedBox(height: 18),
                                ...children,
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                if (footer != null)
                  SliverToBoxAdapter(
                    child: Padding(padding: const EdgeInsets.fromLTRB(24, 0, 24, 32), child: footer),
                  ),
              ],
            ),
            // Keeps the status bar on the brand colour once the form scrolls.
            Positioned(top: 0, left: 0, right: 0, height: statusBar, child: const _StatusBarScrim()),
          ],
        ),
      ),
    );
  }
}

/// Inline form error with an icon, announced to screen readers.
class FormErrorText extends StatelessWidget {
  const FormErrorText(this.error, {super.key});

  final String? error;

  @override
  Widget build(BuildContext context) {
    return AnimatedSize(
      duration: Motion.fast,
      alignment: Alignment.topCenter,
      child: error == null
          ? const SizedBox(width: double.infinity)
          : Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Semantics(
                liveRegion: true,
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: context.colors.errorContainer.withValues(alpha: context.isDark ? 0.5 : 0.7),
                    borderRadius: BorderRadius.circular(Radii.md),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.error_outline_rounded, color: context.colors.error, size: 20),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          error!,
                          style: context.text.bodyMedium?.copyWith(color: context.colors.onErrorContainer),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
    );
  }
}

/// Solid brand strip behind the status bar, faded in only while the page
/// is scrolled so it never shows as a seam on top of the header.
class _StatusBarScrim extends StatefulWidget {
  const _StatusBarScrim();

  @override
  State<_StatusBarScrim> createState() => _StatusBarScrimState();
}

class _StatusBarScrimState extends State<_StatusBarScrim> {
  ScrollController? _controller;
  bool _visible = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final next = PrimaryScrollController.maybeOf(context);
    if (next != _controller) {
      _controller?.removeListener(_update);
      _controller = next?..addListener(_update);
    }
  }

  void _update() {
    final c = _controller;
    final visible = c != null && c.hasClients && c.offset > 8;
    if (visible != _visible) setState(() => _visible = visible);
  }

  @override
  void dispose() {
    _controller?.removeListener(_update);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: AnimatedOpacity(
      opacity: _visible ? 1 : 0,
      duration: Motion.fast,
      child: const ColoredBox(color: Brand.navyDeep),
    ),
  );
}
