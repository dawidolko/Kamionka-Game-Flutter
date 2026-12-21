part of '../engine.dart';

/// The board where villagers ask for goods.
extension OrderRules on GameEngine {
  int get orderSlots => math.min(
    data.whole('orders', 'slotsMax'),
    data.whole('orders', 'slots') +
        state.level ~/ data.whole('orders', 'slotEveryLevels'),
  );

  /// Extra pay for a pretty farm, in percent.
  double get charmPercent => math.min(
    data.number('orders', 'charmMaxPercent').toDouble(),
    charm * data.number('orders', 'charmPercent').toDouble(),
  );

  /// What the farm is able to make now.
  List<ItemDef> get orderableItems {
    final able = <String>{};
    for (final crop in data.crops.values) {
      if (crop.level <= state.level) {
        able.add(crop.id);
      }
    }
    for (var i = 0; i < data.layers.length; i++) {
      if (layerOpen(i)) {
        able.addAll(data.layers[i].weights.keys);
      }
    }
    for (final entry in state.placed) {
      for (final recipe in data.building(entry.def).recipes) {
        if (entry.level >= recipe.buildingLevel) {
          able.addAll(recipe.outputs.keys);
        }
      }
    }
    return [
      for (final id in able)
        if (data.item(id).group != 'gem') data.item(id),
    ];
  }

  void _addOrder() {
    _withRng((rng) {
      final pool = orderableItems;
      final kinds = math.min(
        pool.length,
        1 + rng.below(state.level < 3 ? 2 : 3),
      );
      final budget =
          (data.whole('orders', 'valueBase') +
              data.whole('orders', 'valuePerLevel') * state.level) *
          (0.7 + rng.next() * 0.8);
      final wants = <String, int>{};
      while (wants.length < kinds) {
        final item = rng.pick(pool);
        if (wants.containsKey(item.id)) {
          continue;
        }
        wants[item.id] = (budget / kinds / item.price).round().clamp(
          1,
          data.whole('orders', 'countMax'),
        );
      }
      var value = 0;
      for (final want in wants.entries) {
        value += want.value * data.item(want.key).price;
      }
      final coins = (value * data.number('orders', 'payBonus')).round();
      state.orders.add(
        Order(
          id: state.nextId++,
          from: rng.pick(data.neighbours.keys.toList()),
          wants: wants,
          coins: coins,
          xp: 2 + (coins * data.number('orders', 'xpPerCoin')).round(),
        ),
      );
    });
  }

  void _refillOrders(int now) {
    final wait = data.whole('orders', 'refillSeconds') * msPerSecond;
    if (state.orders.length < orderSlots && state.nextOrderAt == 0) {
      state.nextOrderAt = now + wait;
    }
    while (state.nextOrderAt > 0 && state.nextOrderAt <= now) {
      _addOrder();
      state.nextOrderAt = state.orders.length < orderSlots
          ? state.nextOrderAt + wait
          : 0;
    }
  }

  Order? orderById(int id) {
    for (final order in state.orders) {
      if (order.id == id) {
        return order;
      }
    }
    return null;
  }

  bool canDeliver(Order order) => _has(order.wants);

  /// Coins for [order] with the pay for charm.
  int orderPay(Order order) => (order.coins * (1 + charmPercent / 100)).round();

  Outcome deliver(int id, int now) {
    final order = orderById(id);
    if (order == null) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!canDeliver(order)) {
      return const Outcome.refused(Problem.noItems);
    }
    _take(order.wants);
    state.orders.remove(order);
    _count('order');
    _gainPoints(_pointsFor('order'));
    _emit(GameEvent(GameEventType.orderDone, id: order.from));
    _earn(orderPay(order));
    _gainXp(order.xp);
    _refillOrders(now);
    return _done();
  }

  /// Takes an order off the board; a new one comes after the usual wait.
  Outcome dismiss(int id, int now) {
    final order = orderById(id);
    if (order == null) {
      return const Outcome.refused(Problem.notFound);
    }
    state.orders.remove(order);
    _refillOrders(now);
    return _done();
  }
}
