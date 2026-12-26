part of '../engine.dart';

/* Guilds: neighbours of related trades and the player work for one goal a week. The members give their part
   whatever the player does; the goal is set so that it cannot be reached without the player.
   guildGift: What [member] has given to [guild] in [week] until [now].
   guildGoal: All that the members will give until Sunday, and the player's share.
   joinGuild: Joins [id]. What the player gave to another guild this week stays there.
   claimGuild: Takes the reward for the goal of this week, once a week.
   _turnGuild: Closes the week. A goal that was reached is paid even when nobody came to take the reward. */
extension GuildRules on GameEngine {
  bool get guildsOpen => state.level >= data.guildWhole('joinLevel');

  GuildDef? get guild => data.guildById(state.guild);

  List<NeighbourDef> guildMembers(GuildDef guild) => [
    for (final neighbour in data.neighbours.values)
      if (guild.traits.contains(neighbour.trait)) neighbour,
  ];

  int guildShare(GuildDef guild) =>
      guild.share + guild.sharePerLevel * state.guildLevel;

  int guildGift(GuildDef guild, NeighbourDef member, int week, int now) {
    final rng = Rng.of('guild-${member.id}-$week');
    final total = guildShare(guild) * member.pace * (0.8 + rng.next() * 0.4);
    return (total * _partOfWeek(rng, week, now)).floor();
  }

  int get guildOwn {
    final mine = guild;
    return mine == null
        ? 0
        : math.max(0, state.stat(mine.stat) - state.guildStart);
  }

  int guildGoal(GuildDef guild) {
    final week = state.guildWeek;
    final end = calendar.weekStart(week + 1);
    var goal = guildShare(guild);
    for (final member in guildMembers(guild)) {
      goal += guildGift(guild, member, week, end);
    }
    return goal;
  }

  int guildDone(GuildDef guild, int now) {
    var sum = guildOwn;
    for (final member in guildMembers(guild)) {
      sum += guildGift(guild, member, state.guildWeek, now);
    }
    return sum;
  }

  bool guildReady(int now) {
    final mine = guild;
    return mine != null &&
        !state.guildPaid &&
        guildDone(mine, now) >= guildGoal(mine);
  }

  Outcome joinGuild(String id, int now) {
    final next = data.guildById(id);
    if (next == null) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!guildsOpen) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    if (state.guild == id) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    final week = calendar.weekOf(now);
    if (state.guildWeek != week) {
      state.guildPaid = false;
    }
    state
      ..guild = id
      ..guildWeek = week
      ..guildLevel = state.level
      ..guildStart = state.stat(next.stat);
    return _done();
  }

  Outcome claimGuild(int now) {
    if (state.guildPaid) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    if (!guildReady(now)) {
      return const Outcome.refused(Problem.notReady);
    }
    _payGuild(now);
    return _done();
  }

  void _payGuild(int now) {
    final mine = guild!;
    state.guildPaid = true;
    _count('guild');
    _emit(GameEvent(GameEventType.guildDone, id: mine.id));
    _earn(data.guildWhole('coinsPerLevel') * state.guildLevel);
    _store({'agate': data.guildWhole('agate')});
    final members = guildMembers(mine);
    for (var i = 0; i < data.guildWhole('guests'); i++) {
      final guest = members.removeAt(
        _withRng((rng) => rng.below(members.length)),
      );
      _receiveBonus(guest.id, now);
    }
  }

  void _turnGuild(int now) {
    final mine = guild;
    final week = calendar.weekOf(now);
    if (mine == null || state.guildWeek == week) {
      return;
    }
    if (state.guildWeek < week &&
        guildReady(calendar.weekStart(state.guildWeek + 1))) {
      _payGuild(now);
    }
    state
      ..guildWeek = week
      ..guildLevel = state.level
      ..guildStart = state.stat(mine.stat)
      ..guildPaid = false;
  }
}
