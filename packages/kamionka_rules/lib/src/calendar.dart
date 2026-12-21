/// Weeks, seasons and weather. All of it follows from the time alone, so every
/// farm in the world has the same season and the same rain.
library;

import 'definitions.dart';
import 'rng.dart';

const int msPerSecond = 1000;
const int msPerHour = 3600 * msPerSecond;
const int msPerDay = 24 * msPerHour;
const int msPerWeek = 7 * msPerDay;

/// Monday 5 January 1970, so weeks start on Monday (UTC).
const int _firstMonday = 4 * msPerDay;

/// Reads the calendar table.
class FarmCalendar {
  const FarmCalendar(this.data);

  final GameData data;

  int weekOf(int now) => (now - _firstMonday) ~/ msPerWeek;

  int weekStart(int week) => _firstMonday + week * msPerWeek;

  int dayOf(int now) => now ~/ msPerDay;

  SeasonDef seasonAt(int now) =>
      data.seasons[weekOf(now) % data.seasons.length];

  /// `sun`, `cloud`, `rain`, `storm`, `fog` or `snow`.
  String weatherAt(int now) {
    final hours = data.calendar['weatherHours'] as int;
    final block = now ~/ (hours * msPerHour);
    return Rng.of('weather-$block').pick(seasonAt(now).weather);
  }

  /// Speed of growth in percent, from the season and the weather.
  int growthPercentAt(int now) {
    final weather =
        (data.calendar['weatherGrowthPercent'] as Json)[weatherAt(now)] as int;
    return seasonAt(now).growthPercent * weather ~/ 100;
  }
}
