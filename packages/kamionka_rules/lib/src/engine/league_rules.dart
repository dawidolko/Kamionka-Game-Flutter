part of '../engine.dart';

/// One row of a ranking. [id] is a neighbour, a friend or empty for the player.
class Standing {
  const Standing(this.id, this.name, this.points, this.level);

  final String id;
  final String name;
  final int points;
  final int level;

  bool get isPlayer => id.isEmpty;
}

/// The weekly league and the ranking of friends.
extension LeagueRules on GameEngine {
  Json get _league => data.config['league'] as Json;

  List<String> get leagueTiers => [
    for (final tier in _league['tiers'] as List) tier as String,
  ];

  /// Farms that share the league with the player in [week].
  List<NeighbourDef> leagueRivals(int week, int tier) {
    final rng = Rng.of('league-$week-$tier');
    final pool = data.neighbours.values.toList();
    final rivals = <NeighbourDef>[];
    while (rivals.length < (_league['size'] as int) - 1) {
      rivals.add(pool.removeAt(rng.below(pool.length)));
    }
    return rivals;
  }

  /// Points of a computer-run farm at [now]. It works a little all the time,
  /// harder on some days, and never looks at the player's score.
  int rivalPoints(NeighbourDef rival, int week, int tier, int now) {
    final rng = Rng.of('points-${rival.id}-$week');
    final target = (_league['tierPace'] as List)[tier] as int;
    final total = target * rival.pace * (0.75 + rng.next() * 0.5);
    return (total * _partOfWeek(rng, week, now)).floor();
  }

  /// How much of the work of [week] a computer-run farm has done by [now],
  /// from 0 to 1. Some days are better than others.
  double _partOfWeek(Rng rng, int week, int now) {
    final days = [for (var i = 0; i < 7; i++) 0.5 + rng.next()];
    final sum = days.reduce((a, b) => a + b);
    final passed = now - calendar.weekStart(week);
    var share = 0.0;
    for (var day = 0; day < 7; day++) {
      final part = ((passed - day * msPerDay) / msPerDay).clamp(0.0, 1.0);
      share += days[day] / sum * part;
    }
    return share;
  }

  List<Standing> _standings(int week, int tier, int now) => [
    Standing('', state.farmName, state.leaguePoints, state.level),
    for (final rival in leagueRivals(week, tier))
      Standing(
        rival.id,
        rival.name,
        rivalPoints(rival, week, tier, now),
        botLevel(rival),
      ),
  ]..sort(_byPoints);

  int _byPoints(Standing a, Standing b) {
    final byPoints = b.points.compareTo(a.points);
    return byPoints != 0 ? byPoints : a.id.compareTo(b.id);
  }

  /// The league table now.
  List<Standing> leagueTable(int now) =>
      _standings(calendar.weekOf(now), state.leagueTier, now);

  /// Lifetime renown of a computer-run farm.
  int botRenown(NeighbourDef rival, int now) {
    final base = 150 + hash32('renown-${rival.id}') % 900;
    final weeks = (now - state.createdAt) / msPerWeek;
    return ((base + weeks * 420) * rival.pace).floor();
  }

  /// Friends by lifetime renown: neighbours the player has helped and real
  /// friends from postcards.
  List<Standing> friendsTable(int now) => [
    Standing('', state.farmName, state.stat('renown'), state.level),
    for (final rival in data.neighbours.values)
      if (friendshipWith(rival.id).level > 0)
        Standing(rival.id, rival.name, botRenown(rival, now), botLevel(rival)),
    for (final json in state.postcards)
      Standing(
        'friend:${json['id']}',
        json['name'] as String,
        json['renown'] as int,
        json['level'] as int,
      ),
  ]..sort(_byPoints);

  void _turnLeagueWeek(int now) {
    final week = calendar.weekOf(now);
    if (state.leagueWeek == week) {
      return;
    }
    if (state.leaguePoints > 0 && state.leagueWeek < week) {
      _closeLeagueWeek();
    }
    state
      ..leagueWeek = week
      ..leaguePoints = 0;
  }

  void _closeLeagueWeek() {
    final tier = state.leagueTier;
    final end = calendar.weekStart(state.leagueWeek + 1);
    final table = _standings(state.leagueWeek, tier, end);
    final rank = table.indexWhere((row) => row.isPlayer) + 1;
    state.leagueLog.insert(0, {
      'week': state.leagueWeek,
      'tier': tier,
      'rank': rank,
      'points': state.leaguePoints,
    });
    if (state.leagueLog.length > (_league['logSize'] as int)) {
      state.leagueLog.removeLast();
    }
    if (rank <= (_league['promote'] as int) && tier < leagueTiers.length - 1) {
      state.leagueTier++;
    } else if (rank > table.length - (_league['demote'] as int) && tier > 0) {
      state.leagueTier--;
    }
    _emit(
      GameEvent(
        GameEventType.leagueEnded,
        id: leagueTiers[state.leagueTier],
        amount: rank,
      ),
    );
    _payLeague(rank, tier);
  }

  void _payLeague(int rank, int tier) {
    final prizes = _league['prizes'] as List;
    final factor = 1 + tier * (_league['prizeTierPercent'] as int) / 100;
    if (rank > prizes.length) {
      _earn(((_league['prizeRest'] as int) * factor).round());
      return;
    }
    final prize = prizes[rank - 1] as Json;
    _earn(((prize['coins'] as int) * factor).round());
    _store({'agate': prize['agate'] as int});
  }
}
