/// What the map shows: a farm, the moment, and the player's intention.
library;

import 'package:kamionka_rules/kamionka_rules.dart';

/// The farm on the map, the player's own or a visited one.
class FarmScene {
  const FarmScene({
    required this.placed,
    required this.plots,
    required this.quarryLevel,
    this.isOwn = true,
    this.openSpots = const {},
    this.plotPrice,
    this.hasCaravan = false,
  });

  final List<Placed> placed;
  final List<int> plots;
  final int quarryLevel;
  final bool isOwn;

  /// Things a visitor can still help with today.
  final Set<int> openSpots;

  /// Price of the next plot in coins, null when none is for sale.
  final int? plotPrice;

  /// The wagon of the caravan stands on the road.
  final bool hasCaravan;
}

/// The look of the moment.
class Moment {
  const Moment({
    required this.now,
    required this.season,
    required this.weather,
    required this.hour,
    required this.calm,
  });

  final int now;
  final String season;
  final String weather;

  /// Hour of the day on this device, with fractions.
  final double hour;

  /// True when the player asked for less motion.
  final bool calm;
}

/// A building the player is about to put down.
class Ghost {
  Ghost({required this.def, required this.x, required this.y, this.moving});

  final BuildingDef def;
  int x;
  int y;

  /// Id of the building that moves, null for a new one.
  final int? moving;
}

/// What a tap on the map hit.
sealed class MapHit {
  const MapHit();
}

class HitPlaced extends MapHit {
  const HitPlaced(this.id);

  final int id;
}

class HitQuarry extends MapHit {
  const HitQuarry();
}

class HitCaravan extends MapHit {
  const HitCaravan();
}

/// Land. [owned] tells whether it belongs to the farm.
class HitLand extends MapHit {
  const HitLand(this.x, this.y, this.plot, {required this.owned});

  final int x;
  final int y;
  final int plot;
  final bool owned;
}
