/// What the player chose in the settings.
library;

import 'dart:convert';
import 'dart:ui';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../text/strings.dart';
import '../web/browser.dart';
import 'store.dart';

class Settings {
  const Settings({
    this.language = 'pl',
    this.sound = 0.8,
    this.music = 0.5,
    this.reducedMotion = false,
    this.textScale = 1,
    this.rockMarks = false,
    this.leftHanded = false,
    this.alwaysDay = false,
  });

  factory Settings.fromJson(Map<String, dynamic> json) => Settings(
    language: json['language'] == 'en' ? 'en' : 'pl',
    sound: (json['sound'] as num?)?.toDouble() ?? 0.8,
    music: (json['music'] as num?)?.toDouble() ?? 0.5,
    reducedMotion: json['reducedMotion'] == true,
    textScale: (json['textScale'] as num?)?.toDouble() ?? 1,
    rockMarks: json['rockMarks'] == true,
    leftHanded: json['leftHanded'] == true,
    alwaysDay: json['alwaysDay'] == true,
  );

  /// `pl` or `en`.
  final String language;
  final double sound;
  final double music;
  final bool reducedMotion;
  final double textScale;

  /// Signs on the rocks, for people who do not tell the colours apart.
  final bool rockMarks;
  final bool leftHanded;
  final bool alwaysDay;

  Settings copyWith({
    String? language,
    double? sound,
    double? music,
    bool? reducedMotion,
    double? textScale,
    bool? rockMarks,
    bool? leftHanded,
    bool? alwaysDay,
  }) => Settings(
    language: language ?? this.language,
    sound: sound ?? this.sound,
    music: music ?? this.music,
    reducedMotion: reducedMotion ?? this.reducedMotion,
    textScale: textScale ?? this.textScale,
    rockMarks: rockMarks ?? this.rockMarks,
    leftHanded: leftHanded ?? this.leftHanded,
    alwaysDay: alwaysDay ?? this.alwaysDay,
  );

  Map<String, dynamic> toJson() => {
    'language': language,
    'sound': sound,
    'music': music,
    'reducedMotion': reducedMotion,
    'textScale': textScale,
    'rockMarks': rockMarks,
    'leftHanded': leftHanded,
    'alwaysDay': alwaysDay,
  };
}

final settingsProvider = NotifierProvider<SettingsController, Settings>(
  SettingsController.new,
);

class SettingsController extends Notifier<Settings> {
  @override
  Settings build() {
    final asked = askedLanguage();
    final saved = _saved();
    if (!Strings.languages.contains(asked) || asked == saved.language) {
      return saved;
    }
    final settings = saved.copyWith(language: asked);
    _write(settings);
    return settings;
  }

  Settings _saved() {
    final text = ref.watch(storeProvider).readSettings();
    if (text != null) {
      try {
        return Settings.fromJson(jsonDecode(text) as Map<String, dynamic>);
      } on Object {
        return _fresh();
      }
    }
    return _fresh();
  }

  /// First start: the language and the motion setting of the device.
  Settings _fresh() {
    final device = PlatformDispatcher.instance;
    return Settings(
      language: device.locale.languageCode == 'pl' ? 'pl' : 'en',
      reducedMotion: device.accessibilityFeatures.disableAnimations,
    );
  }

  void change(Settings Function(Settings) edit) {
    state = edit(state);
    _write(state);
  }

  void _write(Settings settings) => ref
      .read(storeProvider)
      .writeSettings(jsonEncode(settings.toJson()))
      .ignore();
}
