/// The look of the interface: salt-glazed stoneware with cobalt stamps, copper
/// for the main action. Every text pair here has a contrast of 4.5 or more.
library;

import 'package:material_ui/material_ui.dart';

abstract final class Tones {
  /// Outlines and text on the glaze.
  static const Color ink = Color(0xFF242A3D);
  static const Color cobalt = Color(0xFF25407A);
  static const Color deep = Color(0xFF172A54);

  /// The light glaze of a panel, and the raw stoneware under it.
  static const Color glaze = Color(0xFFF4F6F1);
  static const Color stoneware = Color(0xFFDDE2DE);
  static const Color rim = Color(0xFFA9B5BB);
  static const Color quiet = Color(0xFF515B70);

  static const Color copper = Color(0xFFA34C1D);
  static const Color copperDark = Color(0xFF72310F);
  static const Color moss = Color(0xFF48682A);
  static const Color mossDark = Color(0xFF304A19);
  static const Color wheat = Color(0xFFF0BE4B);
  static const Color alarm = Color(0xFF9E2B23);
  static const Color water = Color(0xFF2F6C86);
}

abstract final class Lettering {
  static const String display = 'Podkova';
  static const String body = 'Alegreya Sans';

  static const TextStyle title = TextStyle(
    fontFamily: display,
    fontSize: 24,
    height: 1.15,
    fontWeight: FontWeight.w700,
    color: Tones.glaze,
  );
  static const TextStyle heading = TextStyle(
    fontFamily: display,
    fontSize: 20,
    height: 1.2,
    fontWeight: FontWeight.w700,
    color: Tones.cobalt,
  );
  static const TextStyle figure = TextStyle(
    fontFamily: display,
    fontSize: 18,
    height: 1.1,
    fontWeight: FontWeight.w700,
    color: Tones.ink,
    fontFeatures: [FontFeature.liningFigures()],
  );
  static const TextStyle text = TextStyle(
    fontFamily: body,
    fontSize: 17,
    height: 1.35,
    color: Tones.ink,
    fontFeatures: [FontFeature.liningFigures()],
  );
  static const TextStyle small = TextStyle(
    fontFamily: body,
    fontSize: 15,
    height: 1.3,
    color: Tones.quiet,
    fontFeatures: [FontFeature.liningFigures()],
  );
}

/// Where the keyboard is, for the buttons of the framework.
final WidgetStateProperty<BorderSide?> _focusRing =
    WidgetStateProperty.resolveWith(
      (states) => states.contains(WidgetState.focused)
          ? const BorderSide(color: Tones.copper, width: 3)
          : null,
    );

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: Tones.cobalt,
    primary: Tones.cobalt,
    onPrimary: Tones.glaze,
    secondary: Tones.copper,
    surface: Tones.glaze,
    onSurface: Tones.ink,
    error: Tones.alarm,
  );
  return ThemeData(
    colorScheme: scheme,
    fontFamily: Lettering.body,
    scaffoldBackgroundColor: Tones.deep,
    focusColor: Tones.wheat.withValues(alpha: 0.45),
    splashFactory: InkRipple.splashFactory,
    textButtonTheme: TextButtonThemeData(style: ButtonStyle(side: _focusRing)),
    iconButtonTheme: IconButtonThemeData(style: ButtonStyle(side: _focusRing)),
    textTheme: const TextTheme(
      bodyMedium: Lettering.text,
      bodyLarge: Lettering.text,
      titleMedium: Lettering.heading,
    ),
    sliderTheme: const SliderThemeData(
      activeTrackColor: Tones.cobalt,
      inactiveTrackColor: Tones.rim,
      thumbColor: Tones.copper,
      trackHeight: 6,
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(10)),
        borderSide: BorderSide(color: Tones.quiet, width: 1.5),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(10)),
        borderSide: BorderSide(color: Tones.copper, width: 3),
      ),
    ),
  );
}
