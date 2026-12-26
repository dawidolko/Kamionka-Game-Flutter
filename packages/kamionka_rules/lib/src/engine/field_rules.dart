part of '../engine.dart';

/* Sowing, watering and harvest.
   growthMs: Time [crop] needs when sown at [now]. */
extension FieldRules on GameEngine {
  int growthMs(CropDef crop, int now) {
    final percent =
        calendar.growthPercentAt(now) +
        cheer * data.whole('cheer', 'growthPercentPerPoint');
    return crop.seconds * msPerSecond * 100 ~/ percent;
  }

  Outcome plant(int id, String cropId, int now) {
    final entry = state.byId(id);
    final crop = data.crops[cropId];
    if (entry == null || crop == null || !data.building(entry.def).isField) {
      return const Outcome.refused(Problem.notFound);
    }
    if (entry.crop != null || entry.isBuilding) {
      return const Outcome.refused(Problem.busy);
    }
    if (state.level < crop.level) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    if (state.coins < crop.cost) {
      return const Outcome.refused(Problem.noCoins);
    }
    state.coins -= crop.cost;
    entry
      ..crop = cropId
      ..plantedAt = now
      ..readyAt = now + growthMs(crop, now)
      ..watered = false;
    _emit(GameEvent(GameEventType.planted, id: cropId, target: id));
    return _done();
  }

  Outcome water(int id, int now) {
    final entry = state.byId(id);
    if (entry == null || entry.crop == null || entry.readyAt <= now) {
      return const Outcome.refused(Problem.notReady);
    }
    if (entry.watered) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    if (!_spendEnergy(data.whole('fields', 'waterEnergy'), now)) {
      return const Outcome.refused(Problem.noEnergy);
    }
    _waterField(entry, now);
    _count('water');
    _emit(GameEvent(GameEventType.watered, id: entry.crop!, target: id));
    return _done();
  }

  void _waterField(Placed entry, int now) {
    final left = entry.readyAt - now;
    entry
      ..watered = true
      ..readyAt =
          entry.readyAt - left * data.whole('fields', 'waterPercent') ~/ 100;
  }

  Outcome harvest(int id, int now) {
    final entry = state.byId(id);
    final crop = data.crops[entry?.crop];
    if (entry == null || crop == null) {
      return const Outcome.refused(Problem.notFound);
    }
    if (entry.readyAt > now) {
      return const Outcome.refused(Problem.notReady);
    }
    final amount = crop.yieldCount + calendar.seasonAt(now).yieldBonus;
    entry
      ..crop = null
      ..watered = false;
    _count('harvest', amount);
    _count('harvest.${crop.id}', amount);
    _gainPoints(_pointsFor('harvest'));
    _emit(
      GameEvent(
        GameEventType.harvested,
        id: crop.id,
        amount: amount,
        target: id,
      ),
    );
    _store({crop.id: amount}, target: id);
    _gainXp(crop.xp);
    return _done();
  }
}
