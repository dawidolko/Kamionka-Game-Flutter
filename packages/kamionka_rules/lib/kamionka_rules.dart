/// The rules of Kamionka.
///
/// Start with [GameData] (the balance tables), create or load a [GameState]
/// and drive it through [GameEngine]. Nothing here knows about Flutter, the clock of the device or random numbers
/// from outside: time is a parameter and chance comes from a seeded generator.
library;

export 'src/bot_farm.dart';
export 'src/calendar.dart';
export 'src/definitions.dart';
export 'src/engine.dart';
export 'src/events.dart';
export 'src/postcard.dart';
export 'src/quarry_board.dart';
export 'src/rng.dart';
export 'src/state.dart';
