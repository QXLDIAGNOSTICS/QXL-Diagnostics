import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'package:qxl_core/qxl_core.dart';

import '../../data/models/content.dart';
import '../../data/providers.dart';
import '../../routing/router.dart';
import '../auth/auth_controller.dart';
import '../catalog/catalog_widgets.dart';
import '../catalog/explore_screen.dart';
import '../visits/collect_providers.dart';
import '../visits/visit_lists.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  Future<void> _refresh(WidgetRef ref) async {
    ref
      ..invalidate(bannersProvider)
      ..invalidate(specialitiesProvider)
      ..invalidate(reviewsProvider)
      ..invalidate(doctorsProvider)
      ..invalidate(siteSettingsProvider)
      ..invalidate(featuredPackagesProvider);
    await ref.read(featuredPackagesProvider.future);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).value;
    final settings = ref.watch(siteSettingsProvider).value;
    final firstName = user?.name?.trim().split(' ').first;
    // Room for the greeting and search field at the current text size.
    final scale = MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 2.0);
    final heroHeight = 64 + 27 * scale + 20 * scale + 20 + (20 * scale + 32).clamp(54.0, 80.0) + 24;
    return Scaffold(
      body: RefreshIndicator(
        edgeOffset: 120,
        onRefresh: () => _refresh(ref),
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: heroHeight,
              toolbarHeight: 64,
              titleSpacing: 16,
              backgroundColor: Brand.navyDeep,
              foregroundColor: Colors.white,
              systemOverlayStyle: SystemUiOverlayStyle.light,
              shape: const RoundedRectangleBorder(
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(Radii.xl)),
              ),
              clipBehavior: Clip.antiAlias,
              title: const QxlWordmark(size: 38, onDark: true),
              actions: [
                if (settings?.aiChatEnabled ?? true) ...[
                  GlassIconButton(
                    icon: Icons.auto_awesome_outlined,
                    tooltip: 'Ask the QXL assistant',
                    onPressed: () => context.push(Routes.assistant),
                  ),
                  const SizedBox(width: 8),
                ],
                if (user != null) ...[const _InboxButton(), const SizedBox(width: 8)],
                GlassIconButton(
                  icon: Icons.shopping_bag_outlined,
                  tooltip: 'Cart',
                  onPressed: () => context.push(Routes.cart),
                ),
                const SizedBox(width: 12),
              ],
              flexibleSpace: _HomeHero(
                greeting: firstName == null || firstName.isEmpty ? 'Your health, tested right' : 'Hi, $firstName',
                onSearch: () => context.push(Routes.search),
              ),
            ),
            if (user != null) const SliverToBoxAdapter(child: _ActiveVisitBanner()),
            if (settings?.maintenanceMode == true)
              const SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(16, 16, 16, 0),
                  child: MedicalNotice(
                    text: 'QXL is undergoing maintenance. Some services may be briefly unavailable.',
                  ),
                ),
              ),
            if (settings?.announcement != null)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                  child: BrandCard(
                    color: context.status.infoContainer,
                    borderColor: Colors.transparent,
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(Icons.campaign_outlined, color: context.status.info),
                        const SizedBox(width: 10),
                        Expanded(child: Text(settings!.announcement!)),
                      ],
                    ),
                  ),
                ),
              ),
            const SliverToBoxAdapter(child: _BannerCarousel()),
            const SliverToBoxAdapter(child: _HomeCollectionCta()),
            const SliverToBoxAdapter(child: _QuickActions()),
            const SliverToBoxAdapter(child: _FeaturedPackages()),
            const SliverToBoxAdapter(child: _Specialities()),
            const SliverToBoxAdapter(child: _Doctors()),
            const SliverToBoxAdapter(child: _Reviews()),
            SliverToBoxAdapter(child: _HelpCard(settings: settings)),
            SliverToBoxAdapter(child: SizedBox(height: context.bottomClearance)),
          ],
        ),
      ),
    );
  }
}

/// Expanded part of the home header: gradient, glows, greeting and search.
/// Fades out as the header collapses to its pinned toolbar.
class _HomeHero extends StatelessWidget {
  const _HomeHero({required this.greeting, required this.onSearch});

