/// Texts of the interface from `assets/lang/`, in Polish and English.
library;

import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/settings.dart';

final allStringsProvider = Provider<Map<String, Strings>>(
  (ref) => throw UnimplementedError('Set in boot()'),
);

/// Texts in the chosen language.
final stringsProvider = Provider<Strings>((ref) {
  final language = ref.watch(settingsProvider.select((s) => s.language));
  return ref.watch(allStringsProvider)[language]!;
});

class Strings {
  const Strings(this.language, this.texts);

  factory Strings.parse(String language, String json) => Strings(
    language,
    (jsonDecode(json) as Map<String, dynamic>).cast<String, String>(),
  );

  static const List<String> languages = ['pl', 'en'];

  static Future<Map<String, Strings>> loadAll(AssetBundle bundle) async => {
    for (final language in languages)
      language: Strings.parse(
        language,
        await bundle.loadString('assets/lang/$language.json'),
      ),
  };

  final String language;
  final Map<String, String> texts;

  /// The text for [key], with `{name}` replaced from [values].
  String call(String key, [Map<String, Object> values = const {}]) {
    var text = texts[key] ?? key;
    for (final entry in values.entries) {
      text = text.replaceAll('{${entry.key}}', '${entry.value}');
    }
    return text;
  }

  /// The form of [key] that fits [count]: `.one`, `.few` or `.many`.
  String plural(String key, int count) =>
      call('$key.${pluralForm(language, count)}', {'n': count});

  static String pluralForm(String language, int count) {
    if (count == 1) {
      return 'one';
    }
    if (language != 'pl') {
      return 'many';
    }
    final last = count % 10;
    final lastTwo = count % 100;
    final few = last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14);
    return few ? 'few' : 'many';
  }

  /// A length of time in short, such as `2 h 5 min`.
  String time(int milliseconds) {
    final seconds = (milliseconds / 1000).ceil().clamp(0, 1 << 31);
    if (seconds < 60) {
      return '$seconds s';
    }
    final minutes = seconds ~/ 60;
    if (minutes < 60) {
      final rest = seconds % 60;
      return rest == 0 || minutes >= 10
          ? '$minutes min'
          : '$minutes min $rest s';
    }
    final hours = minutes ~/ 60;
    if (hours >= 48) {
      return hours % 24 == 0
          ? '${hours ~/ 24} d'
          : '${hours ~/ 24} d ${hours % 24} h';
    }
    final rest = minutes % 60;
    return rest == 0 ? '$hours h' : '$hours h $rest min';
  }

  /// A whole number with gaps, such as `12 400`.
  String number(int value) {
    final digits = value.abs().toString();
    final out = StringBuffer(value < 0 ? '−' : '');
    for (var i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 == 0) {
        out.write('\u00A0');
      }
      out.write(digits[i]);
    }
    return out.toString();
  }
}
