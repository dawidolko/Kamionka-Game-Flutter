/// The look of the interface: boards in the blue of the village doors, light
/// cards, leaf green for the main action. Every text pair here has a contrast
/// of 4.5 or more.
library;

import 'package:material_ui/material_ui.dart';

abstract final class Tones {
  /// Text on the light cards.
  static const Color ink = Color(0xFF26313A);
  static const Color cobalt = Color(0xFF2A5685);
  static const Color deep = Color(0xFF1A3A5C);

  /// White of a card, the ground of a panel, and what is pressed into it.
  static const Color glaze = Color(0xFFFDFEFA);
  static const Color linen = Color(0xFFEDF3E4);
  static const Color stoneware = Color(0xFFDDE6D4);
  static const Color rim = Color(0xFFBCC9B2);
  static const Color quiet = Color(0xFF4C5A5C);

  /// Ground of the one thing that is chosen in a list.
  static const Color sky = Color(0xFFE6F0F8);

  /// Rings, bars and marks; never text.
  static const Color copper = Color(0xFFC4681F);
  static const Color leaf = Color(0xFF3D7A28);
  static const Color leafDark = Color(0xFF28561A);
  static const Color wheat = Color(0xFFFFD257);
  static const Color alarm = Color(0xFFAF2F25);
  static const Color alarmDark = Color(0xFF7A1B14);

  /// The soft shadow under everything that floats over the map.
  static const List<BoxShadow> lift = [
    BoxShadow(color: Color(0x4D1D2C22), blurRadius: 14, offset: Offset(0, 5)),
  ];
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
    outline: Tones.quiet,
    surfaceContainerHighest: Tones.stoneware,
  );
  return ThemeData(
    colorScheme: scheme,
    fontFamily: Lettering.body,
    scaffoldBackgroundColor: const Color(0xFF9ABA59),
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
      thumbColor: Tones.cobalt,
      trackHeight: 6,
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(14)),
        borderSide: BorderSide(color: Tones.quiet, width: 1.5),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(14)),
        borderSide: BorderSide(color: Tones.copper, width: 3),
      ),
    ),
  );
}
