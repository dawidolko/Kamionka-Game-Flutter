/* Loads the real balance tables for the tests. */
library;

import 'dart:io';

import 'package:kamionka_rules/kamionka_rules.dart';

GameData loadData() {
  final folder = [
    '../../data/balance',
    'data/balance',
  ].map(Directory.new).firstWhere((candidate) => candidate.existsSync());
  return GameData.fromSources({
    for (final file in folder.listSync().whereType<File>())
      if (file.path.endsWith('.json'))
        file.uri.pathSegments.last.replaceAll('.json', ''): file
            .readAsStringSync(),
  });
}
