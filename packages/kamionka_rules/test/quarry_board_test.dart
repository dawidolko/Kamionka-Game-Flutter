/* Breaking, falling and slides on the rock face. */
library;

import 'package:kamionka_rules/kamionka_rules.dart';
import 'package:test/test.dart';

import 'helpers.dart';

void main() {
  final data = loadData();

  QuarryBoard board(int seed) =>
      QuarryBoard(data, QuarryFace(), Rng(seed))..fill(0);

  test('the same seed gives the same face and the same strike', () {
    final a = board(7);
    final b = board(7);
    expect(a.face.cells, b.face.cells);
    expect(a.strike(30).rocks, b.strike(30).rocks);
    expect(a.face.cells, b.face.cells);
  });

  test('the face is always full and slides stay within the limit', () {
    final subject = board(11);
    for (var i = 0; i < 500; i++) {
      final cell = (i * 13) % subject.face.cells.length;
      final result = subject.strike(cell);
      expect(subject.face.cells.length, 56);
      expect(result.slides, lessThanOrEqualTo(8));
      expect(result.steps.length, result.slides + 1);
    }
  });

  test('a keg breaks the rocks around it', () {
    final subject = board(3);
    subject.face.cells[24] = kegCell;
    final result = subject.strike(24);
    expect(result.steps.first.broken.length, 9);
    expect(result.kegsUsed, 1);
  });
}
