/* Both languages have the same keys and the same values to fill in, and every thing of the balance tables has a
   name. */
library;

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:kamionka/src/text/strings.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import 'helpers.dart';

void main() {
  final texts = {
    for (final language in Strings.languages)
      language: Strings.parse(
        language,
        File('assets/lang/$language.json').readAsStringSync(),
      ),
  };
  final pl = texts['pl']!;
  final en = texts['en']!;

  test('both languages have the same keys', () {
    expect(pl.texts.keys.toSet(), en.texts.keys.toSet());
  });

  test('both languages use the same values', () {
    Set<String> values(String text) => {
      for (final match in RegExp(r'\{(\w+)\}').allMatches(text))
        match.group(1)!,
    };
    for (final key in pl.texts.keys) {
      expect(values(pl(key)), values(en(key)), reason: key);
    }
  });

  test('no text is empty', () {
    for (final strings in texts.values) {
      for (final entry in strings.texts.entries) {
        expect(entry.value.trim(), isNotEmpty, reason: entry.key);
      }
    }
  });

  test('everything in the balance tables has a text', () {
    final data = readGameData();
    final keys = [
      for (final id in data.items.keys) 'item.$id',
      for (final id in data.buildings.keys) ...[
        'building.$id',
        'building.$id.text',
      ],
      for (final quest in data.quests) ...[
        'quest.${quest.id}',
        'quest.${quest.id}.text',
      ],
      for (final layer in data.layers) 'layer.${layer.id}',
      for (final season in data.seasons) ...[
        'season.${season.id}',
        for (final weather in season.weather) 'weather.$weather',
      ],
      for (final neighbour in data.neighbours.values)
        'trait.${neighbour.trait}',
      for (final neighbour in data.neighbours.values)
        for (final line in [0, 1]) 'talk.${neighbour.trait}.$line',
      for (final season in data.seasons)
        for (final line in [0, 1]) 'talk.${season.id}.$line',
      for (final badge in data.badges) ...[
        'badge.${badge.id}',
        'badge.${badge.id}.text',
      ],
      for (final guild in data.guilds) ...[
        'guild.${guild.id}',
        'guild.${guild.id}.goal',
      ],
      for (final problem in Problem.values) 'problem.${problem.name}',
      for (final tier in (data.config['league'] as Json)['tiers'] as List)
        'league.$tier',
    ];
    for (final key in keys) {
      expect(pl.texts, contains(key));
    }
  });

  test('Polish has three forms of a number', () {
    expect([1, 2, 5, 12, 22, 25].map((n) => Strings.pluralForm('pl', n)), [
      'one',
      'few',
      'many',
      'many',
      'few',
      'many',
    ]);
    expect(Strings.pluralForm('en', 2), 'many');
  });

  test('times are short', () {
    expect(pl.time(4200), '5 s');
    expect(pl.time(125000), '2 min 5 s');
    expect(pl.time(3 * 3600 * 1000 + 300000), '3 h 5 min');
    expect(pl.time(144 * 3600 * 1000), '6 d');
  });
}
