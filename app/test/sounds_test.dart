/* Every sound the game asks for has its file, and takes follow each other. */
library;

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:kamionka/src/audio/sounds.dart';

const _names = [
  'bonus',
  'built',
  'coin',
  'collect',
  'crumble',
  'error',
  'hammer',
  'harvest',
  'keg',
  'level',
  'open',
  'order',
  'plant',
  'quest',
  'slide',
  'strike',
  'tap',
  'water',
];

void main() {
  test('every effect, tune and place has a file, and no file is left over', () {
    final sounds = Sounds();
    final wanted = {
      for (final name in _names)
        for (var i = 0; i < (takesOf[name] ?? 1); i++) sounds.nextTake(name),
      for (final hour in ['day', 'night']) ...[
        'music_$hour.mp3',
        'place_$hour.mp3',
      ],
    };
    final there = {
      for (final file in Directory('assets/audio').listSync())
        if (file.path.endsWith('.mp3')) file.uri.pathSegments.last,
    };
    expect(there, wanted);
  });

  test('takes go round', () {
    final sounds = Sounds();
    expect(
      [for (var i = 0; i < 5; i++) sounds.nextTake('strike')],
      [
        'strike1.mp3',
        'strike2.mp3',
        'strike3.mp3',
        'strike4.mp3',
        'strike1.mp3',
      ],
    );
    expect(sounds.nextTake('keg'), 'keg.mp3');
  });
}
