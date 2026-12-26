/* Loads the real tables, texts and art for the tests of the app.
   _loadFonts: The real fonts, so that sizes in the tests are the sizes of the game.
   frames: Lets a few frames pass; the map never comes to rest, so settling is not possible. */
library;

import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:flutter_test/flutter_test.dart';
import 'package:kamionka/src/app.dart';
import 'package:kamionka/src/art/atlas.dart';
import 'package:kamionka/src/audio/sounds.dart';
import 'package:kamionka/src/state/game.dart';
import 'package:kamionka/src/state/store.dart';
import 'package:kamionka/src/text/strings.dart';
import 'package:kamionka_data/kamionka_data.dart';
import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:shared_preferences/shared_preferences.dart';

GameData readGameData() => GameData.fromSources({
  for (final table in balanceTables)
    table: File('../data/balance/$table.json').readAsStringSync(),
});

class _Files extends CachingAssetBundle {
  @override
  Future<ByteData> load(String key) async =>
      ByteData.sublistView(File(key).readAsBytesSync());
}

Future<void> _loadFonts() async {
  for (final (family, files) in const [
    ('Podkova', ['Podkova-SemiBold', 'Podkova-Bold']),
    (
      'Alegreya Sans',
      ['AlegreyaSans-Regular', 'AlegreyaSans-Medium', 'AlegreyaSans-Bold'],
    ),
  ]) {
    final loader = FontLoader(family);
    for (final file in files) {
      loader.addFont(_Files().load('assets/fonts/$file.ttf'));
    }
    await loader.load();
  }
}

class SilentSounds extends Sounds {
  @override
  void start({required bool night}) {}

  @override
  void playTune({required bool night}) {}

  @override
  void play(String name, {double volume = 1}) {}
}

Future<ProviderContainer> startApp(
  WidgetTester tester, {
  required Size size,
  Map<String, Object> saved = const {},
}) async {
  SharedPreferences.setMockInitialValues(saved);
  tester.view
    ..physicalSize = size
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final overrides = await tester.runAsync<List<Override>>(() async {
    await _loadFonts();
    await Art.load(_Files());
    return [
      gameDataProvider.overrideWithValue(readGameData()),
      allStringsProvider.overrideWithValue(await Strings.loadAll(_Files())),
      storeProvider.overrideWithValue(
        Store(await SharedPreferences.getInstance()),
      ),
      soundsProvider.overrideWithValue(SilentSounds()),
    ];
  });
  await tester.pumpWidget(
    ProviderScope(overrides: overrides!, child: const KamionkaApp()),
  );
  await tester.pump();
  return ProviderScope.containerOf(tester.element(find.byType(KamionkaApp)));
}

Future<void> frames(WidgetTester tester, [int count = 4]) async {
  for (var i = 0; i < count; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}
