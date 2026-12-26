/* The rules a player meets on the first day. */
library;

import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final data = loadData();
  final start = DateTime.utc(2026, 12, 21, 12).millisecondsSinceEpoch;

  GameEngine farm({int coins = 60, int level = 1}) {
    final engine = GameEngine.newGame(
      data,
      seed: 5,
      farmName: 'Test',
      now: start,
    );
    engine.state
      ..coins = coins
      ..level = level;
    return engine;
  }

  test('a new farm has a house, a barn, fields and a full order board', () {
    final engine = farm();
    expect(engine.state.firstOf('house'), isNotNull);
    expect(engine.ownedOf('field'), 2);
    expect(engine.state.orders.length, engine.orderSlots);
    for (final entry in engine.state.placed) {
      if (entry.def != 'quarry') {
        expect(
          engine.canPlace(
            data.building(entry.def),
            entry.x,
            entry.y,
            ignoring: entry.id,
          ),
          isTrue,
          reason: entry.def,
        );
      }
    }
  });

  test('a save read back is the same save', () {
    final engine = farm()..strike(10, start);
    final field = engine.state.firstOf('field')!;
    engine.plant(field.id, 'wheat', start);
    final text = engine.state.encode();
    expect(GameState.decode(text).encode(), text);
  });

  test('a save from a newer game is refused', () {
    final json = farm().state.toJson()..['version'] = saveVersion + 1;
    expect(() => GameState.fromJson(json), throwsFormatException);
  });

  test(
    'sowing costs seeds, watering shortens growth, harvest fills the barn',
    () {
      final engine = farm();
      final field = engine.state.firstOf('field')!;
      expect(engine.plant(field.id, 'wheat', start).ok, isTrue);
      expect(engine.state.coins, 57);
      final before = field.readyAt;
      expect(engine.water(field.id, start).ok, isTrue);
      expect(field.readyAt, lessThan(before));
      expect(engine.water(field.id, start).problem, Problem.alreadyDone);
      expect(engine.harvest(field.id, start).problem, Problem.notReady);
      expect(engine.harvest(field.id, field.readyAt).ok, isTrue);
      expect(engine.state.count('wheat'), greaterThanOrEqualTo(3));
      expect(field.crop, isNull);
    },
  );

  test('a strike costs energy and brings stone', () {
    final engine = farm();
    final energy = engine.state.energy;
    StrikeResult? result;
    expect(
      engine.strike(20, start, onResult: (value) => result = value).ok,
      isTrue,
    );
    expect(engine.state.energy, energy - 1);
    expect(result!.rocksBroken, engine.state.stat('rocks'));
    engine.state.energy = 0;
    expect(engine.strike(20, start).problem, Problem.noEnergy);
  });

  test('energy comes back with time and stops at the cap', () {
    final engine = farm();
    engine.strike(20, start);
    engine.state.energy = 10;
    engine.tick(start + 80 * msPerSecond);
    expect(engine.state.energy, 12);
    engine.tick(start + msPerDay);
    expect(engine.state.energy, engine.energyCap);
  });

  test('building takes payment, room and time', () {
    final engine = farm(coins: 500, level: 2);
    expect(engine.build('cutter', 8, 14, start).problem, Problem.noItems);
    engine.state.items['rubble'] = 40;
    expect(engine.build('cutter', 11, 11, start).problem, Problem.noRoom);
    expect(engine.build('cutter', 0, 0, start).problem, Problem.noRoom);
    expect(engine.build('cutter', 8, 14, start).ok, isTrue);
    final cutter = engine.state.firstOf('cutter')!;
    expect(cutter.level, 0);
    engine.tick(cutter.buildEnd);
    expect(cutter.level, 1);
    expect(engine.build('cutter', 10, 14, start).problem, Problem.limitReached);
  });

  test('a workshop queues jobs one after another', () {
    final engine = farm(coins: 500, level: 2);
    engine.state.items['rubble'] = 60;
    engine.build('cutter', 8, 14, start);
    final cutter = engine.state.firstOf('cutter')!;
    engine.tick(cutter.buildEnd);
    final now = engine.state.lastTick;
    expect(engine.startJob(cutter.id, 'block', now).ok, isTrue);
    expect(engine.startJob(cutter.id, 'block', now).ok, isTrue);
    expect(engine.startJob(cutter.id, 'block', now).problem, Problem.queueFull);
    expect(cutter.jobs[1].start, cutter.jobs[0].end);
    expect(engine.collect(cutter.id, now).problem, Problem.notReady);
    expect(engine.collect(cutter.id, cutter.jobs[1].end).ok, isTrue);
    expect(engine.state.count('block'), 2);
  });

  test('a full barn sells the rest instead of losing it', () {
    final engine = farm();
    engine.state.items['rubble'] = engine.storageCap;
    final coins = engine.state.coins;
    final outcome = engine.strike(20, start);
    expect(
      outcome.events.map((event) => event.type),
      contains(GameEventType.overflowSold),
    );
    expect(engine.state.coins, greaterThan(coins));
    expect(engine.storageUsed, engine.storageCap);
  });

  test('an order pays more than the market', () {
    final engine = farm();
    final order = engine.state.orders.first;
    var market = 0;
    for (final want in order.wants.entries) {
      engine.state.items[want.key] = want.value;
      market += want.value * data.item(want.key).price;
    }
    final coins = engine.state.coins;
    expect(engine.deliver(order.id, start).ok, isTrue);
    expect(engine.state.coins - coins, greaterThan(market));
    engine.tick(start + 200 * msPerSecond);
    expect(engine.state.orders.length, engine.orderSlots);
  });

  test('a task pays once', () {
    final engine = farm();
    expect(engine.claimQuest('firstStrike').problem, Problem.notReady);
    engine.state.stats['rocks'] = 12;
    expect(engine.claimQuest('firstStrike').ok, isTrue);
    expect(engine.claimQuest('firstStrike').problem, Problem.notFound);
  });

  test('land is bought plot by plot and the quarry is not for sale', () {
    final engine = farm(coins: 5000, level: 10);
    engine.state.items['block'] = 100;
    expect(engine.buyPlot(data.quarryPlot).problem, Problem.alreadyDone);
    expect(engine.buyPlot(5).ok, isTrue);
    expect(engine.canPlace(data.building('field'), 16, 8), isTrue);
  });

  test('the market pays less after a lot of one thing, until the next day', () {
    final engine = farm();
    final price = data.item('gravel').price;
    final full = data.whole('market', 'fullPriceCount');
    engine.state.items['gravel'] = full + 30;
    engine.sell('gravel', full, start);
    expect(engine.state.coins, 60 + full * price);
    expect(engine.fullPriceLeft('gravel', start), 0);
    expect(engine.saleValue('gravel', 10, start), 10 * price ~/ 2);
    expect(engine.saleValue('gravel', 10, start + msPerDay), 10 * price);
    expect(engine.fullPriceLeft('clay', start), full);
  });

  test('the caravan sells materials once and comes back with others', () {
    final young = farm(level: 1)..tick(start + 1);
    expect(young.caravanOffers, isEmpty);

    final engine = farm(coins: 100000, level: 8)..tick(start + 1);
    final offers = engine.caravanOffers;
    expect(offers, hasLength(data.whole('caravan', 'offers')));
    expect(offers.map((offer) => offer.item).toSet(), hasLength(offers.length));
    expect(data.item(offers.first.item).group, 'made');
    for (final offer in offers) {
      expect(
        offer.coins,
        greaterThan(offer.count * data.item(offer.item).price),
      );
    }
    engine.state.items.clear();
    final first = offers.first;
    expect(engine.buyBundle(0, start + 1).ok, isTrue);
    expect(engine.state.count(first.item), first.count);
    expect(engine.state.coins, 100000 - first.coins);
    expect(engine.buyBundle(0, start + 1).problem, Problem.alreadyDone);

    final copy = GameEngine(data, GameState.decode(engine.state.encode()));
    expect(copy.caravanOffers.first.bought, isTrue);
    expect(copy.caravanOffers.last.item, offers.last.item);

    final later = start + engine.caravanLeavesIn(start);
    engine.tick(later);
    expect(engine.caravanOffers.any((offer) => offer.bought), isFalse);
  });

  test('the caravan does not sell into a full barn', () {
    final engine = farm(coins: 100000, level: 8)..tick(start + 1);
    engine.state.items['rubble'] = engine.storageCap;
    expect(engine.buyBundle(0, start + 1).problem, Problem.barnFull);
    expect(engine.state.coins, 100000);
  });

  test('a badge is given step by step', () {
    final engine = farm();
    final badge = data.badges.firstWhere((badge) => badge.id == 'digger');
    expect(engine.claimBadge('digger').problem, Problem.notReady);
    engine.state.stats['rocks'] = badge.steps[1];
    expect(engine.claimBadge('digger').ok, isTrue);
    expect(engine.claimBadge('digger').ok, isTrue);
    expect(engine.claimBadge('digger').problem, Problem.notReady);
    expect(engine.badgeStep(badge), 2);
    expect(engine.state.coins, 60 + data.badgeCoins[0] + data.badgeCoins[1]);
    expect(
      engine.state.count('agate'),
      data.badgeAgates[0] + data.badgeAgates[1],
    );
    final copy = GameState.decode(engine.state.encode());
    expect(copy.badges, engine.state.badges);
  });
}
