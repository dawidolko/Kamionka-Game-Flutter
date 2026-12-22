/// The farm: the map, what floats above it, the panels, and the visits.
library;

import 'dart:async';

import 'package:flame/game.dart';
import 'package:flutter/gestures.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../audio/sounds.dart';
import '../state/game.dart';
import '../state/settings.dart';
import '../text/strings.dart';
import '../web/browser.dart';
import '../world/farm_game.dart';
import '../world/landscape.dart';
import '../world/scene.dart';
import 'cards.dart';
import 'glaze.dart';
import 'hands.dart';
import 'hud.dart';
import 'language_switch.dart';
import 'panels/build_panel.dart';
import 'panels/land_panel.dart';
import 'panels/orders_panel.dart';
import 'panels/people_panel.dart';
import 'panels/place_panel.dart';
import 'panels/settings_panel.dart';
import 'panels/store_panel.dart';
import 'panels/tasks_panel.dart';
import 'quarry_screen.dart';
import 'theme.dart';

class FarmScreen extends ConsumerStatefulWidget {
  const FarmScreen({super.key});

  @override
  ConsumerState<FarmScreen> createState() => _FarmScreenState();
}

class _Toast {
  _Toast(this.text, this.sprite);

  final String text;
  final String? sprite;

  /// Takes the message away after a while.
  Timer? timer;
}

class _FarmScreenState extends ConsumerState<FarmScreen> implements FarmHands {
  late final FarmGame _game;
  late final StreamSubscription<Notice> _news;
  final FocusNode _focus = FocusNode(debugLabel: 'farm');
  final List<_Toast> _toasts = [];

  /// Cards that wait to be read, such as a new level.
  final List<Widget Function(VoidCallback close)> _cards = [];
  String _sceneKey = '';

  PanelKind? _panel;
  int _placeId = 0;
  int _plot = 0;
  bool _inQuarry = false;
  Ghost? _ghost;
  String? _seed;
  FarmView? _visit;

  GameController get _controller => ref.read(gameProvider.notifier);
  GameView get _view => ref.read(gameProvider)!;
  Strings get _t => ref.read(stringsProvider);

