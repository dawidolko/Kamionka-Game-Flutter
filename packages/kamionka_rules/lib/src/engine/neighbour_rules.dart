part of '../engine.dart';

/// Visits in both directions and the bonuses they leave.
extension NeighbourRules on GameEngine {
  Friendship friendshipWith(String id) => state.friends[id] ?? Friendship();

  int get helpsPerVisit => data.whole('visits', 'helpsPerNeighbour');

  /// Helps still possible at [id] today.
  int helpsLeft(String id, int now) {
    final friend = friendshipWith(id);
    return friend.helpDay == calendar.dayOf(now)
        ? helpsPerVisit - friend.helps
        : helpsPerVisit;
  }

  bool spotDone(String id, int spot, int now) {
    final friend = friendshipWith(id);
    return friend.helpDay == calendar.dayOf(now) && friend.spots.contains(spot);
  }

  /// Helps neighbour [id] at [spot]. Helping costs no energy. A neighbour who
  /// got all the help of the day often thanks at once.
  Outcome help(String id, int spot, int now) {
    if (!data.neighbours.containsKey(id) && postcardOf(id) == null) {
      return const Outcome.refused(Problem.notFound);
    }
    final friend = state.friends.putIfAbsent(id, Friendship.new);
    final today = calendar.dayOf(now);
    if (friend.helpDay != today) {
      friend
        ..helpDay = today
        ..helps = 0
        ..spots = [];
    }
    if (friend.spots.contains(spot)) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    if (friend.helps >= helpsPerVisit) {
      return const Outcome.refused(Problem.limitReached);
    }
    final isFirstVisit = state.stat('help') < helpsPerVisit;
    friend.helps++;
    friend.spots.add(spot);
    _count('help');
    _gainPoints(_pointsFor('help'));
    _emit(GameEvent(GameEventType.helped, id: id, target: spot));
    _earn(data.whole('visits', 'coins') + state.level ~/ 2);
    _gainXp(data.whole('visits', 'xp'));
    if (friend.helps == helpsPerVisit) {
      if (friend.level < data.whole('visits', 'friendshipMax')) {
        friend.level++;
        _celebrate(id, friend.level);
      }
      final chance = data.number('visits', 'thanksChance').toDouble();
      final thanks = _withRng((rng) => rng.chance(chance)) || isFirstVisit;
      if (thanks && data.neighbours.containsKey(id)) {
        _receiveBonus(id, now);
      }
    }
    return _done();
  }

  List<Json> get _friendshipGifts => [
    for (final row
        in (data.config['visits'] as Json)['friendshipGifts'] as List)
      row as Json,
  ];

  /// The level of friendship that brings the next present, or null.
  int? nextFriendshipGift(String id) {
    final level = friendshipWith(id).level;
    for (final gift in _friendshipGifts) {
      if (gift['level'] as int > level) {
        return gift['level'] as int;
      }
    }
    return null;
  }

  /// A present on the days worth remembering.
  void _celebrate(String id, int level) {
    for (final gift in _friendshipGifts) {
      if (gift['level'] == level) {
        _emit(GameEvent(GameEventType.friendship, id: id, amount: level));
        _earn(gift['coins'] as int);
        _store({'agate': gift['agate'] as int});
      }
    }
  }

  /// Chance that a neighbour comes by within one hour.
  double returnChance(String id) => math.min(
    data.number('visits', 'returnChanceMax').toDouble(),
    data.number('visits', 'returnChanceBase').toDouble() +
        friendshipWith(id).level *
            data.number('visits', 'returnChancePerFriendship').toDouble(),
  );

  void _returnVisits(int now) {
    final last = math.max(
      state.lastTick,
      now - data.whole('visits', 'catchUpHours') * msPerHour,
    );
    for (var hour = last ~/ msPerHour + 1; hour <= now ~/ msPerHour; hour++) {
      for (final id in data.neighbours.keys) {
        if (_withRng((rng) => rng.chance(returnChance(id)))) {
          _receiveBonus(id, hour * msPerHour);
        }
      }
    }
    final life = data.whole('cheer', 'hours') * msPerHour;
    state.bonuses.removeWhere((bonus) => bonus.at + life <= now);
  }

