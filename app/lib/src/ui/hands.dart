/// What panels may ask the farm screen to do.
library;

import 'package:kamionka_rules/kamionka_rules.dart';

/// `GameController.act`, handed down to the rows of a panel.
typedef Act = Outcome Function(
  Outcome Function(GameEngine engine, int now) action,
);

/// The panels of the farm screen.
enum PanelKind { build, store, orders, tasks, people, place, land, settings }

abstract interface class FarmHands {
  void openPanel(PanelKind panel);
  void closePanel();

  /// Shows one building or field, and moves the map to it.
  void openPlace(int id);
  void openQuarry();

  /// Closes the panel and moves the map to the wagon on the road.
  void showCaravan();

  /// Takes a new building in hand.
  void startBuilding(BuildingDef def);

  /// Takes a standing building in hand.
  void startMoving(Placed entry);

  /// Sows field [id] and keeps the seed in hand for the next fields.
  void sow(String crop, {int? id});
  void sowAll(String crop);
  void harvestAll();
  void visit(String id);

  /// Leads the player to the place where a task is done.
  void guide(QuestDef quest);

  /// Takes a postcard or a bonus sent by a friend. True when it was good.
  bool useCode(String text);
  void say(String text, {String? sprite});
}
