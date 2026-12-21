/// Text that real friends send each other: a postcard with a farm and a bonus.
///
/// There is no server behind it. The check number catches typing mistakes and
/// cut texts; it is not a protection against someone who edits the code.
library;

import 'dart:convert';

import 'bot_farm.dart';
import 'definitions.dart';
import 'rng.dart';
import 'state.dart';

String _pack(String prefix, Object json) {
  final body = base64Url.encode(utf8.encode(jsonEncode(json)));
  return '$prefix.$body.${hash32(body).toRadixString(36)}';
}

Object? _unpack(String prefix, String text) {
  final match = RegExp(
    '$prefix\\.([A-Za-z0-9_=-]+)\\.([a-z0-9]+)',
  ).firstMatch(text);
  if (match == null) {
    return null;
  }
  final body = match.group(1)!;
  if (hash32(body).toRadixString(36) != match.group(2)) {
    return null;
  }
  try {
    return jsonDecode(utf8.decode(base64Url.decode(body)));
  } on FormatException {
    return null;
  }
}

/// A farm as its owner sent it.
class Postcard {
  const Postcard({
    required this.id,
    required this.name,
    required this.level,
    required this.renown,
    required this.plots,
    required this.placed,
  });

  factory Postcard.fromJson(Json json) {
    var nextId = 1;
    return Postcard(
      id: json['id'] as String,
      name: json['name'] as String,
      level: json['level'] as int,
      renown: json['renown'] as int,
      plots: [for (final plot in json['plots'] as List) plot as int],
      placed: [
        for (final row in json['placed'] as List)
          Placed(
            id: nextId++,
            def: (row as List)[0] as String,
            x: row[1] as int,
            y: row[2] as int,
            level: row[3] as int,
            crop: row.length > 4 ? row[4] as String : null,
          ),
      ],
    );
  }

  static const String prefix = 'KMK1';

  final String id;
  final String name;
  final int level;
  final int renown;
  final List<int> plots;
  final List<Placed> placed;

  Json toJson() => {
    'id': id,
    'name': name,
    'level': level,
    'renown': renown,
    'plots': plots,
    'placed': [
      for (final entry in placed)
        [entry.def, entry.x, entry.y, entry.level, ?entry.crop],
    ],
  };

  String encode() => _pack(prefix, toJson());

  /// Reads a postcard found anywhere in [text]. Null when it is damaged or
  /// names things this game does not have.
  static Postcard? tryDecode(String text, GameData data) {
    final json = _unpack(prefix, text);
    if (json is! Json) {
      return null;
    }
    final Postcard card;
    try {
      card = Postcard.fromJson(json);
    } on TypeError {
      return null;
    } on RangeError {
      return null;
    }
    return card._isSane(data) ? card : null;
  }

  bool _isSane(GameData data) =>
      name.isNotEmpty &&
      name.length <= 24 &&
      level >= 1 &&
      level <= data.whole('level', 'max') &&
      renown >= 0 &&
      placed.length <= 600 &&
      placed.every(
        (entry) =>
            data.buildings.containsKey(entry.def) &&
            (entry.crop == null || data.crops.containsKey(entry.crop)) &&
            entry.x >= 0 &&
            entry.y >= 0 &&
            entry.x < data.mapSize &&
            entry.y < data.mapSize,
      );

  /// The farm ready to be visited on [day].
  FarmView view(GameData data, int day) => FarmView(
    id: 'friend:$id',
    name: name,
    level: level,
    plots: plots,
    placed: placed,
    spots: FarmView.pickSpots(
      placed,
      data,
      '$id-$day',
      data.whole('visits', 'helpsPerNeighbour'),
    ),
  );
}

/// A bonus sent to one friend on one day.
class BonusCode {
  const BonusCode({
    required this.fromId,
    required this.fromName,
    required this.toId,
    required this.day,
  });

  static const String prefix = 'KMB1';

  final String fromId;
  final String fromName;
  final String toId;
  final int day;

  String encode() => _pack(prefix, [fromId, fromName, toId, day]);

  static BonusCode? tryDecode(String text) {
    final json = _unpack(prefix, text);
    if (json is! List || json.length != 4) {
      return null;
    }
    final [from, name, to, day] = json;
    if (from is! String || name is! String || to is! String || day is! int) {
      return null;
    }
    return BonusCode(
      fromId: from,
      fromName: name.length > 24 ? name.substring(0, 24) : name,
      toId: to,
      day: day,
    );
  }
}
