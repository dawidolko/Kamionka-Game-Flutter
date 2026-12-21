/// The people around the farm: neighbours to visit, the league, friends with
/// their postcards, and the guest book.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class PeoplePanel extends ConsumerStatefulWidget {
  const PeoplePanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  ConsumerState<PeoplePanel> createState() => _PeoplePanelState();
}

class _PeoplePanelState extends ConsumerState<PeoplePanel> {
  final TextEditingController _code = TextEditingController();
  int _tab = 0;

  Strings get t => widget.t;
  GameView get view => widget.view;
  GameEngine get engine => view.engine;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListView(
    shrinkWrap: true,
    padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
    children: [
      RimTabs(
        labels: [
          t('people.neighbours'),
          t('people.league'),
          t('people.friends'),
          t('people.guests'),
        ],
        selected: _tab,
        onSelect: (tab) => setState(() => _tab = tab),
      ),
      ...switch (_tab) {
        0 => _neighbours(),
        1 => _league(),
        2 => _friends(),
        _ => _guests(),
      },
    ],
  );

  // Neighbours.

  Widget _cheer() => Shelf(
    child: Row(
      children: [
        const SpriteView('ui_cheer', size: 48),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                t('cheer.title', {
                  'n': engine.cheer,
                  'of': view.data.whole('cheer', 'max'),
                }),
                style: Lettering.heading.copyWith(fontSize: 18),
              ),
              Text(
                engine.cheer == 0
                    ? t('cheer.none')
                    : t('cheer.text', {
                        'cap':
                            engine.cheer *
                            view.data.whole('cheer', 'capPerPoint'),
                        'regen':
                            engine.cheer *
                            view.data.whole('cheer', 'regenPercentPerPoint'),
                        'growth':
                            engine.cheer *
                            view.data.whole('cheer', 'growthPercentPerPoint'),
                      }),
                style: Lettering.small,
              ),
            ],
          ),
        ),
      ],
    ),
  );

  List<Widget> _neighbours() {
    final rows = view.data.neighbours.values.toList()
      ..sort((a, b) {
        final open = _isOpen(b.id).compareTo(_isOpen(a.id));
        return open != 0
            ? open
            : engine
                  .friendshipWith(b.id)
                  .level
                  .compareTo(engine.friendshipWith(a.id).level);
      });
    return [
      _cheer(),
      Text(
        t('people.text', {'n': engine.helpsPerVisit}),
        style: Lettering.text.copyWith(fontSize: 16),
      ),
      const SizedBox(height: 10),
      for (final neighbour in rows) _neighbour(neighbour),
    ];
  }

  int _isOpen(String id) => engine.helpsLeft(id, view.now) > 0 ? 1 : 0;

  Widget _neighbour(NeighbourDef neighbour) {
    final friend = engine.friendshipWith(neighbour.id);
    final left = engine.helpsLeft(neighbour.id, view.now);
    return Shelf(
      child: Row(
        children: [
          SpriteView('face_${neighbour.id}', size: 58),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  neighbour.name,
                  style: Lettering.heading.copyWith(fontSize: 18),
                ),
                Text(
                  '${t('trait.${neighbour.trait}')}, '
                  '${t('people.level', {'n': botLevel(neighbour)})}',
                  style: Lettering.small,
                ),
                Text(
                  left == 0
                      ? t('people.helped')
                      : friend.level > 0
                      ? t('people.friendship', {'n': friend.level})
                      : t('people.stranger'),
                  style: Lettering.small.copyWith(
                    color: left == 0 ? Tones.moss : Tones.quiet,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          ClayButton(
            label: t('people.visit'),
            semanticLabel: '${t('people.visit')}: ${neighbour.name}',
            tone: left == 0 ? ButtonTone.plain : ButtonTone.copper,
            onPressed: () => widget.hands.visit(neighbour.id),
          ),
        ],
      ),
    );
  }

  // Rankings.

  List<Widget> _league() {
    final table = engine.leagueTable(view.now);
    final week = engine.calendar.weekOf(view.now);
    final left = engine.calendar.weekStart(week + 1) - view.now;
    final promote = (view.data.config['league'] as Json)['promote'] as int;
    final demote = (view.data.config['league'] as Json)['demote'] as int;
    return [
      Text(
        t('league.title', {
          'tier': t('league.${engine.leagueTiers[view.state.leagueTier]}'),
        }),
        style: Lettering.heading,
      ),
      Text(
        t('league.text', {'time': t.time(left), 'n': promote}),
        style: Lettering.small,
      ),
      const SizedBox(height: 10),
      for (final (index, row) in table.indexed) ...[
        if (index == promote || index == table.length - demote)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 4),
            child: SizedBox(
              height: 12,
              child: CustomPaint(painter: StampPainter(color: Tones.cobalt)),
            ),
          ),
        _rank(index + 1, row),
      ],
      const SizedBox(height: 8),
      Text(t('league.points'), style: Lettering.small),
    ];
  }

  Widget _rank(int place, Standing row) => Container(
    margin: const EdgeInsets.only(bottom: 4),
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    decoration: BoxDecoration(
      color: row.isPlayer ? const Color(0xFFFFF1C9) : Colors.white,
      borderRadius: BorderRadius.circular(9),
      border: Border.all(
        color: row.isPlayer ? Tones.copper : Tones.stoneware,
        width: row.isPlayer ? 2 : 1,
      ),
    ),
    child: Row(
      children: [
        SizedBox(width: 30, child: Text('$place', style: Lettering.figure)),
        SpriteView(
          row.isPlayer
              ? 'ui_quarry'
              : row.id.startsWith('friend:')
              ? 'ui_people'
              : 'face_${row.id}',
          size: 34,
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            row.isPlayer ? t('people.you', {'name': row.name}) : row.name,
            style: Lettering.text.copyWith(
              fontWeight: row.isPlayer ? FontWeight.w700 : FontWeight.w400,
            ),
          ),
        ),
        Amount(
          sprite: 'ui_renown',
          label: t('renown'),
          text: t.number(row.points),
          size: 20,
        ),
      ],
    ),
  );

  List<Widget> _friends() {
    final table = engine.friendsTable(view.now);
    return [
      Text(t('friends.ranking'), style: Lettering.heading),
      Text(t('friends.rankingText'), style: Lettering.small),
      const SizedBox(height: 8),
      for (final (index, row) in table.indexed) _rank(index + 1, row),
      const SizedBox(height: 14),
      Text(t('friends.real'), style: Lettering.heading),
      Text(t('friends.realText'), style: Lettering.small),
      const SizedBox(height: 10),
      ClayButton(
        label: t('friends.copyCard'),
        icon: Icons.mail_outline_rounded,
        tone: ButtonTone.cobalt,
        expand: true,
        onPressed: () => _copy(engine.ownPostcard.encode(), 'friends.copied'),
      ),
      const SizedBox(height: 12),
      TextField(
        controller: _code,
        minLines: 1,
        maxLines: 3,
        style: Lettering.text,
        decoration: InputDecoration(
          labelText: t('friends.paste'),
          labelStyle: Lettering.text.copyWith(color: Tones.quiet),
        ),
      ),
      const SizedBox(height: 8),
      ClayButton(label: t('friends.use'), expand: true, onPressed: _useCode),
      const SizedBox(height: 12),
      for (final json in view.state.postcards)
        _friend('friend:${json['id']}', json['name'] as String),
    ];
  }

  Widget _friend(String id, String name) => Shelf(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(name, style: Lettering.heading.copyWith(fontSize: 18)),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            ClayButton(
              label: t('people.visit'),
              onPressed: () => widget.hands.visit(id),
            ),
            ClayButton(
              label: t('friends.sendBonus'),
              tone: ButtonTone.moss,
              onPressed: () => _copy(
                engine.bonusCodeFor(id, view.now),
                'friends.bonusCopied',
              ),
            ),
            ClayButton(
              label: t('friends.remove'),
              tone: ButtonTone.plain,
              onPressed: () => ref
                  .read(gameProvider.notifier)
                  .act((engine, now) => engine.removePostcard(id)),
            ),
          ],
        ),
      ],
    ),
  );

  Future<void> _copy(String text, String message) async {
    await Clipboard.setData(ClipboardData(text: text));
    widget.hands.say(t(message), sprite: 'ui_people');
  }

  void _useCode() {
    final text = _code.text.trim();
    final isBonus = text.contains('${BonusCode.prefix}.');
    final outcome = ref
        .read(gameProvider.notifier)
        .act(
          (engine, now) => isBonus
              ? engine.redeemBonus(text, now)
              : engine.addPostcard(text),
        );
    if (outcome.ok) {
      _code.clear();
      if (!isBonus) {
        widget.hands.say(t('friends.added'), sprite: 'ui_people');
      }
    }
  }

  // Guests.

  List<Widget> _guests() => [
    _cheer(),
    if (view.state.log.isEmpty) Text(t('guests.none'), style: Lettering.text),
    for (final bonus in view.state.log)
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          children: [
            SpriteView(
              bonus.from.startsWith('@') ? 'ui_people' : 'face_${bonus.from}',
              size: 44,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    t('news.bonus.${bonus.kind}', {
                      'name': bonus.from.startsWith('@')
                          ? bonus.from.substring(1)
                          : view.data.neighbours[bonus.from]?.name ??
                                bonus.from,
                    }),
                    style: Lettering.text,
                  ),
                  Text(
                    t('guests.ago', {'time': t.time(view.now - bonus.at)}),
                    style: Lettering.small,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
  ];
}
