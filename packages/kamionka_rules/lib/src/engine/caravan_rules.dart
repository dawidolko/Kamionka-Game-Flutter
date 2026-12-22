part of '../engine.dart';

/// A bundle of materials on the wagon.
class CaravanOffer {
  const CaravanOffer({
    required this.index,
    required this.item,
    required this.count,
    required this.coins,
    required this.bought,
  });

  final int index;
  final String item;
  final int count;
  final int coins;
  final bool bought;
}

/// The caravan that sells materials: dear, but it turns coins into walls.
extension CaravanRules on GameEngine {
  static const List<String> _groups = ['stone', 'ore', 'made'];

  int get caravanLevel => data.whole('caravan', 'level');

  bool get caravanComes => state.level >= caravanLevel;

  int get _caravanMs => data.whole('caravan', 'hours') * msPerHour;

  /// Time until the next wagon with other goods.
  int caravanLeavesIn(int now) => _caravanMs - now % _caravanMs;

  /// What is on the wagon. It follows from the farm and the time, so looking
  /// again does not change it.
  List<CaravanOffer> get caravanOffers {
    if (state.caravanFor < caravanLevel) {
      return const [];
    }
    final rng = Rng.of('caravan-${state.farmId}-${state.caravanVisit}');
    final pool = [
      for (final item in data.items.values)
        if (_groups.contains(item.group) && item.level <= state.caravanFor)
          item,
    ];
    final value =
        data.whole('caravan', 'valueBase') +
        data.whole('caravan', 'valuePerLevel') * state.caravanFor;
    final offers = <CaravanOffer>[];
    while (offers.length < data.whole('caravan', 'offers')) {
      // The first bundle is always something made, for the next wall.
      final item = rng.pick(
        offers.isEmpty
            ? [
                for (final item in pool)
                  if (item.group == 'made') item,
              ]
            : pool,
      );
      pool.remove(item);
      final count = (value * (0.7 + rng.next() * 0.6) / item.price)
          .round()
          .clamp(1, data.whole('caravan', 'countMax'));
      offers.add(
        CaravanOffer(
          index: offers.length,
          item: item.id,
          count: count,
          coins: (count * item.price * data.number('caravan', 'priceFactor'))
              .ceil(),
          bought: state.caravanBought.contains(offers.length),
        ),
      );
    }
    return offers;
  }

  /// Lets the next wagon in when its time has come.
  void _turnCaravan(int now) {
    final visit = now ~/ _caravanMs;
    if (visit == state.caravanVisit && state.caravanFor >= caravanLevel) {
      return;
    }
    state
      ..caravanVisit = visit
      ..caravanFor = state.level
      ..caravanBought.clear();
  }

  /// Buys one bundle. A full barn refuses, because the rest would be sold for
  /// less than it cost.
  Outcome buyBundle(int index, int now) {
    _turnCaravan(now);
    final offers = caravanOffers;
    if (index < 0 || index >= offers.length) {
      return const Outcome.refused(Problem.notFound);
    }
    final offer = offers[index];
    if (offer.bought) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    if (state.coins < offer.coins) {
      return const Outcome.refused(Problem.noCoins);
    }
    if (storageUsed + offer.count > storageCap) {
      return const Outcome.refused(Problem.barnFull);
    }
    state
      ..coins -= offer.coins
      ..caravanBought.add(index);
    _count('caravan');
    _store({offer.item: offer.count});
    return _done();
  }
}
