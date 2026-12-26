/* Chance and calendar give the same answers everywhere. */
library;

import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  test('32-bit multiplication matches wide arithmetic', () {
    expect(multiply32(0xFFFFFFFF, 0xFFFFFFFF), 1);
    expect(
      multiply32(0x12345678, 0x01000193),
      (0x12345678 * 0x01000193) & 0xFFFFFFFF,
    );
  });

  test('the generator stays between 0 and 1 and can be resumed', () {
    final rng = Rng(42);
    for (var i = 0; i < 1000; i++) {
      expect(rng.next(), inInclusiveRange(0, 1));
    }
    final copy = Rng(rng.state);
    expect(copy.next(), rng.next());
  });

  test('a season lasts one week and starts on Monday', () {
    final calendar = FarmCalendar(loadData());
    final monday = DateTime.utc(2026, 12, 21).millisecondsSinceEpoch;
    final week = calendar.weekOf(monday);
    expect(calendar.weekStart(week), monday);
    expect(calendar.weekOf(monday - 1), week - 1);
    expect(
      calendar.seasonAt(monday).id,
      isNot(calendar.seasonAt(monday - 1).id),
    );
  });
}
