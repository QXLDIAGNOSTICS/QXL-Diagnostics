import 'dart:ui' show ImageFilter;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../network/api_exception.dart';
import '../theme/app_theme.dart';
import 'glass.dart';

/// Renders an [AsyncValue] with consistent loading, error+retry and data
/// states. Keeps showing previous data while refreshing.
class AsyncValueView<T> extends StatelessWidget {
  const AsyncValueView({
    super.key,
    required this.value,
    required this.data,
    this.onRetry,
    this.loading,
    this.compact = false,
  });

  final AsyncValue<T> value;
  final Widget Function(T data) data;
  final VoidCallback? onRetry;
  final Widget? loading;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    // A failed background refresh keeps the last data on screen (screens
    // that poll say when it's stale) instead of swapping in an error page.
    return value.when(
      skipError: true,
      data: data,
      loading: () => loading ?? const LoadingState(),
      error: (error, _) => ErrorState(error: error, onRetry: onRetry, compact: compact),
    );
  }
}

class LoadingState extends StatelessWidget {
  const LoadingState({super.key, this.label = 'Loading'});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Semantics(
          label: label,
          child: const SizedBox(width: 32, height: 32, child: CircularProgressIndicator(strokeWidth: 3)),
        ),
      ),
    );
  }
}

/// Large status illustration: an icon on a soft gradient disc with a halo.
class _StateIcon extends StatelessWidget {
  const _StateIcon({required this.icon, required this.color});

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    return ExcludeSemantics(
      child: Container(
        width: 112,
        height: 112,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [
              color.withValues(alpha: dark ? 0.20 : 0.12),
              color.withValues(alpha: 0),
            ],
          ),
        ),
        alignment: Alignment.center,
        child: Container(
          width: 76,
          height: 76,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                color.withValues(alpha: dark ? 0.30 : 0.16),
                color.withValues(alpha: dark ? 0.14 : 0.06),
              ],
            ),
            border: Border.all(color: color.withValues(alpha: dark ? 0.30 : 0.14)),
          ),
          child: Icon(icon, size: 34, color: color),
        ),
      ),
    );
  }
}

class ErrorState extends StatelessWidget {
  const ErrorState({super.key, required this.error, this.onRetry, this.compact = false});

  final Object error;
  final VoidCallback? onRetry;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final api = error is ApiException ? error as ApiException : null;
    final offline = api?.kind == ApiErrorKind.offline || api?.kind == ApiErrorKind.timeout;
    final message = describeError(error);
    if (compact) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
          decoration: BoxDecoration(
            color: context.colors.errorContainer.withValues(alpha: context.isDark ? 0.5 : 0.6),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              Icon(offline ? LucideIcons.wifiOff : LucideIcons.circleAlert, color: context.colors.error, size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text(
                    message,
                    style: context.text.bodyMedium?.copyWith(color: context.colors.onErrorContainer),
                  ),
                ),
              ),
              if (onRetry != null) TextButton(onPressed: onRetry, child: const Text('Retry')),
            ],
          ),
        ),
      );
    }
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _StateIcon(
              icon: offline ? LucideIcons.wifiOff : LucideIcons.cloudOff,
              color: offline ? context.colors.onSurfaceVariant : context.colors.error,
            ),
            const SizedBox(height: 12),
            Text(
              offline ? "Can't reach QXL" : 'Something went wrong',
              style: context.text.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 320),
              child: Text(
                message,
                style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                textAlign: TextAlign.center,
              ),
            ),
            if (onRetry != null) ...[
              const SizedBox(height: 20),
              FilledButton.tonalIcon(
                style: QxlButtons.tonal(context),
                onPressed: onRetry,
                icon: const Icon(LucideIcons.refreshCw),
                label: const Text('Try again'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.icon, required this.title, this.message, this.action});

  final IconData icon;
  final String title;
  final String? message;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _StateIcon(icon: icon, color: context.colors.primary),
            const SizedBox(height: 12),
            Text(title, style: context.text.titleMedium, textAlign: TextAlign.center),
            if (message != null) ...[
              const SizedBox(height: 6),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 320),
                child: Text(
                  message!,
                  style: context.text.bodyMedium?.copyWith(color: context.colors.onSurfaceVariant),
                  textAlign: TextAlign.center,
                ),
              ),
            ],
            if (action != null) ...[const SizedBox(height: 20), action!],
          ],
        ),
      ),
    );
  }
}