  final String greeting;
  final VoidCallback onSearch;

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top + 64;
    return LayoutBuilder(
      builder: (context, box) {
        final settings = context.dependOnInheritedWidgetOfExactType<FlexibleSpaceBarSettings>();
        final range = settings == null ? 1.0 : (settings.maxExtent - settings.minExtent);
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
                  left: 16,
                  right: 16,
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
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Semantics(
                                header: true,
                                child: Text(
                                  greeting,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: context.text.titleLarge?.copyWith(color: Colors.white, fontSize: 22),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Book lab tests, track home collection and get reports.',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.text.bodyMedium?.copyWith(color: Colors.white.withValues(alpha: 0.78)),
                              ),
                              const SizedBox(height: 16),
                              _SearchField(onTap: onSearch),
                              // Room for the search field's shadow.
                              const SizedBox(height: 14),
                            ],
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
      },
    );
  }
}

class _SearchField extends StatelessWidget {
  const _SearchField({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    return Semantics(
      button: true,
      label: 'Search tests and packages',
      excludeSemantics: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(Radii.pill),
          boxShadow: const [BoxShadow(color: Color(0x29000000), blurRadius: 12, offset: Offset(0, 4))],
        ),
        child: Material(
          color: dark ? const Color(0xFF13233D) : Colors.white,
          shape: StadiumBorder(
            side: BorderSide(color: dark ? Colors.white.withValues(alpha: 0.10) : Colors.transparent),
          ),
          child: InkWell(
            customBorder: const StadiumBorder(),
            onTap: onTap,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 54),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 8, 12),
                child: Row(
                  children: [
                    Icon(Icons.search_rounded, color: context.colors.primary),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Search tests, packages, symptoms',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.bodyLarge?.copyWith(color: context.colors.onSurfaceVariant),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(color: context.colors.primaryContainer, shape: BoxShape.circle),
                      child: Icon(Icons.arrow_forward_rounded, size: 18, color: context.colors.onPrimaryContainer),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BannerCarousel extends ConsumerStatefulWidget {
  const _BannerCarousel();

  @override
  ConsumerState<_BannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends ConsumerState<_BannerCarousel> {
  final _controller = PageController(viewportFraction: 0.92);
  Timer? _timer;
  int _page = 0;

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _autoplay(int count) {
    if (_timer != null || count < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (!mounted || !_controller.hasClients) return;
      if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) return;
      _controller.animateToPage(
        (_page + 1) % count,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeOut,
      );
    });
  }

  /// Banners without a link the app understands are informational only.
  VoidCallback? _actionFor(PromoBanner banner) {
    final route = appRouteForCmsLink(banner.ctaLink);
    return route == null ? null : () => context.go(route);
  }

  @override
  Widget build(BuildContext context) {
    final banners = ref.watch(bannersProvider);
    return banners.when(
      loading: () => const Padding(
        padding: EdgeInsets.fromLTRB(16, 20, 16, 0),
        child: AspectRatio(aspectRatio: 2.1, child: SkeletonBox(radius: 24)),
      ),
      error: (e, _) => ErrorState(error: e, compact: true, onRetry: () => ref.invalidate(bannersProvider)),
      data: (list) {
        final visible = list.where((b) => b.imageUrl != null || b.title != null).toList();
        if (visible.isEmpty) return const SizedBox(height: 8);
        _autoplay(visible.length);
        return Column(
          children: [
            const SizedBox(height: 20),
            AspectRatio(
              aspectRatio: 2.1,
              child: PageView.builder(
                controller: _controller,
                itemCount: visible.length,
                onPageChanged: (i) => setState(() => _page = i),
                itemBuilder: (context, i) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  child: _BannerTile(banner: visible[i], onTap: _actionFor(visible[i])),
                ),
              ),
            ),
            if (visible.length > 1)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: ExcludeSemantics(
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      for (var i = 0; i < visible.length; i++)
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: i == _page ? 20 : 6,
                          height: 6,
                          decoration: BoxDecoration(
                            color: i == _page ? context.colors.primary : context.colors.outline.withValues(alpha: 0.35),
                            borderRadius: BorderRadius.circular(3),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

Color? _hex(String? value) {
  if (value == null) return null;
  final hex = value.replaceFirst('#', '');
  if (hex.length != 6) return null;
  final parsed = int.tryParse(hex, radix: 16);
  return parsed == null ? null : Color(0xFF000000 | parsed);
}

class _BannerTile extends StatelessWidget {
  const _BannerTile({required this.banner, required this.onTap});

  final PromoBanner banner;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final b = banner;
    final from = _hex(b.bgFrom) ?? Brand.ink;
    final to = _hex(b.bgTo) ?? Brand.blue;
    return Semantics(
      button: onTap != null,
      label: b.accessibleLabel.isEmpty ? 'Featured offer' : b.accessibleLabel,
      excludeSemantics: true,
      child: DecoratedBox(
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(24), boxShadow: context.tokens.cardShadow),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: Material(
            child: InkWell(
              onTap: onTap,
              child: Ink(
                decoration: BoxDecoration(gradient: LinearGradient(colors: [from, to])),
                child: b.imageOnly && b.imageUrl != null
                    ? NetImage(b.imageUrl, fit: b.imageFit == 'contain' ? BoxFit.contain : BoxFit.cover)
                    : Row(
                        children: [
                          Expanded(
                            flex: 3,
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  if (b.badge != null) Tag(b.badge!, color: Colors.white),
                                  const SizedBox(height: 6),
                                  if (b.title != null)
                                    Flexible(
                                      child: Text(
                                        [b.title, b.titleAccent].whereType<String>().join(' '),
                                        style: context.text.titleMedium?.copyWith(color: Colors.white),
                                        maxLines: 3,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  if (b.subtitle != null)
                                    Flexible(
                                      child: Text(
                                        b.subtitle!,
                                        style: context.text.bodySmall?.copyWith(color: Colors.white70),
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                  if (b.ctaLabel != null) ...[
                                    const SizedBox(height: 8),
                                    Text(
                                      '${b.ctaLabel!} →',
                                      style: context.text.labelLarge?.copyWith(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ),
                          if (b.imageUrl != null) Expanded(flex: 2, child: NetImage(b.imageUrl)),
                        ],
                      ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Home sample collection, the main thing patients come for.
class _HomeCollectionCta extends StatelessWidget {
  const _HomeCollectionCta();

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    final radius = BorderRadius.circular(Radii.xl);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: radius,
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: dark ? const [Color(0xFF132B52), Color(0xFF0E1A2E)] : const [Color(0xFFE3F0FD), Color(0xFFF7FBFF)],
          ),
          border: Border.all(color: dark ? const Color(0x24FFFFFF) : const Color(0xFFD3E5F8)),
          boxShadow: context.tokens.cardShadow,
        ),
        child: ClipRRect(
          borderRadius: radius,
          child: Stack(
            children: [
              Positioned(
                right: -36,
                top: -36,
                width: 150,
                height: 150,
                child: GlowOrbs(colors: [dark ? Brand.sky : const Color(0xFF7FB8F0)], intensity: dark ? 0.35 : 0.45),
              ),
              Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Tag(
                                'Home sample collection',
                                color: dark ? Brand.peach : Brand.gold,
                                icon: Icons.home_rounded,
                              ),
                              const SizedBox(height: 10),
                              Text('A certified phlebotomist at your door', style: context.text.titleLarge),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        const IconTile(icon: Icons.bloodtype_outlined, size: 52),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Pick a slot, track your collector live, and get your report in the app.',
                      style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                    ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: const [
                        _Perk(icon: Icons.verified_outlined, label: 'Trained staff'),
                        _Perk(icon: Icons.near_me_outlined, label: 'Live tracking'),
                        _Perk(icon: Icons.description_outlined, label: 'Digital reports'),
                      ],
                    ),
                    const SizedBox(height: 16),
                    GradientButton(
                      label: 'Book home collection',
                      icon: Icons.arrow_forward,
                      onPressed: () => context.go(Routes.exploreTab(ExploreTab.tests)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Perk extends StatelessWidget {
  const _Perk({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(8, 5, 10, 5),
      decoration: BoxDecoration(
        color: context.isDark ? Colors.white.withValues(alpha: 0.06) : Colors.white.withValues(alpha: 0.8),
        borderRadius: BorderRadius.circular(Radii.pill),
        border: Border.all(color: context.tokens.cardBorder),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: context.colors.primary),
          const SizedBox(width: 5),
          Text(label, style: context.text.labelMedium),
        ],
      ),
    );
  }
}

class _QuickActions extends ConsumerWidget {
  const _QuickActions();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final aiEnabled = ref.watch(siteSettingsProvider).value?.aiChatEnabled ?? true;
    final actions = [
      (
        Icons.biotech_outlined,
        'Book a test',
        context.isDark ? Brand.sky : Brand.blue,
        () => context.go(Routes.exploreTab(ExploreTab.tests)),
      ),
      (
        Icons.inventory_2_outlined,
        'Health packages',
        Brand.mint,
        () => context.go(Routes.exploreTab(ExploreTab.packages)),
      ),
      (Icons.upload_file_outlined, 'Upload prescription', Brand.coral, () => context.push(Routes.prescriptions)),
      (Icons.description_outlined, 'My reports', Brand.lilac, () => context.go(Routes.bookings)),
      (Icons.location_on_outlined, 'Find a centre', Brand.sky, () => context.push(Routes.centers)),
      if (aiEnabled) (Icons.auto_awesome_outlined, 'Ask assistant', Brand.peach, () => context.push(Routes.assistant)),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final largeText = MediaQuery.textScalerOf(context).scale(1) > 1.3;
          final columns = constraints.maxWidth > 560 ? 6 : (largeText ? 2 : 3);
          final width = (constraints.maxWidth - (columns - 1) * 10) / columns;
          return Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final (icon, label, color, onTap) in actions)
                SizedBox(
                  width: width,
                  child: BrandCard(
                    onTap: onTap,
                    padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
                    child: Column(
                      children: [
                        IconTile(
                          icon: icon,
                          color: Theme.of(context).brightness == Brightness.dark
                              ? Color.lerp(color, Colors.white, 0.35)
                              : Color.lerp(color, Colors.black, 0.25),
                        ),
                        const SizedBox(height: 8),
                        // Room for two lines on every tile so a row stays even.
                        ConstrainedBox(
                          constraints: BoxConstraints(
                            minHeight: MediaQuery.textScalerOf(context)
                                .scale(2 * (context.text.labelMedium?.fontSize ?? 12) * 1.45),
                          ),
                          child: Text(
                            label,
                            textAlign: TextAlign.center,
                            style: context.text.labelMedium?.copyWith(fontWeight: FontWeight.w700, height: 1.35),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _FeaturedPackages extends ConsumerWidget {
  const _FeaturedPackages();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final packages = ref.watch(featuredPackagesProvider);
    if (packages.value?.isEmpty ?? false) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SectionHeader(
          title: 'Popular health packages',
          actionLabel: 'See all',
          onAction: () => context.go(Routes.exploreTab(ExploreTab.packages)),
        ),
        packages.when(
          loading: () => const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: SkeletonBox(height: 180)),
          error: (e, _) => ErrorState(error: e, compact: true, onRetry: () => ref.invalidate(featuredPackagesProvider)),
          data: (list) => list.isEmpty
              ? const SizedBox.shrink()
              // Sized to the tallest card so long names and large text
              // never clip (the featured list is short by design).
              : SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (var i = 0; i < list.length; i++) ...[
                          if (i > 0) const SizedBox(width: 12),
                          PackageCard(package: list[i], width: 290),
                        ],
                      ],
                    ),
                  ),
                ),
        ),
      ],
    );
  }
}

class _Specialities extends ConsumerWidget {
  const _Specialities();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final specialities = ref.watch(specialitiesProvider);
    return specialities.maybeWhen(
      data: (list) => list.isEmpty
          ? const SizedBox.shrink()
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(
                  title: 'Browse by speciality',
                  actionLabel: 'See all',
                  onAction: () => context.go(Routes.exploreTab(ExploreTab.specialities)),
                ),
                SizedBox(
                  height: 168 * MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 1.5),
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (_, i) => SizedBox(width: 150, child: SpecialityCard(speciality: list[i])),
                  ),
                ),
              ],
            ),
      orElse: () => const SizedBox.shrink(),
    );
  }
}

class _Doctors extends ConsumerWidget {
  const _Doctors();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final doctors = ref.watch(doctorsProvider);
    return doctors.maybeWhen(
      data: (list) => list.isEmpty
          ? const SizedBox.shrink()
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(
                  title: 'Our doctors',
                  actionLabel: 'See all',
                  onAction: () => context.push(Routes.doctors),
                ),
                SizedBox(
                  height: 200 * MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 1.5),
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (_, i) {
                      final d = list[i];
                      return SizedBox(
                        width: 140,
                        child: Card(
                          child: InkWell(
                            onTap: () => context.push(Routes.doctor(d.slug)),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Expanded(
                                  child: NetImage(d.photo, semanticLabel: d.name, fallbackIcon: Icons.person_outline),
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(10),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        d.name,
                                        style: context.text.labelLarge,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      if (d.qualification != null)
                                        Text(
                                          d.qualification!,
                                          style: context.text.labelSmall?.copyWith(
                                            color: context.colors.onSurfaceVariant,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
      orElse: () => const SizedBox.shrink(),
    );
  }
}

class _Reviews extends ConsumerWidget {
  const _Reviews();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reviews = ref.watch(reviewsProvider);
    return reviews.maybeWhen(
      data: (page) => page.items.isEmpty
          ? const SizedBox.shrink()
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionHeader(title: 'What patients say'),
                SizedBox(
                  height: 150 * MediaQuery.textScalerOf(context).scale(1).clamp(1.0, 1.6),
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: page.items.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (_, i) {
                      final r = page.items[i];
                      return SizedBox(
                        width: 270,
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Semantics(
                                  label: 'Rated ${r.rating} out of 5',
                                  excludeSemantics: true,
                                  child: Row(
                                    children: [
                                      for (var s = 0; s < 5; s++)
                                        Icon(
                                          s < r.rating ? Icons.star_rounded : Icons.star_outline_rounded,
                                          size: 18,
                                          color: const Color(0xFFF4B740),
                                        ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Expanded(
                                  child: Text(r.content, style: context.text.bodyMedium, overflow: TextOverflow.fade),
                                ),
                                Text(r.authorName, style: context.text.labelMedium),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
      orElse: () => const SizedBox.shrink(),
    );
  }
}

class _HelpCard extends StatelessWidget {
  const _HelpCard({required this.settings});

  final SiteSettings? settings;

  @override
  Widget build(BuildContext context) {
    final s = settings;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 28, 16, 0),
      child: BrandCard(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const IconTile(icon: Icons.support_agent_rounded),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Need help booking?', style: context.text.titleMedium),
                      const SizedBox(height: 2),
                      Text(
                        'Talk to the QXL team, or browse answers to common questions.',
                        style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                if (s?.phoneE164 != null) ...[
                  Expanded(
                    child: _HelpAction(
                      icon: Icons.call_outlined,
                      label: 'Call',
                      onTap: () => Launch.phone(context, s!.phoneE164!),
                    ),
                  ),
                  const SizedBox(width: 10),
                ],
                if (s?.whatsappNumber != null) ...[
                  Expanded(
                    child: _HelpAction(
                      icon: Icons.chat_outlined,
                      label: 'WhatsApp',
                      onTap: () => Launch.whatsapp(context, s!.whatsappNumber!),
                    ),
                  ),
                  const SizedBox(width: 10),
                ],
                Expanded(
                  child: _HelpAction(
                    icon: Icons.help_outline_rounded,
                    label: 'FAQs',
                    onTap: () => context.push(Routes.faqs),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _HelpAction extends StatelessWidget {
  const _HelpAction({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(16);
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      child: Material(
        color: context.colors.secondaryContainer,
        borderRadius: radius,
        child: InkWell(
          borderRadius: radius,
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 22, color: context.colors.onSecondaryContainer),
                const SizedBox(height: 6),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.labelLarge?.copyWith(color: context.colors.onSecondaryContainer),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _InboxButton extends ConsumerWidget {
  const _InboxButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final unread = ref.watch(inboxProvider).value?.unread ?? 0;
    return GlassIconButton(
      icon: Icons.notifications_none_rounded,
      tooltip: unread > 0 ? 'Notifications, $unread unread' : 'Notifications',
      badge: unread,
      onPressed: () => context.push(Routes.inbox),
    );
  }
}

/// The patient's next or in-progress home collection, front and centre.
class _ActiveVisitBanner extends ConsumerWidget {
  const _ActiveVisitBanner();

  static const _done = {'cancelled', 'report_ready', 'unsuccessful'};

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final visits = ref.watch(myVisitsProvider).value ?? const [];
    final active = visits.where((v) => !_done.contains(v.stage)).toList()
      ..sort((a, b) => (a.isLive ? 0 : 1).compareTo(b.isLive ? 0 : 1));
    if (active.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: VisitCard(visit: active.first, highlight: true),
    );
  }
}
