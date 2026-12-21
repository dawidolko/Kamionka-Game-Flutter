/// The board where villagers ask for goods.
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

class OrdersPanel extends ConsumerWidget {
  const OrdersPanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final act = ref.read(gameProvider.notifier).act;
    final state = view.state;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      children: [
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
      ],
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
