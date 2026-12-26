/* What the map shows: a farm, the moment, and the player's intention.
   openSpots: Things a visitor can still help with today.
   plotPrice: Price of the next plot in coins, null when none is for sale.
   calm: True when the player asked for less motion. */
library;

import 'package:kamionka_rules/kamionka_rules.dart';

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

  final Set<int> openSpots;

  final int? plotPrice;

  final bool hasCaravan;
}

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

  final double hour;

  final bool calm;
}

class Ghost {
  Ghost({required this.def, required this.x, required this.y, this.moving});

  final BuildingDef def;
  int x;
  int y;

  final int? moving;
}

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

class HitLand extends MapHit {
  const HitLand(this.x, this.y, this.plot, {required this.owned});

  final int x;
  final int y;
  final int plot;
  final bool owned;
}
