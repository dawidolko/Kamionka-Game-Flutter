/* The save and the settings on this device.
   readGame: The saved game, or null. A save that cannot be read is set aside, not deleted, so it can still be
   rescued. */
library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:shared_preferences/shared_preferences.dart';

final storeProvider = Provider<Store>(
  (ref) => throw UnimplementedError('Set in boot()'),
);

class Store {
  Store(this._prefs);

  static const String _saveKey = 'kamionka.save';
  static const String _brokenKey = 'kamionka.save.broken';
  static const String _settingsKey = 'kamionka.settings';

  final SharedPreferences _prefs;

  GameState? readGame() {
    final text = _prefs.getString(_saveKey);
    if (text == null) {
      return null;
    }
    try {
      return GameState.decode(text);
    } on Object {
      _prefs.setString(_brokenKey, text).ignore();
      _prefs.remove(_saveKey).ignore();
      return null;
    }
  }

  Future<void> writeGame(GameState state) =>
      _prefs.setString(_saveKey, state.encode());

  Future<void> deleteGame() async {
    await _prefs.remove(_saveKey);
    await _prefs.remove(_brokenKey);
  }

  String? readSettings() => _prefs.getString(_settingsKey);

  Future<void> writeSettings(String text) =>
      _prefs.setString(_settingsKey, text);
}
