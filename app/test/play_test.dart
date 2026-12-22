/// Plays the first minutes through the real interface, on a phone and on a
/// desktop screen, in both languages.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kamionka/src/quarry/rock_face.dart';
import 'package:kamionka/src/state/game.dart';
import 'package:kamionka/src/state/settings.dart';
import 'package:kamionka/src/text/strings.dart';
import 'package:kamionka/src/ui/farm_screen.dart';
import 'package:kamionka/src/ui/glaze.dart';

import 'helpers.dart';

const Map<String, Size> screens = {
  'phone': Size(390, 844),
  'small phone': Size(360, 640),
  'desktop': Size(1440, 900),
};

Map<String, Object> settings(String language, {double textScale = 1}) => {
  'kamionka.settings':
      '{"language": "$language", "textScale": $textScale, '
      '"reducedMotion": true}',
};

/// `find.byTooltip` knows only the tooltips inside Flutter itself.
Finder roundButton(String label) => find.byWidgetPredicate(
  (widget) => widget is RoundButton && widget.label == label,
);

void main() {
  for (final screen in screens.entries) {
    for (final language in Strings.languages) {
      testWidgets('every panel opens on a ${screen.key} in $language', (
        tester,
      ) async {
        final app = await startApp(
          tester,
          size: screen.value,
          saved: settings(language),
        );
        final t = app.read(stringsProvider);
        await tester.tap(find.text(t('title.start')));
        await frames(tester);
        expect(find.byType(FarmScreen), findsOneWidget);

        for (final panel in [
          'dock.build',
          'dock.store',
          'dock.orders',
          'dock.tasks',
          'dock.people',
        ]) {
          await tester.tap(find.text(t(panel)).last);
          await frames(tester);
          final crock = find.byType(CrockPanel);
          expect(crock, findsOneWidget, reason: panel);
          final tabs = find.descendant(
            of: crock,
            matching: find.byType(RimTabs),
          );
          if (tabs.evaluate().isNotEmpty) {
            final labels = tester.widget<RimTabs>(tabs).labels;
            for (final label in labels) {
              await tester.tap(
                find.descendant(of: tabs, matching: find.text(label)),
              );
              await frames(tester, 1);
            }
          }
          await tester.tap(roundButton(t('close')));
          await frames(tester);
          expect(crock, findsNothing);
        }

        await tester.tap(roundButton(t('settings.title')));
        await frames(tester);
        expect(find.byType(CrockPanel), findsOneWidget);
      });
    }
  }

  testWidgets('the language changes at the gate and on the farm', (
    tester,
  ) async {
    final app = await startApp(
      tester,
      size: screens['small phone']!,
      saved: settings('pl'),
    );
    Strings texts(String language) =>
        app.read(allStringsProvider)[language]!;
    expect(find.text(texts('pl')('title.start')), findsOneWidget);
    await tester.tap(find.text('EN'));
    await frames(tester);
    await tester.tap(find.text(texts('en')('title.start')));
    await frames(tester);
    expect(find.text(texts('en')('dock.people')), findsOneWidget);
    await tester.tap(find.text('PL'));
    await frames(tester);
    expect(find.text(texts('pl')('dock.people')), findsOneWidget);
    expect(app.read(settingsProvider).language, 'pl');
  });

  testWidgets('the largest text still fits', (tester) async {
    final app = await startApp(
      tester,
      size: screens['phone']!,
      saved: settings('pl', textScale: 1.3),
    );
    final t = app.read(stringsProvider);
    await tester.tap(find.text(t('title.start')));
    await frames(tester);
    await tester.tap(find.text(t('dock.people')));
    await frames(tester);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a strike in the quarry brings stone and costs energy', (
    tester,
  ) async {
    final app = await startApp(
      tester,
      size: screens['phone']!,
      saved: settings('en'),
    );
    final t = app.read(stringsProvider);
    await tester.tap(find.text(t('title.start')));
    await frames(tester);
    final before = app.read(gameProvider)!.state;
    final energy = before.energy;
    await tester.tap(find.text(t('dock.quarry')));
    await frames(tester);
    await tester.tapAt(tester.getCenter(find.byType(RockFace)));
    await frames(tester, 12);
    final after = app.read(gameProvider)!.state;
    expect(after.stat('strikes'), 1);
    expect(after.stat('rocks'), greaterThan(0));
    expect(after.energy, lessThan(energy));
    expect(find.text(t('quarry.haul')), findsOneWidget);
  });

  testWidgets('the Tab key goes round the buttons of the farm', (tester) async {
    final app = await startApp(
      tester,
      size: screens['desktop']!,
      saved: settings('en'),
    );
    await tester.tap(find.text(app.read(stringsProvider)('title.start')));
    await frames(tester);
    final seen = <FocusNode?>{};
    for (var i = 0; i < 24; i++) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      seen.add(FocusManager.instance.primaryFocus);
    }
    // Settings, zoom, the task and six buttons of the dock, and the map.
    expect(seen.length, greaterThanOrEqualTo(10));
    expect(tester.takeException(), isNull);
  });

  testWidgets('sowing from the list of the farm fills the fields', (
    tester,
  ) async {
    final app = await startApp(
      tester,
      size: screens['desktop']!,
      saved: settings('en'),
    );
    final t = app.read(stringsProvider);
    await tester.tap(find.text(t('title.start')));
    await frames(tester);
    await tester.tap(find.text(t('dock.build')));
    await frames(tester);
    await tester.tap(find.text(t('build.farm')));
    await frames(tester);
    final rows = find.ancestor(
      of: find.text(t('building.field')),
      matching: find.byType(Shelf),
    );
    await tester.tap(
      find.descendant(of: rows.first, matching: find.text(t('open'))),
    );
    await frames(tester);
    await tester.tap(find.text(t('field.sow')).first);
    await frames(tester);
    await tester.tap(find.text(t('sow.all', {'n': 1})));
    await frames(tester);
    final crops = [
      for (final entry in app.read(gameProvider)!.state.placed)
        if (entry.def == 'field') entry.crop,
    ];
    expect(crops, ['wheat', 'wheat']);
  });

  testWidgets('a visit helps the neighbour', (tester) async {
    final app = await startApp(
      tester,
      size: screens['phone']!,
      saved: settings('en'),
    );
    final t = app.read(stringsProvider);
    await tester.tap(find.text(t('title.start')));
    await frames(tester);
    await tester.tap(find.text(t('dock.people')));
    await frames(tester);
    await tester.tap(find.text(t('people.visit')).first);
    await frames(tester);
    for (var i = 0; i < 3; i++) {
      await tester.tap(find.text(t('visit.next')));
      await frames(tester);
    }
    expect(app.read(gameProvider)!.state.stat('help'), 3);
    expect(app.read(gameProvider)!.state.bonuses, hasLength(1));
  });

  testWidgets('building a flower bed with the buttons', (tester) async {
    final app = await startApp(
      tester,
      size: screens['desktop']!,
      saved: settings('en'),
    );
    final t = app.read(stringsProvider);
    await tester.tap(find.text(t('title.start')));
    await frames(tester);
    final count = app.read(gameProvider)!.state.placed.length;
    await tester.tap(find.text(t('dock.build')));
    await frames(tester);
    await tester.tap(find.text(t('build.decor')));
    await frames(tester);
    await tester.tap(find.widgetWithText(ClayButton, t('build.take')).first);
    await frames(tester);
    await tester.tap(find.text(t('place.put')));
    await frames(tester);
    expect(app.read(gameProvider)!.state.placed, hasLength(count + 1));
  });
}
