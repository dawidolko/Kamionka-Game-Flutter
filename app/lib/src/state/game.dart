/// The running game: the engine, the clock, saving, and news for the screens.
library;

import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../audio/sounds.dart';
import '../web/browser.dart';
import 'store.dart';

final gameDataProvider = Provider<GameData>(
  (ref) => throw UnimplementedError('Set in boot()'),
);

/// The farm at one moment. The engine changes in place, so every change comes
/// with a new view.
class GameView {
  const GameView(this.engine, this.now);

  final GameEngine engine;
  final int now;

  GameState get state => engine.state;
  GameData get data => engine.data;
}

/// Something to tell the player.
class Notice {
  const Notice(this.events, this.problem);

  final List<GameEvent> events;
  final Problem? problem;
}

/// True when the game was opened in another tab, which now owns the save.
final elsewhereProvider = NotifierProvider<Elsewhere, bool>(Elsewhere.new);

class Elsewhere extends Notifier<bool> {
  @override
  bool build() => false;

  void leave() => state = true;
}

final gameProvider = NotifierProvider<GameController, GameView?>(
  GameController.new,
);

class GameController extends Notifier<GameView?> {
  final StreamController<Notice> _notices = StreamController.broadcast();
  Timer? _clock;
  Timer? _saving;

  /// Results of actions, in the order they happened.
  Stream<Notice> get notices => _notices.stream;

  /// Visitors who came while the game was closed; the farm screen shows them
  /// once and clears the list.
  List<GameEvent> awayNews = [];

  int get _now => DateTime.now().millisecondsSinceEpoch;

  @override
  GameView? build() {
    ref.onDispose(() {
      _clock?.cancel();
      _saving?.cancel();
      unawaited(_notices.close());
    });
    return null;
  }

  bool get hasSave => ref.read(storeProvider).readGame() != null;

  void resume() {
    final saved = ref.read(storeProvider).readGame();
    if (saved != null) {
      _open(saved);
    }
  }

  void startNew(String farmName) {
    final now = _now;
    final engine = GameEngine.newGame(
      ref.read(gameDataProvider),
      seed: now & 0x7FFFFFFF,
      farmName: farmName,
      now: now,
    );
    _open(engine.state);
  }

  void _open(GameState saved) {
    final now = _now;
    final engine = GameEngine(ref.read(gameDataProvider), saved);
    awayNews = [
      for (final event in engine.tick(now).events)
        if (event.type == GameEventType.bonus ||
            event.type == GameEventType.leagueEnded)
          event,
    ];
    state = GameView(engine, now);
    _clock?.cancel();
    _clock = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
    _scheduleSave();
  }

  void _tick() {
    final view = state;
    if (view != null) {
      if (!ownsTheSave()) {
        _clock?.cancel();
        _saving?.cancel();
        ref.read(elsewhereProvider.notifier).leave();
        return;
      }
      final now = _now;
      final outcome = view.engine.tick(now);
      state = GameView(view.engine, now);
      if (outcome.events.isNotEmpty) {
        _tell(outcome);
      }
    }
  }

  /// Runs [action] on the engine, then tells the screens and saves.
  Outcome act(Outcome Function(GameEngine engine, int now) action) {
    final view = state!;
    final now = _now;
    final passed = view.engine.tick(now);
    if (passed.events.isNotEmpty) {
      _tell(passed);
    }
    final outcome = action(view.engine, now);
    state = GameView(view.engine, now);
    _tell(outcome);
    return outcome;
  }

  void _tell(Outcome outcome) {
    _notices.add(Notice(outcome.events, outcome.problem));
    _playSounds(outcome);
    if (outcome.ok) {
      _scheduleSave();
    }
  }

  void _scheduleSave() {
    _saving ??= Timer(const Duration(seconds: 1), () {
      _saving = null;
      final view = state;
      if (view != null && ownsTheSave()) {
        ref.read(storeProvider).writeGame(view.state).ignore();
      }
    });
  }

  /// Replaces the farm with one from an exported text. False when it is not
  /// a save of this game.
  bool importSave(String text) {
    try {
      _open(GameState.decode(text.trim()));
      return true;
    } on Object {
      return false;
    }
  }

  Future<void> deleteFarm() async {
    _clock?.cancel();
    _saving?.cancel();
    _saving = null;
    state = null;
    await ref.read(storeProvider).deleteGame();
  }

  static const Map<GameEventType, String> _sounds = {
    GameEventType.levelUp: 'level',
    GameEventType.leagueEnded: 'level',
    GameEventType.questDone: 'quest',
    GameEventType.badge: 'quest',
    GameEventType.orderDone: 'order',
    GameEventType.bonus: 'bonus',
    GameEventType.built: 'built',
    GameEventType.harvested: 'harvest',
    GameEventType.collected: 'collect',
    GameEventType.planted: 'plant',
    GameEventType.watered: 'water',
    GameEventType.helped: 'collect',
    GameEventType.placed: 'hammer',
    GameEventType.jobStarted: 'tap',
    GameEventType.coins: 'coin',
  };

  /// One sound per action: the most important thing that happened.
  void _playSounds(Outcome outcome) {
    final sounds = ref.read(soundsProvider);
    if (!outcome.ok) {
      sounds.play('error');
      return;
    }
    for (final entry in _sounds.entries) {
      if (outcome.events.any((event) => event.type == entry.key)) {
        sounds.play(entry.value);
        return;
      }
    }
  }
}
