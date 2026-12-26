/* What panels may ask the farm screen to do.
   sow: Sows field [id] and keeps the seed in hand for the next fields.
   useCode: Takes a postcard or a bonus sent by a friend. True when it was good. */
library;

import 'package:kamionka_rules/kamionka_rules.dart';

typedef Act = Outcome Function(
  Outcome Function(GameEngine engine, int now) action,
);

enum PanelKind { build, store, orders, tasks, people, place, land, settings }

abstract interface class FarmHands {
  void openPanel(PanelKind panel);
  void closePanel();

  void openPlace(int id);
  void openQuarry();

  void showCaravan();

  void startBuilding(BuildingDef def);

  void startMoving(Placed entry);

  void sow(String crop, {int? id});
  void sowAll(String crop);
  void harvestAll();
  void visit(String id);

  void guide(QuestDef quest);

  bool useCode(String text);
  void say(String text, {String? sprite});
}