/// Drives the shimmer sweep shared by every [SkeletonBox] below it, so a
/// screen of placeholders runs one animation instead of one per box.
class Shimmer extends StatefulWidget {
  const Shimmer({super.key, required this.child});

  final Widget child;

  static _ShimmerState? _of(BuildContext context) => context.findAncestorStateOfType<_ShimmerState>();

  @override
  State<Shimmer> createState() => _ShimmerState();
}

class _ShimmerState extends State<Shimmer> with SingleTickerProviderStateMixin {
  late final AnimationController controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1400),
  )..repeat();

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(child: widget.child);
}

/// Placeholder block with a soft shimmer. Reuses an ancestor [Shimmer]'s
/// animation when there is one.
class SkeletonBox extends StatefulWidget {
  const SkeletonBox({super.key, this.height = 16, this.width, this.radius = 12});

  final double height;
  final double? width;
  final double radius;

  @override
  State<SkeletonBox> createState() => _SkeletonBoxState();
}

class _SkeletonBoxState extends State<SkeletonBox> with SingleTickerProviderStateMixin {
  AnimationController? _own;

  Animation<double> _animation(BuildContext context) {
    final shared = Shimmer._of(context);
    if (shared != null) return shared.controller;
    return _own ??= AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))..repeat();
  }

  @override
  void dispose() {
    _own?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tokens = context.tokens;
    final reduceMotion = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final box = BorderRadius.circular(widget.radius);
    if (reduceMotion) {
      return ExcludeSemantics(
        child: Container(
          height: widget.height,
          width: widget.width,
          decoration: BoxDecoration(color: tokens.skeleton, borderRadius: box),
        ),
      );
    }
    final animation = _animation(context);
    return ExcludeSemantics(
      child: AnimatedBuilder(
        animation: animation,
        builder: (context, _) {
          final t = animation.value * 3 - 1; // sweep from -1 to 2
          return Container(
            height: widget.height,
            width: widget.width,
            decoration: BoxDecoration(
              borderRadius: box,
              gradient: LinearGradient(
                begin: Alignment(t - 1, -0.3),
                end: Alignment(t + 1, 0.3),
                colors: [tokens.skeleton, tokens.skeletonHighlight, tokens.skeleton],
                stops: const [0.25, 0.5, 0.75],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Card-shaped placeholder: icon tile, two text lines and a chip, matching
/// the list cards it stands in for.
class SkeletonCard extends StatelessWidget {
  const SkeletonCard({super.key, this.height = 96});

  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      padding: const EdgeInsets.all(16),
      decoration: glassDecoration(context),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SkeletonBox(width: 44, height: 44, radius: 14),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SkeletonBox(height: 14, width: 160, radius: 7),
                const SizedBox(height: 10),
                const SkeletonBox(height: 12, radius: 6),
                if (height >= 96) ...[const Spacer(), const SkeletonBox(height: 20, width: 84, radius: 10)],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class SkeletonList extends StatelessWidget {
  const SkeletonList({super.key, this.count = 6, this.itemHeight = 96});

  final int count;
  final double itemHeight;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Loading',
      child: Shimmer(
        child: ListView.separated(
          physics: const NeverScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          itemCount: count,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonCard(height: itemHeight < 72 ? 72 : itemHeight),
        ),
      ),
    );
  }
}

enum SnackTone { info, success, error }

/// One short message at the bottom of the screen as a frosted-glass toast
/// (replacing any toast already showing). [tone] picks the icon and tint;
/// [actionLabel] + [onAction] add one action button inside the toast.
void showSnack(
  BuildContext context,
  String message, {
  SnackTone tone = SnackTone.info,
  String? actionLabel,
  VoidCallback? onAction,
  Duration? duration,
}) {
  final messenger = ScaffoldMessenger.maybeOf(context);
  if (messenger == null) return;
  messenger
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        persist: false,
        duration: duration ?? Duration(seconds: actionLabel != null || tone == SnackTone.error ? 6 : 3),
        backgroundColor: Colors.transparent,
        elevation: 0,
        padding: EdgeInsets.zero,
        content: _GlassToast(
          message: message,
          tone: tone,
          actionLabel: actionLabel,
          onAction: onAction == null
              ? null
              : () {
                  messenger.hideCurrentSnackBar();
                  onAction();
                },
        ),
      ),
    );
}

class _GlassToast extends StatelessWidget {
  const _GlassToast({required this.message, required this.tone, this.actionLabel, this.onAction});

  final String message;
  final SnackTone tone;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDark;
    final (icon, accent) = switch (tone) {
      SnackTone.success => (LucideIcons.circleCheck, dark ? const Color(0xFF7FE0A8) : const Color(0xFF0E8A4F)),
      SnackTone.error => (LucideIcons.circleAlert, dark ? const Color(0xFFFF9A8F) : const Color(0xFFC62828)),
      SnackTone.info => (LucideIcons.info, dark ? const Color(0xFF8AB4FF) : const Color(0xFF1F5FD6)),
    };
    final ink = dark ? Colors.white : const Color(0xFF0B1B33);
    final radius = BorderRadius.circular(18);
    return Semantics(
      liveRegion: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: radius,
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: dark ? 0.35 : 0.16), blurRadius: 24, offset: const Offset(0, 8))],
        ),
        child: ClipRRect(
          borderRadius: radius,
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
            child: DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: radius,
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: dark
                      ? [const Color(0xCC1B2B4A), const Color(0xB3101A30)]
                      : [const Color(0xF2FFFFFF), const Color(0xE0EEF3FF)],
                ),
                border: Border.all(color: (dark ? Colors.white : accent).withValues(alpha: dark ? 0.16 : 0.22)),
              ),
              child: Padding(
                padding: EdgeInsets.fromLTRB(14, 10, onAction == null ? 16 : 6, 10),
                child: Row(
                  children: [
                    Icon(icon, size: 20, color: accent),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        message,
                        style: context.text.bodyMedium?.copyWith(color: ink, fontWeight: FontWeight.w600, height: 1.3),
                      ),
                    ),
                    if (onAction != null && actionLabel != null)
                      TextButton(
                        onPressed: onAction,
                        style: TextButton.styleFrom(
                          foregroundColor: accent,
                          textStyle: context.text.labelLarge?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        child: Text(actionLabel!),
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

/// Large outcome badge (success, pending, failure) with a soft halo that
/// pops in once; static when animations are disabled.
class OutcomeBadge extends StatelessWidget {
  const OutcomeBadge({super.key, required this.icon, required this.color});

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final badge = Container(
      width: 132,
      height: 132,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: RadialGradient(colors: [color.withValues(alpha: 0.22), color.withValues(alpha: 0)]),
      ),
      alignment: Alignment.center,
      child: Container(
        width: 88,
        height: 88,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color.lerp(color, Colors.white, 0.15)!, color],
          ),
          boxShadow: [BoxShadow(color: color.withValues(alpha: 0.35), blurRadius: 24, offset: const Offset(0, 10))],
        ),
        child: Icon(icon, size: 46, color: Colors.white),
      ),
    );
    if (reduce) return ExcludeSemantics(child: badge);
    return ExcludeSemantics(
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.6, end: 1),
        duration: const Duration(milliseconds: 520),
        curve: Curves.easeOutBack,
        builder: (context, v, child) => Opacity(
          opacity: ((v - 0.6) / 0.4).clamp(0.0, 1.0),
          child: Transform.scale(scale: v, child: child),
        ),
        child: badge,
      ),
    );
  }
}