  @override
  void initState() {
    super.initState();
    final view = _view;
    _game = FarmGame(
      data: view.data,
      scene: _sceneOf(view),
      moment: _momentOf(view),
    );
    _sceneKey = _keyOf(view);
    _news = _controller.notices.listen(_onNotice);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final code = takeCode();
      if (mounted && code.isNotEmpty) {
        useCode(code);
      }
    });
    final away = _controller.awayNews;
    if (away.isNotEmpty) {
      _controller.awayNews = [];
      _cards.add((close) => AwayCard(events: away, onClose: close));
    }
  }

  @override
  void dispose() {
    unawaited(_news.cancel());
    for (final toast in _toasts) {
      toast.timer?.cancel();
    }
    _focus.dispose();
    super.dispose();
  }

  // What the map shows.

  FarmScene _sceneOf(GameView view) {
    final visit = _visit;
    if (visit != null) {
      final helps = view.engine.helpsLeft(visit.id, view.now);
      return FarmScene(
        placed: visit.placed,
        plots: visit.plots,
        quarryLevel: 1 + visit.level ~/ 3,
        isOwn: false,
        openSpots: {
          if (helps > 0)
            for (final spot in visit.spots)
              if (!view.engine.spotDone(visit.id, spot, view.now)) spot,
        },
      );
    }
    final offer = view.engine.nextPlot;
    final canBuy = offer != null && view.state.level >= offer.level;
    return FarmScene(
      placed: view.state.placed,
      plots: view.state.plots,
      quarryLevel: view.engine.quarryLevel,
      plotPrice: canBuy ? offer.cost.coins : null,
      hasCaravan: view.engine.caravanComes,
    );
  }

  Moment _momentOf(GameView view) {
    final settings = ref.read(settingsProvider);
    final clock = DateTime.now();
    return Moment(
      now: view.now,
      season: view.engine.calendar.seasonAt(view.now).id,
      weather: view.engine.calendar.weatherAt(view.now),
      hour: settings.alwaysDay ? 12 : clock.hour + clock.minute / 60,
      calm: settings.reducedMotion,
    );
  }

  /// Changes whenever the map has to be sorted again.
  String _keyOf(GameView view) {
    final visit = _visit;
    if (visit != null) {
      return '${visit.id} ${view.state.friends[visit.id]?.spots}';
    }
    return [
      view.state.farmId,
      view.state.plots.length,
      view.state.level,
      for (final entry in view.state.placed)
        '${entry.id}:${entry.x}:${entry.y}:${entry.level}',
    ].join(' ');
  }

  void _sync(GameView view) {
    _game
      ..moment = _momentOf(view)
      ..orderReady = view.state.orders.any(view.engine.canDeliver);
    final key = _keyOf(view);
    if (key != _sceneKey) {
      _sceneKey = key;
      _game.show(_sceneOf(view));
    }
    ref
        .read(soundsProvider)
        .playTune(night: _game.moment.hour >= 20 || _game.moment.hour < 6);
  }

  // News.

  void _onNotice(Notice notice) {
    if (!mounted) {
      return;
    }
    final t = _t;
    final problem = notice.problem;
    if (problem != null) {
      say(t('problem.${problem.name}'));
      return;
    }
    for (final event in notice.events) {
      switch (event.type) {
        case GameEventType.items:
          if (event.target != null && !_inQuarry) {
            for (final item in event.items.entries) {
              _game.float(event.target, '+${item.value}', 'item_${item.key}');
            }
          }
        case GameEventType.levelUp:
          setState(
            () => _cards.add(
              (close) => LevelCard(level: event.amount, onClose: close),
            ),
          );
        case GameEventType.leagueEnded:
          setState(
            () => _cards.add(
              (close) => LeagueCard(
                rank: event.amount,
                tier: event.id,
                onClose: close,
              ),
            ),
          );
        case GameEventType.built:
          say(
            t(event.amount > 1 ? 'news.upgraded' : 'news.built', {
              'name': t('building.${event.id}'),
              'level': event.amount,
            }),
            sprite: 'ui_build',
          );
        case GameEventType.bonus:
          say(
            t('news.bonus.${event.id}', {'name': visitorName(event.from)}),
            sprite: event.from.startsWith('@')
                ? 'ui_cheer'
                : 'face_${event.from}',
          );
        case GameEventType.orderDone:
          say(t('news.order'), sprite: 'ui_orders');
        case GameEventType.questDone:
          say(
            t('news.quest', {'name': t('quest.${event.id}')}),
            sprite: 'ui_gift',
          );
        case GameEventType.badge:
          say(
            t('news.badge', {
              'name': t('badge.${event.id}'),
              'n': event.amount,
            }),
            sprite: 'ui_league',
          );
        case GameEventType.guildDone:
          say(
            t('news.guild', {'name': t('guild.${event.id}')}),
            sprite: 'ui_people',
          );
        case GameEventType.friendship:
          say(
            t('news.friendship', {
              'name':
                  _view.data.neighbours[event.id]?.name ??
                  _view.engine.postcardOf(event.id)?.name ??
                  '',
              'n': event.amount,
            }),
            sprite: 'ui_gift',
          );
        case GameEventType.overflowSold when !_inQuarry:
          say(
            t('news.overflow', {'n': event.id, 'coins': event.amount}),
            sprite: 'ui_store',
          );
        case GameEventType.helped:
          _game.float(event.target, '+1', 'ui_cheer');
        case GameEventType.watered:
          _game.float(event.target, _t('field.faster'), 'ui_water');
        default:
          break;
      }
    }
  }

  String visitorName(String id) => id.startsWith('@')
      ? id.substring(1)
      : _view.data.neighbours[id]?.name ?? id;

  @override
  void say(String text, {String? sprite}) {
    if (_toasts.any((toast) => toast.text == text)) {
      return;
    }
    final toast = _Toast(text, sprite);
    setState(() {
      _toasts.add(toast);
      if (_toasts.length > 3) {
        _toasts.removeAt(0).timer?.cancel();
      }
    });
    toast.timer = Timer(const Duration(milliseconds: 3600), () {
      if (mounted) {
        setState(() => _toasts.remove(toast));
      }
    });
  }

  // What panels ask for.

  void _tap() => ref.read(soundsProvider).play('tap');

  @override
  void openPanel(PanelKind panel) {
    ref.read(soundsProvider).play('open');
    setState(() {
      _dropAll();
      _inQuarry = false;
      _panel = panel;
      _atCaravan = false;
    });
  }

  @override
  void showCaravan() {
    closePanel();
    _game.goTo(caravanStop.x + 0.6, caravanStop.y - 1.5);
  }

  void _openCaravan() {
    openPanel(PanelKind.orders);
    setState(() => _atCaravan = true);
  }

  @override
  void closePanel() {
    if (_panel != null) {
      _tap();
    }
    setState(() => _panel = null);
    _focus.requestFocus();
  }

  @override
  void openPlace(int id) {
    final entry = _view.state.byId(id);
    if (entry == null) {
      return;
    }
    _placeId = id;
    openPanel(PanelKind.place);
    final half = _view.data.building(entry.def).size / 2;
    if (entry.def == 'quarry') {
      _game.goTo(6, 6);
    } else {
      _game.goTo(entry.x + half, entry.y + half);
    }
  }

  @override
  void openQuarry() {
    ref.read(soundsProvider).play('open');
    setState(() {
      _dropAll();
      _inQuarry = true;
    });
  }

  void _dropAll() {
    _panel = null;
    _seed = null;
    _ghost = null;
    _game.hold(null);
  }

  @override
  void startBuilding(BuildingDef def) {
    _tap();
    final problem = _view.engine.buildProblem(def);
    if (problem != null) {
      say(_t('problem.${problem.name}'));
      return;
    }
    final center = _game.tileAtCenter();
    final spot = _freeSpot(def, center.$1, center.$2);
    if (spot == null) {
      say(_t('place.full'));
      return;
    }
    setState(() {
      _dropAll();
      _ghost = Ghost(def: def, x: spot.$1, y: spot.$2);
    });
    _holdGhost(follow: true);
  }

  @override
  void startMoving(Placed entry) {
    _tap();
    setState(() {
      _dropAll();
      _ghost = Ghost(
        def: _view.data.building(entry.def),
        x: entry.x,
        y: entry.y,
        moving: entry.id,
      );
    });
    _holdGhost(follow: true);
  }

  /// The free place nearest to a tile.
  (int, int)? _freeSpot(BuildingDef def, int nearX, int nearY) {
    (int, int)? best;
    var bestDistance = 1 << 30;
    for (var y = 0; y < _view.data.mapSize; y++) {
      for (var x = 0; x < _view.data.mapSize; x++) {
        final dx = x - nearX;
        final dy = y - nearY;
        final distance = dx * dx + dy * dy;
        if (distance < bestDistance && _view.engine.canPlace(def, x, y)) {
          best = (x, y);
          bestDistance = distance;
        }
      }
    }
    return best;
  }

  void _holdGhost({bool follow = false}) {
    final ghost = _ghost!;
    _game.hold(
      ghost,
      fits: _view.engine.canPlace(
        ghost.def,
        ghost.x,
        ghost.y,
        ignoring: ghost.moving,
      ),
    );
    if (follow) {
      final half = ghost.def.size / 2;
      _game.goTo(ghost.x + half, ghost.y + half);
    }
    setState(() {});
  }

  void _shiftGhost(int dx, int dy) {
    final ghost = _ghost!;
    final limit = _view.data.mapSize - ghost.def.size;
    ghost
      ..x = (ghost.x + dx).clamp(0, limit)
      ..y = (ghost.y + dy).clamp(0, limit);
    _holdGhost(follow: true);
  }

  void _putGhost() {
    final ghost = _ghost!;
    final moving = ghost.moving;
    final outcome = _controller.act(
      (engine, now) => moving == null
          ? engine.build(ghost.def.id, ghost.x, ghost.y, now)
          : engine.move(moving, ghost.x, ghost.y),
    );
    if (!outcome.ok) {
      return;
    }
    // Fields and decorations usually come in rows, so the next one is ready.
    final again =
        moving == null &&
        (ghost.def.isDecor || ghost.def.isField) &&
        _view.engine.buildProblem(ghost.def) == null;
    final next = again
        ? _freeSpot(ghost.def, ghost.x + ghost.def.size, ghost.y)
        : null;
    if (next == null) {
      _cancelHand();
      return;
    }
    ghost
      ..x = next.$1
      ..y = next.$2;
    _holdGhost();
  }

  void _cancelHand() {
    setState(_dropAll);
    _focus.requestFocus();
  }

  @override
  void sow(String crop, {int? id}) {
    if (id != null) {
      _controller.act((engine, now) => engine.plant(id, crop, now));
    }
    setState(() {
      _panel = null;
      _seed = _emptyFields().isEmpty ? null : crop;
    });
  }

  List<Placed> _emptyFields() => [
    for (final entry in _view.state.placed)
      if (entry.def == 'field' && entry.crop == null && !entry.isBuilding)
        entry,
  ];

  @override
  void sowAll(String crop) {
    for (final entry in _emptyFields()) {
      final outcome = _controller.act(
        (engine, now) => engine.plant(entry.id, crop, now),
      );
      if (!outcome.ok) {
        break;
      }
    }
    setState(() {
      _seed = null;
      _panel = null;
    });
  }

  @override
  void harvestAll() {
    final now = _view.now;
    for (final entry in List.of(_view.state.placed)) {
      if (entry.crop != null && entry.readyAt <= now) {
        _controller.act((engine, now) => engine.harvest(entry.id, now));
      } else if (_view.engine.finishedJobs(entry, now) > 0) {
        _controller.act((engine, now) => engine.collect(entry.id, now));
      }
    }
  }

  @override
  void visit(String id) {
    final view = _view;
    final day = view.engine.calendar.dayOf(view.now);
    final neighbour = view.data.neighbours[id];
    final farm = neighbour != null
        ? botFarm(neighbour, view.data, day)
        : view.engine.postcardOf(id)?.view(view.data, day);
    if (farm == null) {
      return;
    }
    ref.read(soundsProvider).play('open');
    setState(() {
      _dropAll();
      _visit = farm;
    });
    _refreshScene();
    _game.goTo(11, 10.5);
  }

  void _goHome() {
    _tap();
    setState(() => _visit = null);
    _refreshScene();
    _game.goTo(11, 10.5);
  }

  void _refreshScene() {
    _sceneKey = _keyOf(_view);
    _game.show(_sceneOf(_view));
  }

  @override
  bool useCode(String text) {
    final isBonus = text.contains('${BonusCode.prefix}.');
    final outcome = _controller.act(
      (engine, now) =>
          isBonus ? engine.redeemBonus(text, now) : engine.addPostcard(text),
    );
    if (outcome.ok && !isBonus) {
      say(_t('friends.added'), sprite: 'ui_people');
    }
    return outcome.ok;
  }

  @override
  void guide(QuestDef quest) {
    final state = _view.state;
    final stat = quest.stat;
    if (const {'rocks', 'kegs', 'slides', 'layer'}.contains(stat)) {
      openQuarry();
    } else if (stat.startsWith('level.')) {
      openPlace(state.firstOf(stat.substring(6))!.id);
    } else if (stat.startsWith('harvest')) {
      final field = _emptyFields().firstOrNull ?? state.firstOf('field');
      field == null ? openPanel(PanelKind.build) : openPlace(field.id);
    } else if (stat.startsWith('make.')) {
      final item = stat.substring(5);
      for (final entry in state.placed) {
        final recipes = _view.data.building(entry.def).recipes;
        if (recipes.any((recipe) => recipe.outputs.containsKey(item))) {
          openPlace(entry.id);
          return;
        }
      }
      openPanel(PanelKind.build);
    } else if (stat == 'order') {
      openPanel(PanelKind.orders);
    } else if (stat == 'help' || stat == 'bonus') {
      openPanel(PanelKind.people);
    } else if (stat == 'plots') {
      _plot = _nextPlotToBuy();
      openPanel(PanelKind.land);
    } else {
      openPanel(PanelKind.build);
    }
  }

  int _nextPlotToBuy() {
    final data = _view.data;
    final side = data.plotsPerSide;
    for (final plot in [1, 3, 5, 7]) {
      if (!_view.state.plots.contains(plot)) {
        return plot;
      }
    }
    for (var plot = 0; plot < side * side; plot++) {
      if (plot != data.quarryPlot && !_view.state.plots.contains(plot)) {
        return plot;
      }
    }
    return data.quarryPlot;
  }

  // Touch.

  void _onTap(Offset at) {
    _focus.requestFocus();
    if (_ghost case final ghost?) {
      final hit = _game.tileUnder(at);
      if (hit != null) {
        final back = (ghost.def.size - 1) ~/ 2;
        final limit = _view.data.mapSize - ghost.def.size;
        ghost
          ..x = (hit.$1 - back).clamp(0, limit)
          ..y = (hit.$2 - back).clamp(0, limit);
        _tap();
        _holdGhost();
      }
      return;
    }
    final hit = _game.hitAt(at);
    if (_visit != null) {
      if (hit is HitPlaced) {
        _helpAt(hit.id);
      }
      return;
    }
    switch (hit) {
      case HitPlaced(:final id):
        _touch(id);
      case HitQuarry():
        openQuarry();
      case HitCaravan():
        _openCaravan();
      case HitLand(:final plot, owned: false):
        if (plot != _view.data.quarryPlot) {
          _plot = plot;
          openPanel(PanelKind.land);
        }
      default:
        if (_panel != null) {
          closePanel();
        }
    }
  }

  void _helpAt(int spot) {
    final visit = _visit!;
    if (_game.scene.openSpots.contains(spot)) {
      _controller.act((engine, now) => engine.help(visit.id, spot, now));
    }
  }

  /// A tap on something of the player's own: the most useful action first.
  void _touch(int id) {
    final entry = _view.state.byId(id);
    if (entry == null) {
      return;
    }
    final now = _view.now;
    final def = _view.data.building(entry.def);
    if (def.isField && !entry.isBuilding) {
      final seed = _seed;
      if (entry.crop == null && seed != null) {
        final outcome = _controller.act(
          (engine, now) => engine.plant(id, seed, now),
        );
        if (!outcome.ok || _emptyFields().isEmpty) {
          setState(() => _seed = null);
        }
        return;
      }
      if (entry.crop != null && entry.readyAt <= now) {
        _controller.act((engine, now) => engine.harvest(id, now));
        return;
      }
      if (entry.crop != null && !entry.watered) {
        _controller.act((engine, now) => engine.water(id, now));
        return;
      }
    }
    if (_view.engine.finishedJobs(entry, now) > 0) {
      _controller.act((engine, now) => engine.collect(id, now));
      return;
    }
    switch (entry.def) {
      case 'board':
        openPanel(PanelKind.orders);
      case 'barn' when !entry.isBuilding:
        openPanel(PanelKind.store);
      default:
        openPlace(id);
    }
  }

  // Keys.

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent || !node.hasPrimaryFocus) {
      return KeyEventResult.ignored;
    }
    final key = event.logicalKey;
    final step = switch (key) {
      LogicalKeyboardKey.arrowUp => (0, -1),
      LogicalKeyboardKey.arrowDown => (0, 1),
      LogicalKeyboardKey.arrowLeft => (-1, 0),
      LogicalKeyboardKey.arrowRight => (1, 0),
      _ => null,
    };
    if (step != null) {
      if (_ghost != null) {
        _shiftGhost(step.$1, step.$2);
      } else {
        _game.pan(Offset(-step.$1 * 60, -step.$2 * 60));
      }
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.enter && _ghost != null) {
      _putGhost();
    } else if (key == LogicalKeyboardKey.escape) {
      _ghost != null || _seed != null ? _cancelHand() : closePanel();
    } else if (event.character == '+' || event.character == '=') {
      _game.zoomBy(1.2);
    } else if (event.character == '-') {
      _game.zoomBy(1 / 1.2);
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  // The screen.

  @override
  Widget build(BuildContext context) {
    ref
      ..listen(gameProvider, (_, next) {
        if (next != null) {
          _sync(next);
        }
      })
      ..listen(settingsProvider, (_, _) => _sync(_view));
    final view = ref.watch(gameProvider);
    final t = ref.watch(stringsProvider);
    final leftHanded = ref.watch(settingsProvider.select((s) => s.leftHanded));
    if (view == null) {
      return const SizedBox.shrink();
    }
    final wide = MediaQuery.sizeOf(context).width >= 860;
    final card = _cards.firstOrNull;
    final elsewhere = ref.watch(elsewhereProvider);
    return Scaffold(
      resizeToAvoidBottomInset: true,
      body: Stack(
        fit: StackFit.expand,
        children: [
          ExcludeFocus(excluding: _inQuarry, child: _map(t)),
          if (_inQuarry)
            QuarryScreen(
              hands: this,
              onClose: () {
                _tap();
                setState(() => _inQuarry = false);
                _focus.requestFocus();
              },
            )
          else ...[
            SafeArea(
              // On a wide screen the panel stands beside the buttons.
              minimum: const EdgeInsets.all(10).copyWith(
                left: wide && _panel != null && leftHanded ? 482 : 10,
                right: wide && _panel != null && !leftHanded ? 482 : 10,
              ),
              child: _visit == null
                  ? _ownHud(view, t, leftHanded, wide)
                  : _visitHud(view, t),
            ),
            if (_panel != null) _panelLayer(view, t, wide, leftHanded),
          ],
          _toastLayer(),
          if (elsewhere)
            const CardLayer(child: ElsewhereCard())
          else if (card != null)
            CardLayer(
              child: card(() {
                _tap();
                setState(() => _cards.removeAt(0));
              }),
            ),
        ],
      ),
    );
  }

  Widget _map(Strings t) => Focus(
    focusNode: _focus,
    autofocus: true,
    onKeyEvent: _onKey,
    onFocusChange: (focused) {
      final ring =
          focused &&
          HardwareKeyboard.instance.isLogicalKeyPressed(LogicalKeyboardKey.tab);
      if (ring != _mapRing) {
        setState(() => _mapRing = ring);
      }
    },
    child: Semantics(
      label: t('map.label'),
      child: Listener(
        onPointerSignal: (event) {
          if (event is PointerScrollEvent) {
            _game.zoomAt(
              event.scrollDelta.dy > 0 ? 1 / 1.1 : 1.1,
              event.localPosition,
            );
          }
        },
        child: GestureDetector(
          excludeFromSemantics: true,
          onTapUp: (details) {
            if (_mapRing) {
              setState(() => _mapRing = false);
            }
            _onTap(details.localPosition);
          },
          onScaleUpdate: (details) {
            if (details.scale != 1) {
              _game.zoomAt(details.scale / _lastScale, details.localFocalPoint);
              _lastScale = details.scale;
            }
            _game.pan(details.focalPointDelta);
          },
          onScaleStart: (_) => _lastScale = 1,
          onScaleEnd: (details) =>
              _game.fling(details.velocity.pixelsPerSecond),
          // The game widget brings a focus node of its own. Two nodes under
          // one name for screen readers would hold the Tab key on the map.
          child: ExcludeFocus(
            child: DecoratedBox(
              position: DecorationPosition.foreground,
              decoration: BoxDecoration(
                border: Border.all(
                  color: _mapRing ? Tones.wheat : Colors.transparent,
                  width: 5,
                ),
              ),
              child: GameWidget(game: _game, autofocus: false),
            ),
          ),
        ),
      ),
    ),
  );

  double _lastScale = 1;

  /// The panel of orders opens at the caravan.
  bool _atCaravan = false;

  /// The Tab key has come to the map.
  bool _mapRing = false;

  Widget _ownHud(GameView view, Strings t, bool leftHanded, bool wide) {
    final engine = view.engine;
    final calendar = engine.calendar;
    final tools = Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const LanguageSwitch(axis: Axis.vertical),
        const SizedBox(height: 8),
        RoundButton(
          icon: Icons.settings_rounded,
          label: t('settings.title'),
          onPressed: () => openPanel(PanelKind.settings),
        ),
        const SizedBox(height: 8),
        RoundButton(
          icon: Icons.add_rounded,
          label: t('map.closer'),
          onPressed: () => _game.zoomBy(1.25),
        ),
        const SizedBox(height: 8),
        RoundButton(
          icon: Icons.remove_rounded,
          label: t('map.farther'),
          onPressed: () => _game.zoomBy(1 / 1.25),
        ),
      ],
    );
    final readyOrders = view.state.orders.where(engine.canDeliver).length;
    final readyTasks =
        engine.activeQuests.where(engine.questReady).length +
        view.data.badges.where(engine.badgeReady).length;
    final hand = _handBar(view, t);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            LevelBadge(view: view, t: t),
            const SizedBox(width: 8),
            if (wide)
              Plaque(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      view.state.farmName,
                      style: Lettering.heading.copyWith(fontSize: 18),
                    ),
                    Text(
                      '${t('season.${calendar.seasonAt(view.now).id}')}, '
                      '${t('weather.${calendar.weatherAt(view.now)}')}',
                      style: Lettering.small,
                    ),
                  ],
                ),
              ),
            const SizedBox(width: 8),
            Expanded(
              child: Align(
                alignment: Alignment.topRight,
                child: Purse(
                  view: view,
                  t: t,
                  onEnergy: () => openPanel(PanelKind.people),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (leftHanded) tools,
            if (!leftHanded && _ghost == null)
              TaskTag(
                view: view,
                t: t,
                onTap: () => openPanel(PanelKind.tasks),
              ),
            const Spacer(),
            if (leftHanded && _ghost == null)
              TaskTag(
                view: view,
                t: t,
                onTap: () => openPanel(PanelKind.tasks),
              ),
            if (!leftHanded) tools,
          ],
        ),
        const Spacer(),
        Center(
          child:
              hand ??
              Dock(
                items: [
                  DockItem('ui_quarry', t('dock.quarry'), openQuarry),
                  DockItem(
                    'ui_build',
                    t('dock.build'),
                    () => openPanel(PanelKind.build),
                  ),
                  DockItem(
                    'ui_store',
                    t('dock.store'),
                    () => openPanel(PanelKind.store),
                  ),
                  DockItem(
                    'ui_orders',
                    t('dock.orders'),
                    () => openPanel(PanelKind.orders),
                    badge: readyOrders,
                  ),
                  DockItem(
                    'ui_quests',
                    t('dock.tasks'),
                    () => openPanel(PanelKind.tasks),
                    badge: readyTasks,
                  ),
                  DockItem(
                    'ui_people',
                    t('dock.people'),
                    () => openPanel(PanelKind.people),
                  ),
                ],
              ),
        ),
      ],
    );
  }

  /// The bar that replaces the main buttons while something is in hand.
  Widget? _handBar(GameView view, Strings t) {
    final ghost = _ghost;
    final seed = _seed;
    if (ghost != null) {
      final name = t('building.${ghost.def.id}');
      return Plaque(
        padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              t(ghost.moving == null ? 'place.where' : 'place.moveWhere', {
                'name': name,
              }),
              style: Lettering.heading.copyWith(fontSize: 18),
              textAlign: TextAlign.center,
            ),
            Text(t('place.hint'), style: Lettering.small),
            if (ghost.moving == null) ...[
              const SizedBox(height: 6),
              CostRow(
                cost: view.engine.buildCost(ghost.def),
                state: view.state,
                t: t,
              ),
            ],
            const SizedBox(height: 8),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClayButton(
                  label: t('place.done'),
                  tone: ButtonTone.plain,
                  onPressed: _cancelHand,
                ),
                const SizedBox(width: 12),
                ClayButton(
                  label: t(ghost.moving == null ? 'place.put' : 'place.move'),
                  icon: Icons.check_rounded,
                  onPressed: _game.ghostFits ? _putGhost : null,
                ),
              ],
            ),
          ],
        ),
      );
    }
    if (seed != null) {
      return Plaque(
        padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                SpriteView('item_$seed', size: 34),
                const SizedBox(width: 10),
                Flexible(
                  child: Text(
                    t('sow.hint', {'name': t('item.$seed')}),
                    style: Lettering.text,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClayButton(
                  label: t('sow.stop'),
                  tone: ButtonTone.plain,
                  onPressed: _cancelHand,
                ),
                const SizedBox(width: 12),
                ClayButton(
                  label: t('sow.all', {'n': _emptyFields().length}),
                  tone: ButtonTone.moss,
                  onPressed: () => sowAll(seed),
                ),
              ],
            ),
          ],
        ),
      );
    }
    return null;
  }

  /// What the neighbour says today: about their trade, the season, or you.
  String _talk(GameView view, Strings t) {
    final neighbour = view.data.neighbours[_visit!.id]!;
    final calendar = view.engine.calendar;
    final pick =
        hash32('${neighbour.id}-${calendar.dayOf(view.now)}') %
        (view.engine.friendshipWith(neighbour.id).level >= 3 ? 5 : 4);
    return switch (pick) {
      0 || 1 => t('talk.${neighbour.trait}.$pick'),
      2 || 3 => t('talk.${calendar.seasonAt(view.now).id}.${pick - 2}'),
      _ => t('talk.friend'),
    };
  }

  Widget _visitHud(GameView view, Strings t) {
    final visit = _visit!;
    final helps = view.engine.helpsLeft(visit.id, view.now);
    final isFriend = visit.id.startsWith('friend:');
    final open = _game.scene.openSpots.toList();
    return Column(
      children: [
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: Plaque(
            padding: const EdgeInsets.fromLTRB(10, 8, 12, 8),
            child: Row(
              children: [
                SpriteView(
                  isFriend ? 'ui_people' : 'face_${visit.id}',
                  size: 60,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          t('visit.title', {'name': visit.name}),
                          style: Lettering.heading,
                        ),
                      ),
                      Text(
                        helps > 0
                            ? t('visit.help', {'n': helps})
                            : t('visit.enough'),
                        style: Lettering.text.copyWith(fontSize: 16),
                      ),
                      if (!isFriend)
                        Text(
                          t('talk.quote', {'text': _talk(view, t)}),
                          style: Lettering.small.copyWith(
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const Spacer(),
        Wrap(
          spacing: 12,
          runSpacing: 8,
          alignment: WrapAlignment.center,
          children: [
            ClayButton(
              label: t('visit.home'),
              tone: ButtonTone.cobalt,
              onPressed: _goHome,
            ),
            if (open.isNotEmpty)
              ClayButton(
                label: t('visit.next'),
                sprite: 'ui_water',
                onPressed: () => _helpAt(open.first),
              )
            else
              ClayButton(
                label: t('visit.others'),
                sprite: 'ui_people',
                onPressed: () {
                  _goHome();
                  openPanel(PanelKind.people);
                },
              ),
          ],
        ),
        const SizedBox(height: 6),
      ],
    );
  }

  Widget _panelLayer(GameView view, Strings t, bool wide, bool leftHanded) {
    final size = MediaQuery.sizeOf(context);
    final panel = FocusScope(
      autofocus: true,
      onKeyEvent: (_, event) {
        if (event is KeyDownEvent &&
            event.logicalKey == LogicalKeyboardKey.escape) {
          closePanel();
          return KeyEventResult.handled;
        }
        return KeyEventResult.ignored;
      },
      child: _panelBody(view, t, wide),
    );
    if (wide) {
      return SafeArea(
        minimum: const EdgeInsets.all(12),
        child: Align(
          alignment: leftHanded ? Alignment.topLeft : Alignment.topRight,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: 460,
              maxHeight: size.height - 24,
            ),
            child: panel,
          ),
        ),
      );
    }
    return Stack(
      children: [
        Positioned.fill(
          child: ExcludeSemantics(
            child: GestureDetector(
              onTap: closePanel,
              child: const ColoredBox(color: Color(0x33101B38)),
            ),
          ),
        ),
        Align(
          alignment: Alignment.bottomCenter,
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: size.height * 0.8),
            child: panel,
          ),
        ),
      ],
    );
  }

  Widget _panelBody(GameView view, Strings t, bool wide) {
    final entry = view.state.byId(_placeId);
    final (String title, String sprite, Widget body) = switch (_panel!) {
      PanelKind.build => (
        t('dock.build'),
        'ui_build',
        BuildPanel(view: view, t: t, hands: this),
      ),
      PanelKind.store => (
        t('building.barn'),
        'ui_store',
        StorePanel(view: view, t: t, hands: this),
      ),
      PanelKind.orders => (
        t('dock.orders'),
        'ui_orders',
        OrdersPanel(
          key: ValueKey(_atCaravan),
          view: view,
          t: t,
          hands: this,
          atCaravan: _atCaravan,
        ),
      ),
      PanelKind.tasks => (
        t('dock.tasks'),
        'ui_quests',
        TasksPanel(view: view, t: t, hands: this),
      ),
      PanelKind.people => (
        t('dock.people'),
        'ui_people',
        PeoplePanel(view: view, t: t, hands: this),
      ),
      PanelKind.land => (
        t('land.title'),
        'ui_build',
        LandPanel(view: view, t: t, hands: this, plot: _plot),
      ),
      PanelKind.settings => (
        t('settings.title'),
        'item_flint',
        SettingsPanel(view: view, t: t, hands: this),
      ),
      PanelKind.place => (
        entry == null ? '' : t('building.${entry.def}'),
        entry == null ? '' : placeSprite(entry),
        entry == null
            ? const SizedBox.shrink()
            : PlacePanel(view: view, t: t, hands: this, entry: entry),
      ),
    };
    return CrockPanel(
      key: ValueKey(_panel),
      title: title,
      sprite: sprite,
      closeLabel: t('close'),
      onClose: closePanel,
      fromSide: wide,
      child: body,
    );
  }

  Widget _toastLayer() => IgnorePointer(
    child: SafeArea(
      minimum: const EdgeInsets.only(top: 84),
      child: Align(
        alignment: Alignment.topCenter,
        child: Semantics(
          liveRegion: true,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final toast in _toasts)
                Container(
                  margin: const EdgeInsets.only(bottom: 6, left: 16, right: 16),
                  padding: const EdgeInsets.fromLTRB(12, 8, 16, 8),
                  constraints: const BoxConstraints(maxWidth: 420),
                  decoration: BoxDecoration(
                    color: Tones.deep,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: Tones.glaze, width: 1.5),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (toast.sprite case final sprite?) ...[
                        SpriteView(sprite, size: 34),
                        const SizedBox(width: 10),
                      ],
                      Flexible(
                        child: Text(
                          toast.text,
                          style: Lettering.text.copyWith(color: Tones.glaze),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ),
    ),
  );
}
