import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'package:qxl_core/qxl_core.dart';

import '../../routing/router.dart';
import '../cart/cart_controller.dart';

class AppShell extends ConsumerWidget {
  const AppShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  void _onTap(int index) => shell.goBranch(index, initialLocation: index == shell.currentIndex);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cart = ref.watch(cartProvider);
    return Scaffold(
      body: shell,
      // Pages scroll underneath the floating frosted bar.
      extendBody: true,
      bottomNavigationBar: FloatingBar(
        top: AnimatedSwitcher(
          duration: Motion.medium,
          transitionBuilder: (child, animation) => SizeTransition(
            sizeFactor: animation,
            alignment: Alignment.bottomCenter,
            child: FadeTransition(opacity: animation, child: child),
          ),
          child: cart.isEmpty
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: _CartBar(state: cart),
                ),
        ),
        child: GlassDock(
          selectedIndex: shell.currentIndex,
          onSelected: _onTap,
          items: const [
            GlassDockItem(icon: LucideIcons.house, activeIcon: LucideIcons600.house, label: 'Home'),
            GlassDockItem(icon: LucideIcons.flaskConical, activeIcon: LucideIcons600.flaskConical, label: 'Tests'),
            GlassDockItem(icon: LucideIcons.calendarCheck, activeIcon: LucideIcons600.calendarCheck, label: 'Bookings'),
            GlassDockItem(
              icon: LucideIcons.circleUserRound,
              activeIcon: LucideIcons600.circleUserRound,
              label: 'Account',
            ),
          ],
        ),
      ),
    );
  }
}

class _CartBar extends StatelessWidget {
  const _CartBar({required this.state});

  final CartState state;

  @override
  Widget build(BuildContext context) {
    final items = state.count == 1 ? '1 item' : '${state.count} items';
    final radius = BorderRadius.circular(22);
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: Brand.ctaGradient,
        borderRadius: radius,
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: radius,
          onTap: () => context.push(Routes.cart),
          child: Semantics(
            button: true,
            label: 'Cart, $items, estimated ${formatRupees(state.estimatedTotalRupees)}. View cart',
            excludeSemantics: true,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 8, 12, 8),
              child: Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(LucideIcons.shoppingBag, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          items,
                          style: context.text.labelMedium?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
                        ),
                        Text(
                          formatRupees(state.estimatedTotalRupees),
                          style: context.text.titleSmall?.copyWith(color: Colors.white, fontSize: 15),
                        ),
                      ],
                    ),
                  ),
                  Text('View cart', style: context.text.labelLarge?.copyWith(color: Colors.white)),
                  const Icon(LucideIcons.chevronRight, color: Colors.white),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
