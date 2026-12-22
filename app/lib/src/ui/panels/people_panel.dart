/// The people around the farm: neighbours to visit, the league, friends with
/// their postcards, and the guest book.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../../web/browser.dart';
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

  /// The list of guilds is open although the player has one.
  bool _choosing = false;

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
          t('people.guild'),
          t('people.friends'),
          t('people.guests'),
        ],
        selected: _tab,
        onSelect: (tab) => setState(() => _tab = tab),
      ),
      ...switch (_tab) {
        0 => _neighbours(),
        1 => _league(),
        2 => _guild(),
        3 => _friends(),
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
                      ? _friendship(neighbour.id, friend.level)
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

  String _friendship(String id, int level) {
    final next = engine.nextFriendshipGift(id);
    return [
      t('people.friendship', {'n': level}),
      if (next != null) t('people.nextGift', {'n': next}),
    ].join(', ');
  }

  // Guilds.

  List<Widget> _guild() {
    final mine = engine.guild;
    if (!engine.guildsOpen) {
      return [
        Text(t('guild.text'), style: Lettering.text),
        const SizedBox(height: 8),
        Text(
          t('guild.level', {'n': view.data.guildWhole('joinLevel')}),
          style: Lettering.text,
        ),
      ];
    }
    if (mine == null || _choosing) {
      return [
        Text(t('guild.text'), style: Lettering.text),
        if (mine != null) Text(t('guild.changeText'), style: Lettering.small),
        const SizedBox(height: 10),
        for (final guild in view.data.guilds)
          if (guild != mine) _guildOffer(guild),
      ];
    }
    return _ownGuild(mine);
  }

  Widget _guildOffer(GuildDef guild) {
    final name = t('guild.${guild.id}');
    final trades = guild.traits.map((trait) => t('trait.$trait')).join(', ');
    return Shelf(
      child: Row(
        children: [
          SpriteView(guild.sprite, size: 54),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: Lettering.heading.copyWith(fontSize: 18)),
                Text(trades, style: Lettering.small),
                Text(
                  t('guild.members', {'n': engine.guildMembers(guild).length}),
                  style: Lettering.small,
                ),
              ],
            ),
          ),
          ClayButton(
            label: t('guild.join'),
            semanticLabel: '${t('guild.join')}: $name',
            onPressed: () {
              ref
                  .read(gameProvider.notifier)
                  .act((engine, now) => engine.joinGuild(guild.id, now));
              setState(() => _choosing = false);
            },
          ),
        ],
      ),
    );
  }

  List<Widget> _ownGuild(GuildDef guild) {
    final goal = engine.guildGoal(guild);
    final done = engine.guildDone(guild, view.now);
    final ready = engine.guildReady(view.now);
    final week = view.state.guildWeek;
    final left = engine.calendar.weekStart(week + 1) - view.now;
    final gifts = [
      Standing('', view.state.farmName, engine.guildOwn, view.state.level),
      for (final member in engine.guildMembers(guild))
        Standing(
          member.id,
          member.name,
          engine.guildGift(guild, member, week, view.now),
          0,
        ),
    ]..sort((a, b) => b.points.compareTo(a.points));
    return [
      Shelf(
        highlight: ready,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                SpriteView(guild.sprite, size: 54),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(t('guild.${guild.id}'), style: Lettering.heading),
                      Text(
                        t('guild.${guild.id}.goal', {'n': t.number(goal)}),
                        style: Lettering.text,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            ProgressLine(
              share: math.min(1, done / goal),
              label: t('guild.progress'),
              color: ready || view.state.guildPaid ? Tones.moss : Tones.copper,
            ),
            const SizedBox(height: 4),
            Text(
              '${t.number(done)} / ${t.number(goal)}',
              style: Lettering.figure,
            ),
            const SizedBox(height: 6),
            if (view.state.guildPaid)
              Text(t('guild.paid'), style: Lettering.text)
            else ...[
              Text(
                t('guild.left', {
                  'time': t.time(left),
                  'n': t.number(engine.guildShare(guild)),
                }),
                style: Lettering.small,
              ),
              Text(
                t('guild.reward', {'n': view.data.guildWhole('guests')}),
                style: Lettering.small,
              ),
            ],
            if (ready) ...[
              const SizedBox(height: 8),
              ClayButton(
                label: t('quests.take'),
                tone: ButtonTone.moss,
                onPressed: () => ref
                    .read(gameProvider.notifier)
                    .act((engine, now) => engine.claimGuild(now)),
              ),
            ],
          ],
        ),
      ),
      Text(t('guild.own'), style: Lettering.heading),
      const SizedBox(height: 8),
      for (final (index, row) in gifts.indexed)
        _rank(index + 1, row, sprite: guild.sprite),
      const SizedBox(height: 10),
      Align(
        alignment: Alignment.centerLeft,
        child: ClayButton(
          label: t('guild.change'),
          tone: ButtonTone.plain,
          onPressed: () => setState(() => _choosing = true),
        ),
      ),
    ];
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
      if (view.state.leagueLog.isNotEmpty) ...[
        const SizedBox(height: 14),
        Text(t('league.past'), style: Lettering.heading),
        const SizedBox(height: 6),
        for (final row in view.state.leagueLog)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    t('league.pastRow', {
                      'place': row['rank'] as int,
                      'tier': t(
                        'league.${engine.leagueTiers[row['tier'] as int]}',
                      ),
                    }),
                    style: Lettering.text,
                  ),
                ),
                Amount(
                  sprite: 'ui_renown',
                  label: t('renown'),
                  text: t.number(row['points'] as int),
                  size: 20,
                ),
              ],
            ),
          ),
      ],
    ];
  }

  Widget _rank(int place, Standing row, {String sprite = 'ui_renown'}) =>
      Container(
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
              sprite: sprite,
              label: t(sprite == 'ui_renown' ? 'renown' : 'guild.progress'),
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
        onPressed: () =>
            _copy(linkFor(engine.ownPostcard.encode()), 'friends.copied'),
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
                linkFor(engine.bonusCodeFor(id, view.now)),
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
    if (widget.hands.useCode(_code.text)) {
      _code.clear();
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
