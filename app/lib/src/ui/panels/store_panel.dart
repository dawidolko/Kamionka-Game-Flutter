/* The barn: what lies there, how full it is, and selling. */
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class StorePanel extends ConsumerStatefulWidget {
  const StorePanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  ConsumerState<StorePanel> createState() => _StorePanelState();
}

class _StorePanelState extends ConsumerState<StorePanel> {
  static const List<Set<String>> _groups = [
    {},
    {'stone', 'ore', 'gem'},
    {'crop', 'animal'},
    {'made', 'good'},
  ];

  int _tab = 0;
  String? _chosen;
  int _amount = 1;

  Strings get t => widget.t;
  GameView get view => widget.view;

  @override
  Widget build(BuildContext context) {
    final engine = view.engine;
    final group = _groups[_tab];
    final items = [
      for (final def in view.data.items.values)
        if (view.state.count(def.id) > 0 &&
            (group.isEmpty || group.contains(def.group)))
          def,
    ];
    final share = engine.storageUsed / engine.storageCap;
    final chosen = _chosen;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                t('store.room', {
                  'used': engine.storageUsed,
                  'cap': engine.storageCap,
                }),
                style: Lettering.heading.copyWith(fontSize: 18),
              ),
            ),
            ClayButton(
              label: t('store.enlarge'),
              tone: ButtonTone.plain,
              onPressed: () =>
                  widget.hands.openPlace(view.state.firstOf('barn')!.id),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ProgressLine(
          share: share,
          label: t('building.barn'),
          color: share > 0.9 ? Tones.alarm : Tones.copper,
        ),
        const SizedBox(height: 14),
        RimTabs(
          labels: [
            t('store.all'),
            t('store.rocks'),
            t('store.farm'),
            t('store.made'),
          ],
          selected: _tab,
          onSelect: (tab) => setState(() {
            _tab = tab;
            _chosen = null;
          }),
        ),
        if (chosen != null && view.state.count(chosen) > 0) _sale(chosen),
        if (items.isEmpty) Text(t('store.empty'), style: Lettering.text),
        LayoutBuilder(
          builder: (context, box) {
            final columns = math.max(2, (box.maxWidth + 10) ~/ 102);
            final width = (box.maxWidth + 10) / columns - 10;
            return Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final item in items) _cell(item, width.floorToDouble()),
              ],
            );
          },
        ),
      ],
    );
  }

  Widget _cell(ItemDef item, double width) {
    final chosen = item.id == _chosen;
    final name = t('item.${item.id}');
    final count = view.state.count(item.id);
    return Semantics(
      container: true,
      button: true,
      selected: chosen,
      child: Material(
        color: chosen ? Tones.sky : Tones.glaze,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(
            color: chosen ? Tones.cobalt : Tones.rim,
            width: chosen ? 2.5 : 1.2,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: PressInk(
          onTap: () => _choose(item.id),
          label: '$name: $count',
          child: SizedBox(
            width: width,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
              child: Column(
                children: [
                  SpriteView('item_${item.id}', size: 46),
                  Text('$count', style: Lettering.figure),
                  Text(
                    name,
                    textAlign: TextAlign.center,
                    style: Lettering.small.copyWith(height: 1.05),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _choose(String id) => setState(() {
    _chosen = id == _chosen ? null : id;
    _amount = math.max(1, view.state.count(id) ~/ 2);
  });

  Widget _sale(String id) {
    final have = view.state.count(id);
    final amount = math.min(_amount, have);
    final price = view.data.item(id).price;
    final full = view.engine.fullPriceLeft(id, view.now);
    final wanted = [
      for (final order in view.state.orders)
        if (order.wants.containsKey(id)) order.wants[id]!,
    ];
    return Shelf(
      highlight: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              SpriteView('item_$id', size: 44),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('item.$id'), style: Lettering.heading),
                    Text(
                      t('store.price', {'coins': price}),
                      style: Lettering.small,
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (amount > full)
            Text(
              t('store.tired', {
                'n': view.data.whole('market', 'fullPriceCount'),
              }),
              style: Lettering.text,
            ),
          if (wanted.isNotEmpty)
            Text(
              t('store.wanted', {'n': wanted.reduce((a, b) => a + b)}),
              style: Lettering.text.copyWith(fontWeight: FontWeight.w700),
            ),
          Row(
            children: [
              RoundButton(
                icon: Icons.remove_rounded,
                label: t('store.less'),
                onPressed: amount > 1
                    ? () => setState(() => _amount = amount - 1)
                    : null,
              ),
              Expanded(
                child: Slider(
                  value: amount.toDouble(),
                  min: math.min(1, have).toDouble(),
                  max: math.max(have, 2).toDouble(),
                  onChanged: have > 1
                      ? (value) => setState(() => _amount = value.round())
                      : null,
                  semanticFormatterCallback: (value) => '${value.round()}',
                ),
              ),
              RoundButton(
                icon: Icons.add_rounded,
                label: t('store.more'),
                onPressed: amount < have
                    ? () => setState(() => _amount = amount + 1)
                    : null,
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClayButton(
            label: t('store.sell', {
              'n': amount,
              'coins': t.number(view.engine.saleValue(id, amount, view.now)),
            }),
            sprite: 'ui_coin',
            expand: true,
            onPressed: () => ref
                .read(gameProvider.notifier)
                .act((engine, now) => engine.sell(id, amount, now)),
          ),
        ],
      ),
    );
  }
}
