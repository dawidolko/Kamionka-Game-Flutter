/* Small deterministic random generator that gives the same numbers on the Dart VM and in JavaScript, where
   integers are doubles.
   multiply32: 32-bit multiplication that stays exact in JavaScript.
   A generator that depends only on [key]. */
library;

const int _mask = 0xFFFFFFFF;

int multiply32(int a, int b) {
  final high = (a >> 16) & 0xFFFF;
  final low = a & 0xFFFF;
  return ((low * b) + (((high * b) & 0xFFFF) * 0x10000)) & _mask;
}

int hash32(String text) {
  var hash = 0x811C9DC5;
  for (final unit in text.codeUnits) {
    hash = multiply32((hash ^ unit) & _mask, 0x01000193);
  }
  return hash;
}

class Rng {
  Rng(int seed) : state = seed & _mask;

  Rng.of(String key) : state = hash32(key);

  int state;

  double next() {
    state = (state + 0x6D2B79F5) & _mask;
    var t = state;
    t = multiply32((t ^ (t >> 15)) & _mask, (t | 1) & _mask);
    final mixed = multiply32((t ^ (t >> 7)) & _mask, (t | 61) & _mask);
    t = (t ^ ((t + mixed) & _mask)) & _mask;
    return ((t ^ (t >> 14)) & _mask) / 4294967296;
  }

  int below(int bound) => bound <= 0 ? 0 : (next() * bound).floor();

  bool chance(double chance) => next() < chance;

  T pick<T>(List<T> list) => list[below(list.length)];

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
