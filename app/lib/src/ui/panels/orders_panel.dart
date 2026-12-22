/// The board where villagers ask for goods, and the caravan with materials.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class OrdersPanel extends ConsumerStatefulWidget {
  const OrdersPanel({
    required this.view,
    required this.t,
    required this.hands,
    this.atCaravan = false,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  /// Opens on the page of the caravan.
  final bool atCaravan;

  @override
  ConsumerState<OrdersPanel> createState() => _OrdersPanelState();
}

class _OrdersPanelState extends ConsumerState<OrdersPanel> {
  late int _tab = widget.atCaravan ? 1 : 0;

  GameView get view => widget.view;
  Strings get t => widget.t;

  @override
  Widget build(BuildContext context) {
    final act = ref.read(gameProvider.notifier).act;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      children: [
        RimTabs(
          labels: [t('orders.board'), t('caravan.title')],
          selected: _tab,
          onSelect: (tab) => setState(() => _tab = tab),
        ),
        if (_tab == 0) ..._board(act) else ..._caravan(act),
      ],
    );
  }

  List<Widget> _board(Act act) {
    final state = view.state;
    return [
      Text(t('orders.text'), style: Lettering.text),
      if (view.engine.charmPercent >= 1)
        Text(
          t('orders.charm', {'n': view.engine.charmPercent.round()}),
          style: Lettering.small,
        ),
      const SizedBox(height: 12),
      for (final order in state.orders) _order(order, act),
      if (state.nextOrderAt > view.now)
        Text(
          t('orders.next', {'time': t.time(state.nextOrderAt - view.now)}),
          style: Lettering.text,
          textAlign: TextAlign.center,
        ),
    ];
  }

  List<Widget> _caravan(Act act) {
    final engine = view.engine;
    if (!engine.caravanComes) {
      return [
        Text(
          t('caravan.level', {'n': engine.caravanLevel}),
          style: Lettering.text,
        ),
      ];
    }
    return [
      Text(
        t('caravan.text', {'n': view.data.whole('caravan', 'hours')}),
        style: Lettering.text,
      ),
      Text(
        t('caravan.leaves', {'time': t.time(engine.caravanLeavesIn(view.now))}),
        style: Lettering.small,
      ),
      const SizedBox(height: 12),
      for (final offer in engine.caravanOffers) _bundle(offer, act),
      ClayButton(
        label: t('caravan.show'),
        tone: ButtonTone.plain,
        onPressed: widget.hands.showCaravan,
      ),
    ];
  }

  Widget _bundle(CaravanOffer offer, Act act) {
    final name = t('item.${offer.item}');
    return Shelf(
      child: Row(
        children: [
          SpriteView('item_${offer.item}', size: 50, dimmed: offer.bought),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$name × ${offer.count}',
                  style: Lettering.heading.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 4),
                Amount(
                  sprite: 'ui_coin',
                  label: t('hud.coins'),
                  text: t.number(offer.coins),
                  missing: !offer.bought && view.state.coins < offer.coins,
                ),
              ],
            ),
          ),
          const SizedBox(width: 6),
          ClayButton(
            label: t(offer.bought ? 'caravan.bought' : 'caravan.buy'),
            semanticLabel:
                '${t(offer.bought ? 'caravan.bought' : 'caravan.buy')}: $name',
            onPressed: offer.bought
                ? null
                : () =>
                      act((engine, now) => engine.buyBundle(offer.index, now)),
          ),
        ],
      ),
    );
  }

  Widget _order(Order order, Act act) {
    final can = view.engine.canDeliver(order);
    final name = view.data.neighbours[order.from]!.name;
    return Shelf(
      highlight: can,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              SpriteView('face_${order.from}', size: 54),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: Lettering.heading.copyWith(fontSize: 18)),
                    const SizedBox(height: 4),
                    Wrap(
                      spacing: 14,
                      runSpacing: 4,
                      children: [
                        for (final want in order.wants.entries)
                          Amount(
                            sprite: 'item_${want.key}',
                            label: t('item.${want.key}'),
                            text: '${view.state.count(want.key)}/${want.value}',
                            missing: view.state.count(want.key) < want.value,
                            size: 30,
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Wrap(
                  spacing: 12,
                  runSpacing: 4,
                  children: [
                    Amount(
                      sprite: 'ui_coin',
                      label: t('hud.coins'),
                      text: '+${view.engine.orderPay(order)}',
                    ),
                    Amount(
                      sprite: 'ui_xp',
                      label: t('hud.xp'),
                      text: '+${order.xp}',
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: t('orders.dismiss', {'name': name}),
                constraints: const BoxConstraints(minWidth: 46, minHeight: 46),
                onPressed: () =>
                    act((engine, now) => engine.dismiss(order.id, now)),
                icon: const Icon(
                  Icons.delete_outline_rounded,
                  color: Tones.quiet,
                ),
              ),
              const SizedBox(width: 6),
              ClayButton(
                label: t('orders.give'),
                semanticLabel: '${t('orders.give')}: $name',
                tone: ButtonTone.moss,
                onPressed: can
                    ? () => act((engine, now) => engine.deliver(order.id, now))
                    : null,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
