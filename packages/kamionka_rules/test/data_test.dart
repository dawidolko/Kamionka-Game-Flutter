/* The balance tables must agree with each other. */
library;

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

  test('every trade belongs to one guild with enough members', () {
    final traits = [for (final guild in data.guilds) ...guild.traits];
    expect(traits.toSet().length, traits.length);
    for (final neighbour in data.neighbours.values) {
      expect(traits, contains(neighbour.trait));
    }
    for (final guild in data.guilds) {
      final members = data.neighbours.values.where(
        (neighbour) => guild.traits.contains(neighbour.trait),
      );
      expect(members.length, greaterThan(data.guildWhole('guests')));
    }
  });

  test('every badge has three rising steps and a reward for each', () {
    expect(data.badgeCoins, hasLength(3));
    expect(data.badgeAgates, hasLength(3));
    for (final badge in data.badges) {
      expect(badge.steps, hasLength(3), reason: badge.id);
      expect(badge.steps[0], lessThan(badge.steps[1]), reason: badge.id);
      expect(badge.steps[1], lessThan(badge.steps[2]), reason: badge.id);
    }
  });
}
