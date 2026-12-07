import 'package:flutter/services.dart';
import 'package:cupertino_ui/cupertino_ui.dart' show CupertinoPageTransitionsBuilder;
import 'package:material_ui/material_ui.dart';

import '../widgets/backdrop.dart';
import '../widgets/frost.dart';

/// QXL brand palette — the official qxldiagnostics.com design tokens
/// (`public/qxl-design-tokens.css`): corporate navy, primary blue, light
/// blue surfaces, medical teal and the logo gold as a sparing accent.
///
/// These are fixed brand colours. Anything that must change between light
/// and dark mode is read from the theme instead ([ColorScheme],
/// [StatusColors], [QxlTokens]).
abstract final class Brand {
  /// `--qxl-corporate-navy` — headings, dark headers.
  static const navy = Color(0xFF082C61);
  static const navyDeep = Color(0xFF061F45);

  /// `--qxl-neutral-text` / `--qxl-muted-text`.
  static const text = Color(0xFF142A43);
  static const muted = Color(0xFF3E5068);

  /// `--qxl-primary-blue` — primary actions and links (7:1 on white).
  static const blue = Color(0xFF1055AE);
  static const blueDeep = Color(0xFF0C4590);

  /// `--qxl-light-blue` — tinted surfaces, selected states.
  static const blueSoft = Color(0xFFEAF6FF);

  /// Start of the "Book now" gradient (deepened from the site so white text
  /// stays above 4.5:1).
  static const sky = Color(0xFF1672C4);
  static const skySoft = Color(0xFFE6F3FD);

  /// `--qxl-medical-teal`.
  static const teal = Color(0xFF0B9B9A);

  /// `--qxl-logo-gold` — small highlights only. Never as text on white.
  static const gold = Color(0xFFD69A18);
  static const goldSoft = Color(0xFFFBF0D9);

  /// Accent for live/progress highlights.
  static const accent = sky;
  static const accentSoft = skySoft;

  /// `--qxl-surface-border` and the page canvas.
  static const border = Color(0xFFDCE8F5);
  static const canvas = Color(0xFFF4F8FD);

  static const ink = navy;

  // Logo ring colours, for category accents.
  static const coral = Color(0xFFF0475A);
  static const peach = Color(0xFFF58A1F);
  static const lilac = Color(0xFF7A4DFF);
  static const mint = teal;
  static const amber = Color(0xFFF59E0B);

  static const dots = [Color(0xFF1F7BFF), coral, lilac, Color(0xFF00A88F), peach];

