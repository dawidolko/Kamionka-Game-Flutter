/// Small deterministic random generator that gives the same numbers on the
/// Dart VM and in JavaScript, where integers are doubles.
library;

const int _mask = 0xFFFFFFFF;

/// 32-bit multiplication that stays exact in JavaScript.
int multiply32(int a, int b) {
  final high = (a >> 16) & 0xFFFF;
  final low = a & 0xFFFF;
  return ((low * b) + (((high * b) & 0xFFFF) * 0x10000)) & _mask;
}

/// Hashes [text] to 32 bits (FNV-1a).
int hash32(String text) {
  var hash = 0x811C9DC5;
  for (final unit in text.codeUnits) {
    hash = multiply32((hash ^ unit) & _mask, 0x01000193);
  }
  return hash;
}

/// A mulberry32 generator. [state] can be saved and restored.
class Rng {
  Rng(int seed) : state = seed & _mask;

  /// A generator that depends only on [key].
  Rng.of(String key) : state = hash32(key);

  int state;

  /// The next number from 0 (included) to 1 (excluded).
  double next() {
    state = (state + 0x6D2B79F5) & _mask;
    var t = state;
    t = multiply32((t ^ (t >> 15)) & _mask, (t | 1) & _mask);
    final mixed = multiply32((t ^ (t >> 7)) & _mask, (t | 61) & _mask);
    t = (t ^ ((t + mixed) & _mask)) & _mask;
    return ((t ^ (t >> 14)) & _mask) / 4294967296;
  }

  /// A whole number from 0 to [bound] - 1.
  int below(int bound) => bound <= 0 ? 0 : (next() * bound).floor();

  /// True with probability [chance].
  bool chance(double chance) => next() < chance;

  /// One element of [list].
  T pick<T>(List<T> list) => list[below(list.length)];

  /// A key of [weights], drawn in proportion to its value.
  String weighted(Map<String, int> weights) {
    var total = 0;
    for (final weight in weights.values) {
      total += weight;
    }
    var roll = below(total);
    for (final entry in weights.entries) {
      roll -= entry.value;
      if (roll < 0) {
        return entry.key;
      }
    }
    return weights.keys.last;
  }
}
