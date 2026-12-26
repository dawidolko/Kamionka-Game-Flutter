/* Loads balance tables, texts, art and the save before the first frame. */
library;

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:kamionka_data/kamionka_data.dart';
import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'art/atlas.dart';
import 'state/game.dart';
import 'state/store.dart';
import 'text/strings.dart';

Future<GameData> loadGameData(AssetBundle bundle) async {
  final sources = await Future.wait([
    for (final table in balanceTables)
      bundle.loadString('$balanceAssetFolder/$table.json'),
  ]);
  return GameData.fromSources(Map.fromIterables(balanceTables, sources));
}

Future<List<Override>> boot() async {
  final data = loadGameData(rootBundle);
  final texts = Strings.loadAll(rootBundle);
  final prefs = SharedPreferences.getInstance();
  await Art.load(rootBundle);
  return [
    gameDataProvider.overrideWithValue(await data),
    allStringsProvider.overrideWithValue(await texts),
    storeProvider.overrideWithValue(Store(await prefs)),
  ];
}