  /// A visitor leaves a bonus: cheer for a day, some energy, and a watered
  /// field, a polished yard (coins) or a gift.
  void _receiveBonus(String from, int at) {
    final growing = state.placed
        .where((e) => e.crop != null && !e.watered && e.readyAt > at)
        .toList();
    var kind = _withRng(
      (rng) => rng.pick(const ['watered', 'polished', 'gift']),
    );
    if (kind == 'watered' && growing.isEmpty) {
      kind = 'polished';
    }
    final bonus = Bonus(from: from, kind: kind, at: at);
    state.bonuses.add(bonus);
    state.log.insert(0, bonus);
    final logSize = data.whole('visits', 'logSize');
    if (state.log.length > logSize) {
      state.log.removeRange(logSize, state.log.length);
    }
    state.energy += data.whole('cheer', 'energyOnArrival');
    _count('bonus');
    _emit(GameEvent(GameEventType.bonus, id: kind, from: from));
    if (kind == 'watered') {
      _waterField(_withRng((rng) => rng.pick(growing)), at);
    } else if (kind == 'polished') {
      state.coins += 4 + state.level * 2;
    } else {
      final gifts = data.items.values
          .where((e) => e.level <= state.level && e.group != 'good')
          .toList();
      final gift = _withRng((rng) => rng.pick(gifts));
      _store({gift.id: math.max(1, (12 + state.level * 4) ~/ gift.price)});
    }
  }

  /// The farm of a real friend, or null.
  Postcard? postcardOf(String id) {
    for (final json in state.postcards) {
      if ('friend:${json['id']}' == id) {
        return Postcard.fromJson(json);
      }
    }
    return null;
  }

  /// This farm as a postcard to send to a friend.
  Postcard get ownPostcard => Postcard(
    id: state.farmId,
    name: state.farmName,
    level: state.level,
    renown: state.stat('renown'),
    plots: List.of(state.plots),
    placed: [
      for (final entry in state.placed)
        if (entry.def != 'quarry')
          Placed(
            id: entry.id,
            def: entry.def,
            x: entry.x,
            y: entry.y,
            level: math.max(1, entry.level),
            crop: entry.crop,
          ),
    ],
  );

  /// Adds or refreshes the farm of a friend from the text they sent.
  Outcome addPostcard(String text) {
    final card = Postcard.tryDecode(text, data);
    if (card == null) {
      return const Outcome.refused(Problem.badCode);
    }
    if (card.id == state.farmId) {
      return const Outcome.refused(Problem.ownCode);
    }
    state.postcards
      ..removeWhere((json) => json['id'] == card.id)
      ..insert(0, card.toJson());
    return _done();
  }

  Outcome removePostcard(String id) {
    state.postcards.removeWhere((json) => 'friend:${json['id']}' == id);
    state.friends.remove(id);
    return _done();
  }

  /// A bonus for a real friend as text.
  String bonusCodeFor(String friendId, int now) => BonusCode(
    fromId: state.farmId,
    fromName: state.farmName,
    toId: friendId.replaceFirst('friend:', ''),
    day: calendar.dayOf(now),
  ).encode();

  /// Uses a bonus sent by a friend: one per friend and day, good for a week.
  Outcome redeemBonus(String text, int now) {
    final code = BonusCode.tryDecode(text);
    if (code == null) {
      return const Outcome.refused(Problem.badCode);
    }
    if (code.fromId == state.farmId) {
      return const Outcome.refused(Problem.ownCode);
    }
    final age = calendar.dayOf(now) - code.day;
    if (code.toId != state.farmId || age < -1 || age > 7) {
      return const Outcome.refused(Problem.badCode);
    }
    final mark = '${code.fromId}-${code.day}';
    if (state.usedCodes.contains(mark)) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    state.usedCodes.add(mark);
    if (state.usedCodes.length > 200) {
      state.usedCodes.removeAt(0);
    }
    _receiveBonus('@${code.fromName}', now);
    return _done();
  }
}
