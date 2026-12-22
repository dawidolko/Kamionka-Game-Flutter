/// Visits, bonuses, the league and postcards.
library;

import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final data = loadData();
  final start = DateTime.utc(2026, 12, 21, 12).millisecondsSinceEpoch;

  GameEngine farm(int seed, [String name = 'Test']) =>
      GameEngine.newGame(data, seed: seed, farmName: name, now: start);

  test('neighbour farms are stable, legal and offer spots to help', () {
    for (final neighbour in data.neighbours.values) {
      final a = botFarm(neighbour, data, 100);
      final b = botFarm(neighbour, data, 100);
      expect(
        [for (final entry in a.placed) '${entry.def}${entry.x},${entry.y}'],
        [for (final entry in b.placed) '${entry.def}${entry.x},${entry.y}'],
      );
      expect(a.spots.length, 3);
      final taken = <int>{};
      for (final entry in a.placed) {
        final size = data.building(entry.def).size;
        for (var i = 0; i < size * size; i++) {
          final x = entry.x + i % size;
          final y = entry.y + i ~/ size;
          expect(a.plots, contains(data.plotAt(x, y)));
          expect(taken.add(y * data.mapSize + x), isTrue);
        }
      }
    }
  });

  test('the first full visit is thanked with a bonus that raises energy', () {
    final engine = farm(1);
    final cap = engine.energyCap;
    for (var spot = 0; spot < 3; spot++) {
      expect(engine.help('hania', spot, start).ok, isTrue);
    }
    expect(engine.help('hania', 3, start).problem, Problem.limitReached);
    expect(engine.friendshipWith('hania').level, 1);
    expect(engine.cheer, 1);
    expect(engine.energyCap, greaterThan(cap));
    expect(engine.helpsLeft('hania', start + msPerDay), 3);
  });

  test('friends come back more often than strangers', () {
    int visitsWith(int friendship) {
      final engine = farm(3);
      engine.state.friends['hania'] = Friendship(level: friendship);
      var visits = 0;
      for (var hour = 1; hour <= 400; hour++) {
        final outcome = engine.tick(start + hour * msPerHour);
        visits += outcome.events.where((event) => event.from == 'hania').length;
      }
      return visits;
    }

    expect(visitsWith(15), greaterThan(visitsWith(0) * 3));
  });

  test('bonuses end after a day and a long absence is counted once', () {
    final engine = farm(4);
    engine.tick(start + 10 * msPerDay);
    expect(engine.state.log.length, lessThanOrEqualTo(40));
    for (final bonus in engine.state.bonuses) {
      expect(bonus.at, greaterThan(start + 9 * msPerDay));
    }
    final stats = engine.state.stat('bonus');
    engine.tick(start + 10 * msPerDay);
    expect(engine.state.stat('bonus'), stats);
  });

  test('rival points only grow and the week ends with a prize', () {
    final engine = farm(5);
    final week = engine.calendar.weekOf(start);
    for (final rival in engine.leagueRivals(week, 0)) {
      var last = 0;
      for (var hour = 0; hour <= 168; hour += 6) {
        final points = engine.rivalPoints(
          rival,
          week,
          0,
          engine.calendar.weekStart(week) + hour * msPerHour,
        );
        expect(points, greaterThanOrEqualTo(last));
        last = points;
      }
    }
    expect(engine.leagueTable(start).length, 12);
    engine.state.leaguePoints = 100000;
    final outcome = engine.tick(engine.calendar.weekStart(week + 1));
    final ended = outcome.events.firstWhere(
      (event) => event.type == GameEventType.leagueEnded,
    );
    expect(ended.amount, 1);
    expect(engine.state.leagueTier, 1);
    expect(engine.state.leaguePoints, 0);
    expect(engine.state.leagueLog.single['rank'], 1);
    expect(engine.state.leagueLog.single['points'], 100000);
  });

  test('a present comes with the fifth visit to the same neighbour', () {
    final engine = farm(9);
    expect(engine.nextFriendshipGift('hania'), 5);
    final gifts = <int>[];
    for (var day = 0; day < 6; day++) {
      for (var spot = 0; spot < 3; spot++) {
        final outcome = engine.help('hania', spot, start + day * msPerDay);
        gifts.addAll([
          for (final event in outcome.events)
            if (event.type == GameEventType.friendship) event.amount,
        ]);
      }
    }
    expect(gifts, [5]);
    expect(engine.nextFriendshipGift('hania'), 10);
  });

  test('a guild needs the player and pays once a week', () {
    final engine = farm(10);
    expect(engine.joinGuild('sheaf', start).problem, Problem.levelTooLow);
    engine.state.level = 6;
    expect(engine.joinGuild('sheaf', start).ok, isTrue);
    final guild = engine.guild!;
    final end = engine.calendar.weekStart(engine.state.guildWeek + 1) - 1;
    expect(engine.guildDone(guild, end), lessThan(engine.guildGoal(guild)));
    expect(engine.claimGuild(end).problem, Problem.notReady);

    engine.state.stats['harvest'] = engine.guildShare(guild) + 10;
    expect(engine.guildReady(end), isTrue);
    final coins = engine.state.coins;
    final bonuses = engine.state.stat('bonus');
    expect(engine.claimGuild(end).ok, isTrue);
    expect(engine.state.coins, greaterThan(coins));
    expect(engine.state.stat('bonus'), bonuses + data.guildWhole('guests'));
    expect(engine.claimGuild(end).problem, Problem.alreadyDone);

    // Another guild in the same week does not pay again.
    expect(engine.joinGuild('spindle', end).ok, isTrue);
    engine.state.stats['jobs'] = 100000;
    expect(engine.claimGuild(end).problem, Problem.alreadyDone);

    engine.tick(end + 2);
    expect(engine.state.guildPaid, isFalse);
    expect(engine.guildOwn, 0);
    final copy = GameState.decode(engine.state.encode());
    expect(copy.guild, 'spindle');
  });

  test('a goal reached before the end of the week is paid without a claim', () {
    final engine = farm(11);
    engine.state.level = 6;
    engine
      ..tick(start + 1)
      ..joinGuild('sheaf', start + 1);
    engine.state.stats['harvest'] = 100000;
    final next = engine.calendar.weekStart(engine.state.guildWeek + 1);
    final outcome = engine.tick(next + 1);
    expect(
      outcome.events.map((event) => event.type),
      contains(GameEventType.guildDone),
    );
  });

  test('a postcard brings a real friend and a bonus code works once', () {
    final a = farm(6, 'Żwirek');
    final b = farm(7, 'Łąka');
    expect(a.addPostcard('see: ${b.ownPostcard.encode()} !').ok, isTrue);
    expect(a.addPostcard(a.ownPostcard.encode()).problem, Problem.ownCode);
    expect(a.addPostcard('KMK1.abc.def').problem, Problem.badCode);
    final id = 'friend:${b.state.farmId}';
    final view = a.postcardOf(id)!.view(data, 1);
    expect(view.name, 'Łąka');
    expect(a.help(id, view.spots.first, start).ok, isTrue);
    expect(a.friendsTable(start).map((row) => row.name), contains('Łąka'));

    final code = a.bonusCodeFor(id, start);
    expect(b.redeemBonus(code, start).ok, isTrue);
    expect(b.state.bonuses.single.from, '@Żwirek');
    expect(b.redeemBonus(code, start).problem, Problem.alreadyDone);
    expect(a.redeemBonus(code, start).problem, Problem.ownCode);
  });
}
