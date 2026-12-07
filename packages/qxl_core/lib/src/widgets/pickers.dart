import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';
import 'glass.dart';

/// Date pill for horizontal day pickers: weekday, day number and month.
class DayPill extends StatelessWidget {
  const DayPill({super.key, required this.day, required this.selected, required this.onTap, this.isToday = false});

  final DateTime day;
  final bool selected;
  final bool isToday;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final bg = selected
        ? context.tokens.buttonFill
        : (context.isDark ? const Color(0x1AFFFFFF) : const Color(0x99FFFFFF));
    final fg = selected ? Colors.white : context.colors.onSurface;
    final sub = selected ? Colors.white.withValues(alpha: 0.85) : context.colors.onSurfaceVariant;
    return Semantics(
      button: true,
      selected: selected,
      label: DateFormat('EEEE d MMMM').format(day),
      excludeSemantics: true,
      child: AnimatedContainer(
        duration: Motion.fast,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: context.tokens.buttonFill.withValues(alpha: 0.35),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ]
              : null,
        ),
        child: Material(
          color: bg,
          borderRadius: BorderRadius.circular(18),
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: onTap,
            child: SizedBox(
              width: 62,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    isToday ? 'Today' : DateFormat('EEE').format(day),
                    style: context.text.labelSmall?.copyWith(color: sub),
                  ),
                  Text('${day.day}', style: context.text.titleLarge?.copyWith(color: fg)),
                  Text(DateFormat('MMM').format(day), style: context.text.labelSmall?.copyWith(color: sub)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Grouped form section on a card, with an optional leading icon.
class FormSectionCard extends StatelessWidget {
  const FormSectionCard({super.key, required this.title, required this.child, this.icon, this.trailing});

  final String title;
  final IconData? icon;
  final Widget child;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Container(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 18),
        decoration: glassDecoration(context),
        // Tiles inside paint their ink on this transparent Material.
        child: Material(
          type: MaterialType.transparency,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  if (icon != null) ...[Icon(icon, size: 20, color: context.colors.primary), const SizedBox(width: 8)],
                  Expanded(
                    child: Semantics(header: true, child: Text(title, style: context.text.titleMedium)),
                  ),
                  ?trailing,
                ],
              ),
              const SizedBox(height: 12),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

/// Horizontal stage tracker: connected dots, done steps ticked, the current
/// step highlighted. [onDark] draws it for a gradient card.
class StepTracker extends StatelessWidget {
  const StepTracker({super.key, required this.steps, required this.current, this.onDark = false});

  final List<String> steps;

  /// Index of the current step; -1 when none has started.
  final int current;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final done = onDark ? const Color(0xFF7FE0A8) : context.status.success;
    final idle = onDark ? Colors.white.withValues(alpha: 0.18) : context.colors.outlineVariant;
    Widget line(bool active) => Container(
      height: 3,
      decoration: BoxDecoration(color: active ? done : idle, borderRadius: BorderRadius.circular(2)),
    );
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (var i = 0; i < steps.length; i++)
          Expanded(
            child: Semantics(
              label: '${steps[i]}, ${i < current ? 'done' : (i == current ? 'current step' : 'pending')}',
              excludeSemantics: true,
              child: Column(
                children: [
                  SizedBox(
                    height: 26,
                    child: Row(
                      children: [
                        Expanded(child: i == 0 ? const SizedBox() : line(i <= current)),
                        _StepDot(state: i < current ? 2 : (i == current ? 1 : 0), onDark: onDark, done: done),
                        Expanded(child: i == steps.length - 1 ? const SizedBox() : line(i < current)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),
                  _StepLabel(
                    text: steps[i],
                    style: context.text.labelSmall?.copyWith(
                      color: onDark
                          ? (i <= current ? Colors.white : Colors.white.withValues(alpha: 0.6))
                          : (i <= current ? context.colors.onSurface : context.colors.onSurfaceVariant),
                      fontWeight: i == current ? FontWeight.w800 : FontWeight.w600,
                      height: 1.2,
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// A step name that wraps between words but never inside one: on narrow
/// screens the font shrinks (to a floor) until the longest word fits, so
/// "Collected" doesn't become "Collecte / d".
class _StepLabel extends StatelessWidget {
  const _StepLabel({required this.text, required this.style});

  final String text;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final base = style ?? DefaultTextStyle.of(context).style;
        final scaler = MediaQuery.textScalerOf(context);
        var size = base.fontSize ?? 11;
        final longest = text.split(' ').reduce((a, b) => a.length >= b.length ? a : b);
        while (size > 8.5) {
          final painter = TextPainter(
            text: TextSpan(text: longest, style: base.copyWith(fontSize: size)),
            textDirection: Directionality.of(context),
            textScaler: scaler,
            maxLines: 1,
          )..layout();
          final fits = painter.width <= constraints.maxWidth - 2;
          painter.dispose();
          if (fits) break;
          size -= 0.5;
        }
        return Text(
          text,
          textAlign: TextAlign.center,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: base.copyWith(fontSize: size),
        );
      },
    );
  }
}

/// 0 = pending, 1 = current, 2 = done.
class _StepDot extends StatelessWidget {
  const _StepDot({required this.state, required this.onDark, required this.done});

  final int state;
  final bool onDark;
  final Color done;

  @override
  Widget build(BuildContext context) {
    final ring = onDark ? Colors.white : context.tokens.buttonFill;
    return switch (state) {
      2 => Container(
        width: 22,
        height: 22,
        decoration: BoxDecoration(color: done, shape: BoxShape.circle),
        child: Icon(LucideIcons.check, size: 15, color: onDark ? Brand.navyDeep : Colors.white),
      ),
      1 => Container(
        width: 26,
        height: 26,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: onDark ? Colors.white : ring.withValues(alpha: 0.15),
          border: onDark ? null : Border.all(color: ring, width: 2),
          boxShadow: [BoxShadow(color: ring.withValues(alpha: 0.4), blurRadius: 12, spreadRadius: 1)],
        ),
        alignment: Alignment.center,
        child: Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(color: onDark ? Brand.sky : ring, shape: BoxShape.circle),
        ),
      ),
      _ => Container(
        width: 18,
        height: 18,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(
            color: onDark ? Colors.white.withValues(alpha: 0.35) : context.colors.outline.withValues(alpha: 0.6),
            width: 2,
          ),
        ),
      ),
    };
  }
}

/// Slot chip text: the time window, plus a short muted note such as
/// "2 left", "Full" or "Closed".
class SlotChipLabel extends StatelessWidget {
  const SlotChipLabel({super.key, required this.label, this.hint});

  final String label;
  final String? hint;

  @override
  Widget build(BuildContext context) {
    if (hint == null) return Text(label);
    return Semantics(
      label: '$label, $hint',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label),
          const SizedBox(width: 6),
          Text(
            hint!,
            style: context.text.labelMedium?.copyWith(
              color: hint!.endsWith('left') ? context.status.warning : context.colors.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}
