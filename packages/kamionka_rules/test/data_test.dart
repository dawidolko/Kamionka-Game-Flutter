/// The balance tables must agree with each other.
library;

import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final data = loadData();

  test('every item named in a cost, recipe or quest exists', () {
    final named = <String>{
      for (final building in data.buildings.values) ...[
        ...building.cost.items.keys,
        for (final recipe in building.recipes) ...[
          ...recipe.inputs.keys,
          ...recipe.outputs.keys,
        ],
      ],
      for (final quest in data.quests) ...quest.items.keys,
      for (final layer in data.layers) ...layer.weights.keys,
      ...data.crops.keys,
      ...data.rockIds,
    };
    expect(named.difference(data.items.keys.toSet()), isEmpty);
  });

  test('a harvest is worth more than its seeds', () {
    for (final crop in data.crops.values) {
      final value = crop.yieldCount * data.item(crop.id).price;
      expect(value, greaterThan(crop.cost), reason: crop.id);
    }
  });

  test('every recipe adds value to what goes in', () {
    int worth(Map<String, int> items) => items.entries.fold(
      0,
      (sum, entry) => sum + entry.value * data.item(entry.key).price,
    );
    for (final building in data.buildings.values) {
      for (final recipe in building.recipes) {
        expect(
          worth(recipe.outputs),
          greaterThan(worth(recipe.inputs)),
          reason: recipe.id,
        );
      }
    }
  });

  test('quest ids are unique', () {
    final ids = [for (final quest in data.quests) quest.id];
    expect(ids.toSet().length, ids.length);
  });
}