  /// The website's call-to-action gradient.
  static const ctaGradient = LinearGradient(
    colors: [Color(0xFF2A62F5), Color(0xFF1838C4)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Hero headers: deep navy into the brand blue (white text ≥ 9:1).
  static const heroGradient = LinearGradient(
    colors: [Color(0xFF071A5C), Color(0xFF1238B8), Color(0xFF1E5BEA)],
    stops: [0, 0.55, 1],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Soft page-top wash behind headers.
  static const washGradient = LinearGradient(
    colors: [blueSoft, canvas],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  /// Dark header for the Collector app.
  static const fieldGradient = heroGradient;

  /// Card shadow (`--qxl-shadow-md`).
  static const cardShadow = [BoxShadow(color: Color(0x12082C61), blurRadius: 18, offset: Offset(0, 6))];

  /// A stable accent for a label (e.g. a category name).
  static Color accentFor(String key) => dots[key.codeUnits.fold(0, (a, b) => a + b) % dots.length];

  /// Font family bundled in qxl_core (Plus Jakarta Sans, SIL OFL).
  static const fontFamily = 'packages/qxl_core/PlusJakartaSans';
}

/// Spacing scale (8-point, from `--qxl-space-*`), plus the half steps used
/// inside dense components.
abstract final class Space {
  static const xxs = 4.0;
  static const xs = 8.0;
  static const sm = 12.0;
  static const md = 16.0;
  static const lg = 24.0;
  static const xl = 32.0;
  static const xxl = 48.0;

  /// Horizontal page gutter.
  static const page = 16.0;
}

/// Corner radii (`--qxl-radius-*`, extended for the app's larger surfaces).
abstract final class Radii {
  static const sm = 10.0;
  static const md = 14.0;
  static const lg = 20.0;
  static const xl = 28.0;
  static const pill = 999.0;

  static const card = BorderRadius.all(Radius.circular(lg));
  static const control = BorderRadius.all(Radius.circular(md));
  static const sheet = BorderRadius.vertical(top: Radius.circular(xl));
}

/// Motion durations; every animation respects the platform's reduce-motion
/// setting through [MediaQuery.disableAnimations].
abstract final class Motion {
  static const fast = Duration(milliseconds: 150);
  static const medium = Duration(milliseconds: 250);
  static const slow = Duration(milliseconds: 400);
  static const curve = Curves.easeOutCubic;
}

/// Semantic colours not covered by [ColorScheme].
@immutable
class StatusColors extends ThemeExtension<StatusColors> {
  const StatusColors({
    required this.success,
    required this.onSuccess,
    required this.successContainer,
    required this.warning,
    required this.warningContainer,
    required this.info,
    required this.infoContainer,
  });

  final Color success;
  final Color onSuccess;
  final Color successContainer;
  final Color warning;
  final Color warningContainer;
  final Color info;
  final Color infoContainer;

  static const light = StatusColors(
    success: Color(0xFF1E7A4C),
    onSuccess: Colors.white,
    successContainer: Color(0xFFDDF3E6),
    warning: Color(0xFF8A5300),
    warningContainer: Color(0xFFFFEBCC),
    info: Color(0xFF1F4FB8),
    infoContainer: Color(0xFFE4EEFD),
  );

  static const dark = StatusColors(
    success: Color(0xFF7FD8A4),
    onSuccess: Color(0xFF003920),
    successContainer: Color(0xFF123A28),
    warning: Color(0xFFFFC56B),
    warningContainer: Color(0xFF3D2A06),
    info: Color(0xFF9FC1FF),
    infoContainer: Color(0xFF142B52),
  );

  @override
  StatusColors copyWith() => this;

  @override
  StatusColors lerp(ThemeExtension<StatusColors>? other, double t) => t < 0.5 ? this : (other as StatusColors? ?? this);
}

/// Surface treatments that differ between light and dark mode: the glass
/// fills and edges, the page backdrop and elevation.
@immutable
class QxlTokens extends ThemeExtension<QxlTokens> {
  const QxlTokens({
    required this.canvas,
    required this.card,
    required this.cardBorder,
    required this.cardShadow,
    required this.glassFill,
    required this.glassBorder,
    required this.glassShadow,
    required this.chrome,
    required this.link,
    required this.heroGradient,
    required this.orbs,
    required this.buttonFill,
    required this.skeleton,
    required this.skeletonHighlight,
  });

  /// Page background.
  final Color canvas;

  /// Solid card fill and its hairline edge.
  final Color card;
  final Color cardBorder;
  final List<BoxShadow> cardShadow;

  /// Translucent fill for floating chrome (nav bar, action bars) drawn over
  /// a blur, and its edge.
  final Color glassFill;
  final Color glassBorder;
  final List<BoxShadow> glassShadow;

  /// Opaque fill for bars that do not blur (sheets, app bars).
  final Color chrome;

  /// Readable link / accent text on the canvas.
  final Color link;

  final Gradient heroGradient;

  /// Soft colour glows painted behind hero content.
  final List<Color> orbs;

  /// Solid filled-button colour (white text ≥ 4.5:1 in both modes).
  final Color buttonFill;

  final Color skeleton;
  final Color skeletonHighlight;

  static const light = QxlTokens(
    canvas: Color(0xFFE8F0FF),
    card: Color(0xB8FFFFFF),
    cardBorder: Color(0xD9FFFFFF),
    cardShadow: [BoxShadow(color: Color(0x101D3FB0), blurRadius: 22, offset: Offset(0, 10))],
    glassFill: Color(0xA6FFFFFF),
    glassBorder: Color(0xE6FFFFFF),
    glassShadow: [BoxShadow(color: Color(0x2E1D3FB0), blurRadius: 34, offset: Offset(0, 14))],
    chrome: Color(0xF5F6F9FF),
    link: Color(0xFF1A47C8),
    heroGradient: Brand.heroGradient,
    orbs: [Color(0xFF3D6BFF), Color(0xFF19C3F0), Color(0xFF8B5CFF), Color(0xFF14C2A3)],
    buttonFill: Color(0xFF1F4FE0),
    skeleton: Color(0x8CFFFFFF),
    skeletonHighlight: Color(0xF2FFFFFF),
  );

  static const dark = QxlTokens(
    canvas: Color(0xFF050B1D),
    card: Color(0x17FFFFFF),
    cardBorder: Color(0x26FFFFFF),
    cardShadow: [BoxShadow(color: Color(0x33000000), blurRadius: 22, offset: Offset(0, 10))],
    glassFill: Color(0x9E0B1530),
    glassBorder: Color(0x2EFFFFFF),
    glassShadow: [BoxShadow(color: Color(0x80000000), blurRadius: 34, offset: Offset(0, 14))],
    chrome: Color(0xF70C1631),
    link: Color(0xFF8AB4FF),
    heroGradient: LinearGradient(
      colors: [Color(0xFF071547), Color(0xFF1435A8), Color(0xFF1F55E0)],
      stops: [0, 0.55, 1],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    ),
    orbs: [Color(0xFF2E5BFF), Color(0xFF0090C0), Color(0xFF7A4DFF), Color(0xFF00A88F)],
    buttonFill: Color(0xFF2E5BFF),
    skeleton: Color(0x14FFFFFF),
    skeletonHighlight: Color(0x2EFFFFFF),
  );

  @override
  QxlTokens copyWith() => this;

  @override
  QxlTokens lerp(ThemeExtension<QxlTokens>? other, double t) => t < 0.5 ? this : (other as QxlTokens? ?? this);
}

/// Button styles that the theme cannot express per variant.
abstract final class QxlButtons {
  /// Soft tinted button for secondary actions (use with `FilledButton.tonal`).
  static ButtonStyle tonal(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final fg = dark ? Colors.white : scheme.primary;
    return FilledButton.styleFrom(
      backgroundColor: Colors.transparent,
      foregroundColor: fg,
      iconColor: fg,
      overlayColor: Colors.transparent,
      disabledBackgroundColor: scheme.onSurface.withValues(alpha: 0.08),
      backgroundBuilder: Frost.tonal,
    );
  }
}

extension ThemeX on BuildContext {
  ThemeData get theme => Theme.of(this);
  ColorScheme get colors => Theme.of(this).colorScheme;
  TextTheme get text => Theme.of(this).textTheme;
  StatusColors get status => Theme.of(this).extension<StatusColors>() ?? StatusColors.light;
  QxlTokens get tokens => Theme.of(this).extension<QxlTokens>() ?? QxlTokens.light;
  bool get isDark => Theme.of(this).brightness == Brightness.dark;

  /// Bottom padding a scroll view needs so its last item clears any
  /// floating bar (navigation, cart) and the system gesture area.
  double get bottomClearance => MediaQuery.paddingOf(this).bottom + Space.lg;
}

abstract final class AppTheme {
  static ThemeData light() => _build(
    const ColorScheme(
      brightness: Brightness.light,
      primary: Color(0xFF1F4FE0),
      onPrimary: Colors.white,
      primaryContainer: Color(0xFFE3F0FD),
      onPrimaryContainer: Brand.blueDeep,
      secondary: Brand.navy,
      onSecondary: Colors.white,
      secondaryContainer: Color(0xFFE6F1FC),
      onSecondaryContainer: Brand.navy,
      tertiary: Color(0xFF087F7E),
      onTertiary: Colors.white,
      tertiaryContainer: Color(0xFFD9F3F1),
      onTertiaryContainer: Color(0xFF004F4E),
      error: Color(0xFFB3261E),
      onError: Colors.white,
      errorContainer: Color(0xFFFCE4E2),
      onErrorContainer: Color(0xFF8C1D18),
      surface: Colors.white,
      onSurface: Brand.text,
      onSurfaceVariant: Brand.muted,
      outline: Color(0xFF8A9BB0),
      outlineVariant: Color(0xFFDDE7F3),
      surfaceContainerLowest: Colors.white,
      surfaceContainerLow: Color(0xFFF8FBFF),
      surfaceContainer: Color(0xFFF1F6FC),
      surfaceContainerHigh: Color(0xFFE9F1FA),
      surfaceContainerHighest: Color(0xFFE0EAF6),
      inverseSurface: Color(0xFF102542),
      onInverseSurface: Colors.white,
      inversePrimary: Color(0xFF8AB4FF),
      shadow: Color(0xFF082C61),
      scrim: Color(0xFF061F45),
      surfaceTint: Colors.transparent,
    ),
    StatusColors.light,
    QxlTokens.light,
  );

  static ThemeData dark() => _build(
    const ColorScheme(
      brightness: Brightness.dark,
      primary: Color(0xFF8AB4FF),
      onPrimary: Color(0xFF04224F),
      primaryContainer: Color(0xFF15305C),
      onPrimaryContainer: Color(0xFFD6E4FF),
      secondary: Color(0xFFA9C7F5),
      onSecondary: Color(0xFF0A2147),
      secondaryContainer: Color(0xFF16294A),
      onSecondaryContainer: Color(0xFFD6E4FF),
      tertiary: Color(0xFF5FD3C8),
      onTertiary: Color(0xFF003734),
      tertiaryContainer: Color(0xFF0B3B3A),
      onTertiaryContainer: Color(0xFFB4F0E9),
      error: Color(0xFFFFB4AB),
      onError: Color(0xFF690005),
      errorContainer: Color(0xFF4A1512),
      onErrorContainer: Color(0xFFFFDAD6),
      surface: Color(0xFF0C1729),
      onSurface: Color(0xFFE6EDF7),
      onSurfaceVariant: Color(0xFFA3B3C9),
      outline: Color(0xFF6B7F9B),
      outlineVariant: Color(0xFF1F3150),
      surfaceContainerLowest: Color(0xFF081222),
      surfaceContainerLow: Color(0xFF0E1A2E),
      surfaceContainer: Color(0xFF122036),
      surfaceContainerHigh: Color(0xFF172842),
      surfaceContainerHighest: Color(0xFF1E3150),
      inverseSurface: Color(0xFFE6EDF7),
      onInverseSurface: Color(0xFF0C1729),
      inversePrimary: Brand.blue,
      shadow: Colors.black,
      scrim: Colors.black,
      surfaceTint: Colors.transparent,
    ),
    StatusColors.dark,
    QxlTokens.dark,
  );

  static ThemeData _build(ColorScheme scheme, StatusColors status, QxlTokens tokens) {
    final base = ThemeData(colorScheme: scheme, useMaterial3: true, fontFamily: Brand.fontFamily);
    final t = base.textTheme;
    final text = t
        .copyWith(
          displaySmall: t.displaySmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.8),
          headlineLarge: t.headlineLarge?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.8),
          headlineMedium: t.headlineMedium?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.6),
          headlineSmall: t.headlineSmall?.copyWith(fontWeight: FontWeight.w700, letterSpacing: -0.4),
          titleLarge: t.titleLarge?.copyWith(fontWeight: FontWeight.w700, letterSpacing: -0.3, fontSize: 21),
          titleMedium: t.titleMedium?.copyWith(fontWeight: FontWeight.w700, letterSpacing: -0.1),
          titleSmall: t.titleSmall?.copyWith(fontWeight: FontWeight.w700),
          labelLarge: t.labelLarge?.copyWith(fontWeight: FontWeight.w700, letterSpacing: 0.1),
          labelMedium: t.labelMedium?.copyWith(fontWeight: FontWeight.w600),
          labelSmall: t.labelSmall?.copyWith(fontWeight: FontWeight.w600, letterSpacing: 0.2),
          bodyLarge: t.bodyLarge?.copyWith(height: 1.45),
          bodyMedium: t.bodyMedium?.copyWith(height: 1.45),
          bodySmall: t.bodySmall?.copyWith(height: 1.4),
        )
        .apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface);
    const card = Radii.card;
    const control = Radii.control;
    const pill = StadiumBorder();
    final light = scheme.brightness == Brightness.light;
    final buttonText = text.labelLarge?.copyWith(fontSize: 15, letterSpacing: 0.2);
    return base.copyWith(
      textTheme: text,
      // Pages are transparent: [QxlBackdrop] paints the colour field behind
      // every route (see [QxlPageTransitionsBuilder]).
      scaffoldBackgroundColor: Colors.transparent,
      canvasColor: tokens.chrome,
      extensions: [status, tokens],
      splashFactory: InkSparkle.splashFactory,
      visualDensity: VisualDensity.standard,
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        foregroundColor: scheme.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleSpacing: Space.md,
        systemOverlayStyle: light ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light,
        titleTextStyle: text.titleLarge?.copyWith(color: scheme.onSurface, fontSize: 20),
        iconTheme: IconThemeData(color: scheme.onSurface),
        actionsIconTheme: IconThemeData(color: scheme.onSurface),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        margin: EdgeInsets.zero,
        color: tokens.card,
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: card,
          side: BorderSide(color: tokens.cardBorder),
        ),
        clipBehavior: Clip.antiAlias,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(64, 52)),
          padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 22)),
          shape: const WidgetStatePropertyAll(pill),
          textStyle: WidgetStatePropertyAll(buttonText),
          elevation: const WidgetStatePropertyAll(0),
          // Filled buttons keep white text on brand blue in both modes.
          // Tonal buttons pass [QxlButtons.tonal] to use their own colours.
          // Frosted brand glass (see Frost.filled); the Material underneath
          // stays clear so the glass, gloss and glow show.
          backgroundColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.disabled) ? scheme.onSurface.withValues(alpha: 0.10) : Colors.transparent,
          ),
          backgroundBuilder: Frost.filled,
          foregroundColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.disabled) ? scheme.onSurface.withValues(alpha: 0.40) : Colors.white,
          ),
          iconColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.disabled) ? scheme.onSurface.withValues(alpha: 0.40) : Colors.white,
          ),
          overlayColor: const WidgetStatePropertyAll(Colors.transparent),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(64, 52),
          padding: const EdgeInsets.symmetric(horizontal: 22),
          shape: pill,
          // Clear frosted glass (see Frost.outlined) draws its own rim.
          side: BorderSide.none,
          foregroundColor: light ? Brand.navy : scheme.onSurface,
          backgroundColor: Colors.transparent,
          overlayColor: Colors.transparent,
          backgroundBuilder: Frost.outlined,
          textStyle: buttonText,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          minimumSize: const Size(48, 48),
          shape: pill,
          foregroundColor: tokens.link,
          textStyle: text.labelLarge,
        ),
      ),
      iconButtonTheme: IconButtonThemeData(style: IconButton.styleFrom(minimumSize: const Size(48, 48))),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          shape: const WidgetStatePropertyAll(pill),
          side: WidgetStatePropertyAll(
            BorderSide(color: light ? const Color(0xFFC9D8EE) : Colors.white.withValues(alpha: 0.18)),
          ),
          textStyle: WidgetStatePropertyAll(text.labelLarge),
          backgroundColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.selected)
                ? (light ? const Color(0x3D2A62F5) : const Color(0x662E5BFF))
                : (light ? const Color(0xC7FFFFFF) : const Color(0x1AFFFFFF)),
          ),
          foregroundColor: WidgetStateProperty.resolveWith(
            (s) => s.contains(WidgetState.selected) ? scheme.onPrimaryContainer : scheme.onSurfaceVariant,
          ),
        ),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: tokens.buttonFill,
        foregroundColor: Colors.white,
        elevation: 2,
        highlightElevation: 4,
        shape: pill,
        extendedTextStyle: buttonText,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: light ? const Color(0xD9FFFFFF) : const Color(0x12FFFFFF),
        border: const OutlineInputBorder(borderRadius: control),
        enabledBorder: OutlineInputBorder(
          borderRadius: control,
          borderSide: BorderSide(color: light ? const Color(0xFFD5E1EF) : const Color(0xFF22375A)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: control,
          borderSide: BorderSide(color: scheme.primary, width: 1.8),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: control,
          borderSide: BorderSide(color: scheme.error),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: control,
          borderSide: BorderSide(color: scheme.error, width: 1.8),
        ),
        disabledBorder: OutlineInputBorder(
          borderRadius: control,
          borderSide: BorderSide(color: scheme.outlineVariant),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        labelStyle: TextStyle(color: scheme.onSurfaceVariant),
        floatingLabelStyle: WidgetStateTextStyle.resolveWith(
          (s) => TextStyle(
            color: s.contains(WidgetState.error)
                ? scheme.error
                : s.contains(WidgetState.focused)
                ? scheme.primary
                : scheme.onSurfaceVariant,
            fontWeight: FontWeight.w600,
          ),
        ),
        hintStyle: TextStyle(color: scheme.onSurfaceVariant),
        prefixStyle: TextStyle(color: scheme.onSurface),
        suffixStyle: TextStyle(color: scheme.onSurfaceVariant),
        prefixIconColor: scheme.onSurfaceVariant,
        suffixIconColor: scheme.onSurfaceVariant,
      ),
      chipTheme: base.chipTheme.copyWith(
        shape: const StadiumBorder(),
        side: WidgetStateBorderSide.resolveWith(
          (s) => BorderSide(
            color: s.contains(WidgetState.selected)
                ? scheme.primary.withValues(alpha: light ? 0.45 : 0.6)
                : (light ? const Color(0xFFD9E4F1) : const Color(0xFF22375A)),
          ),
        ),
        labelStyle: text.labelLarge?.copyWith(color: scheme.onSurface),
        secondaryLabelStyle: text.labelLarge?.copyWith(color: scheme.onPrimaryContainer),
        // Frosted: a milky translucent pill; selected is a brand-tinted glass.
        backgroundColor: light ? const Color(0xC7FFFFFF) : const Color(0x1AFFFFFF),
        selectedColor: light ? const Color(0x3D2A62F5) : const Color(0x662E5BFF),
        checkmarkColor: scheme.onPrimaryContainer,
        showCheckmark: false,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        labelPadding: const EdgeInsets.symmetric(horizontal: 4),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: tokens.chrome,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        height: 68,
        indicatorColor: scheme.primaryContainer,
        indicatorShape: const StadiumBorder(),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        iconTheme: WidgetStateProperty.resolveWith(
          (s) => IconThemeData(
            size: 24,
            color: s.contains(WidgetState.selected) ? scheme.primary : scheme.onSurfaceVariant,
          ),
        ),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (s) => text.labelMedium?.copyWith(
            fontWeight: s.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w600,
            color: s.contains(WidgetState.selected) ? scheme.primary : scheme.onSurfaceVariant,
          ),
        ),
      ),
      tabBarTheme: TabBarThemeData(
        labelColor: Colors.white,
        unselectedLabelColor: scheme.onSurfaceVariant,
        indicator: ShapeDecoration(shape: const StadiumBorder(), color: tokens.buttonFill),
        indicatorSize: TabBarIndicatorSize.tab,
        dividerHeight: 0,
        dividerColor: Colors.transparent,
        labelStyle: text.labelLarge,
        unselectedLabelStyle: text.labelLarge?.copyWith(fontWeight: FontWeight.w600),
        splashFactory: NoSplash.splashFactory,
        overlayColor: const WidgetStatePropertyAll(Colors.transparent),
        labelPadding: const EdgeInsets.symmetric(horizontal: 14),
        splashBorderRadius: const BorderRadius.all(Radius.circular(Radii.pill)),
      ),
      listTileTheme: ListTileThemeData(
        minVerticalPadding: 12,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16),
        iconColor: scheme.primary,
        titleTextStyle: text.titleSmall?.copyWith(color: scheme.onSurface, fontSize: 15),
        subtitleTextStyle: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
        shape: const RoundedRectangleBorder(borderRadius: control),
      ),
      expansionTileTheme: ExpansionTileThemeData(
        shape: const Border(),
        collapsedShape: const Border(),
        iconColor: scheme.primary,
        collapsedIconColor: scheme.onSurfaceVariant,
        tilePadding: const EdgeInsets.symmetric(horizontal: 16),
      ),
      dividerTheme: DividerThemeData(
        color: scheme.outlineVariant.withValues(alpha: light ? 0.8 : 0.7),
        space: 1,
        thickness: 1,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: light ? const Color(0xFF102542) : const Color(0xFF1E3150),
        contentTextStyle: text.bodyMedium?.copyWith(color: Colors.white),
        actionTextColor: const Color(0xFF8AB4FF),
        elevation: 4,
        insetPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(16))),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        showDragHandle: true,
        dragHandleColor: scheme.outline.withValues(alpha: 0.5),
        dragHandleSize: const Size(40, 4),
        // Fully opaque: content under a sheet must not show through its text.
        backgroundColor: tokens.chrome.withValues(alpha: 1),
        modalBackgroundColor: tokens.chrome.withValues(alpha: 1),
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        modalElevation: 0,
        clipBehavior: Clip.antiAlias,
        shape: const RoundedRectangleBorder(borderRadius: Radii.sheet),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: tokens.chrome,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(Radii.xl))),
        titleTextStyle: text.titleLarge?.copyWith(color: scheme.onSurface),
        contentTextStyle: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
        barrierColor: Colors.black.withValues(alpha: light ? 0.35 : 0.6),
      ),
      popupMenuTheme: PopupMenuThemeData(
        color: tokens.chrome,
        surfaceTintColor: Colors.transparent,
        elevation: 6,
        shape: RoundedRectangleBorder(
          borderRadius: const BorderRadius.all(Radius.circular(16)),
          side: BorderSide(color: tokens.cardBorder),
        ),
      ),
      menuTheme: MenuThemeData(
        style: MenuStyle(
          backgroundColor: WidgetStatePropertyAll(tokens.chrome),
          surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
          shape: const WidgetStatePropertyAll(
            RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(16))),
          ),
        ),
      ),
      switchTheme: SwitchThemeData(
        trackOutlineColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? Colors.transparent : scheme.outline.withValues(alpha: 0.6),
        ),
      ),
      checkboxTheme: CheckboxThemeData(
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(6))),
        side: BorderSide(color: scheme.outline, width: 1.6),
      ),
      radioTheme: RadioThemeData(
        fillColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? scheme.primary : scheme.outline,
        ),
      ),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: QxlPageTransitionsBuilder(FadeForwardsPageTransitionsBuilder()),
          TargetPlatform.iOS: QxlPageTransitionsBuilder(CupertinoPageTransitionsBuilder()),
        },
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: scheme.primary,
        linearTrackColor: scheme.primary.withValues(alpha: 0.14),
        linearMinHeight: 4,
        borderRadius: const BorderRadius.all(Radius.circular(Radii.pill)),
        circularTrackColor: Colors.transparent,
        strokeCap: StrokeCap.round,
      ),
      badgeTheme: BadgeThemeData(backgroundColor: light ? const Color(0xFFD92D20) : const Color(0xFFFF6B5F)),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: light ? const Color(0xFF102542) : const Color(0xFF1E3150),
          borderRadius: const BorderRadius.all(Radius.circular(10)),
        ),
        textStyle: text.bodySmall?.copyWith(color: Colors.white),
      ),
      datePickerTheme: DatePickerThemeData(
        backgroundColor: tokens.chrome,
        surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(Radii.xl))),
        headerBackgroundColor: light ? Brand.navy : scheme.primaryContainer,
        headerForegroundColor: Colors.white,
      ),
      timePickerTheme: TimePickerThemeData(
        backgroundColor: tokens.chrome,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(Radii.xl))),
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: scheme.primary,
        selectionColor: scheme.primary.withValues(alpha: 0.25),
        selectionHandleColor: scheme.primary,
      ),
    );
  }
}
