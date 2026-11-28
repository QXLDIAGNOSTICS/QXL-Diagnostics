import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'package:qxl_core/qxl_core.dart';

import '../../data/providers.dart';
import '../../routing/router.dart';
import '../auth/auth_controller.dart';

class AccountScreen extends ConsumerWidget {
  const AccountScreen({super.key});

  Future<void> _signOut(BuildContext context, WidgetRef ref) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text('You can sign in again any time with your mobile number.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Sign out')),
        ],
      ),
    );
    if (ok != true) return;
    await ref.read(authControllerProvider.notifier).signOut();
    if (context.mounted) showSnack(context, 'Signed out');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    final user = auth.value;
    final settings = ref.watch(siteSettingsProvider).value;
    final config = ref.watch(appConfigProvider);

    final initial = user == null || user.displayName.isEmpty ? '?' : user.displayName.characters.first.toUpperCase();
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          HeroSliverAppBar(
            title: const Text('Account'),
            expandedContentHeight: user == null ? 150 : 96,
            actions: [
              if (user != null)
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: GlassIconButton(
                    icon: Icons.edit_outlined,
                    tooltip: 'Edit profile',
                    onPressed: () => context.push(Routes.profile),
                  ),
                ),
            ],
            expanded: auth.isLoading && user == null
                ? const Align(
                    alignment: Alignment.centerLeft,
                    child: SizedBox(
                      width: 28,
                      height: 28,
                      child: CircularProgressIndicator(strokeWidth: 3, color: Colors.white),
                    ),
                  )
                : auth.hasError && user == null
                ? Row(
                    children: [
                      const Icon(Icons.cloud_off_rounded),
                      const SizedBox(width: 10),
                      Expanded(child: Text(describeError(auth.error!), maxLines: 2, overflow: TextOverflow.ellipsis)),
                      TextButton(
                        style: TextButton.styleFrom(foregroundColor: Colors.white),
                        onPressed: () => ref.read(authControllerProvider.notifier).reload(),
                        child: const Text('Retry'),
                      ),
                    ],
                  )
                : user == null
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('Welcome to QXL', style: context.text.titleLarge?.copyWith(color: Colors.white)),
                      const SizedBox(height: 4),
                      Text(
                        'Sign in to see your bookings, reports and prescriptions.',
                        style: context.text.bodyMedium?.copyWith(color: Colors.white.withValues(alpha: 0.8)),
                      ),
                      const SizedBox(height: 16),
                      GradientButton(
                        onDark: true,
                        height: 50,
                        icon: Icons.login_rounded,
                        label: 'Sign in with mobile number',
                        onPressed: () => context.push(Routes.login),
                      ),
                    ],
                  )
                : Row(
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: const LinearGradient(colors: [Brand.sky, Brand.teal]),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.5), width: 2),
                        ),
                        child: Text(
                          initial,
                          style: context.text.headlineSmall?.copyWith(color: Colors.white, fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              user.displayName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: context.text.titleLarge?.copyWith(color: Colors.white),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              user.phone,
                              style: context.text.bodyMedium?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
                            ),
                            if (user.email != null)
                              Text(
                                user.email!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.text.bodySmall?.copyWith(color: Colors.white.withValues(alpha: 0.7)),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
          ),
          SliverList.list(
            children: [
              const SizedBox(height: 8),
              if (user != null && user.needsProfile)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                  child: BrandCard(
                    color: context.status.warningContainer,
                    borderColor: Colors.transparent,
                    onTap: () => context.push(Routes.profile),
                    child: Row(
                      children: [
                        IconTile(icon: Icons.badge_outlined, color: context.status.warning, size: 40),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Complete your profile', style: context.text.titleSmall),
                              Text(
                                'Add your name so it appears on bookings and reports.',
                                style: context.text.bodySmall?.copyWith(color: context.colors.onSurfaceVariant),
                              ),
                            ],
                          ),
                        ),
                        Icon(Icons.chevron_right_rounded, color: context.status.warning),
                      ],
                    ),
                  ),
                ),
              _Group(
                title: 'Health',
                tiles: [
                  _Tile(Icons.event_note_outlined, 'My bookings & reports', () => context.go(Routes.bookings)),
                  _Tile(Icons.description_outlined, 'My reports', () => context.push(Routes.reports)),
                  _Tile(Icons.family_restroom_outlined, 'Family members', () => context.push(Routes.profiles)),
                  _Tile(Icons.home_work_outlined, 'Saved addresses', () => context.push(Routes.addresses)),
                  _Tile(Icons.notifications_none, 'Notifications', () => context.push(Routes.inbox)),
                  _Tile(Icons.upload_file_outlined, 'Prescriptions', () => context.push(Routes.prescriptions)),
                  if (settings?.aiChatEnabled ?? true)
                    _Tile(Icons.auto_awesome_outlined, 'QXL Assistant', () => context.push(Routes.assistant)),
                ],
              ),
              _Group(
                title: 'Explore',
                tiles: [
                  _Tile(Icons.location_on_outlined, 'Centres', () => context.push(Routes.centers)),
                  _Tile(Icons.medical_information_outlined, 'Our doctors', () => context.push(Routes.doctors)),
                  _Tile(Icons.article_outlined, 'Health articles', () => context.push(Routes.blog)),
                ],
              ),
              _Group(
                title: 'Help',
                tiles: [
                  _Tile(Icons.help_outline, 'FAQs', () => context.push(Routes.faqs)),
                  _Tile(Icons.mail_outline, 'Contact us', () => context.push(Routes.contact)),
                  if (settings?.phoneE164 != null)
                    _Tile(
                      Icons.call_outlined,
                      'Call ${settings!.phoneDisplay ?? settings.phoneE164!}',
                      () => Launch.phone(context, settings.phoneE164!),
                    ),
                ],
              ),
              _Group(
                title: 'Legal',
                tiles: [
                  _Tile(
                    Icons.privacy_tip_outlined,
                    'Privacy policy',
                    () => Launch.web(context, config.privacyPolicyUrl),
                  ),
                  _Tile(Icons.gavel_outlined, 'Terms of use', () => Launch.web(context, config.termsUrl)),
                  _Tile(
                    Icons.receipt_long_outlined,
                    'Payment & refund terms',
                    () => Launch.web(context, config.paymentTermsUrl),
                  ),
                  _Tile(Icons.info_outline, 'About this app', () => context.push(Routes.about)),
                ],
              ),
              if (user != null)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: context.colors.error,
                      side: BorderSide(color: context.colors.error.withValues(alpha: 0.4)),
                    ),
                    onPressed: () => _signOut(context, ref),
                    icon: const Icon(Icons.logout_rounded),
                    label: const Text('Sign out'),
                  ),
                ),
              SizedBox(height: context.bottomClearance),
            ],
          ),
        ],
      ),
    );
  }
}

class _Tile {
  const _Tile(this.icon, this.label, this.onTap);
  final IconData icon;
  final String label;
  final VoidCallback onTap;
}

class _Group extends StatelessWidget {
  const _Group({required this.title, required this.tiles});

  final String title;
  final List<_Tile> tiles;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 6, bottom: 8),
            child: Semantics(
              header: true,
              child: Text(
                title.toUpperCase(),
                style: context.text.labelMedium?.copyWith(
                  color: context.colors.onSurfaceVariant,
                  letterSpacing: 1.1,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
          Card(
            child: Column(
              children: [
                for (var i = 0; i < tiles.length; i++) ...[
                  if (i > 0) const Divider(indent: 68, endIndent: 16),
                  ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14),
                    shape: const RoundedRectangleBorder(),
                    leading: IconTile(icon: tiles[i].icon, size: 38),
                    title: Text(tiles[i].label),
                    trailing: Icon(Icons.chevron_right_rounded, color: context.colors.outline),
                    onTap: tiles[i].onTap,
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
