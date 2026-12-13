// A FACEIT room roster is a registration list: a playing substitute may be
// stored separately while the absent starter remains in roster. Only actual
// whole-series statistics establish participation here.
export function confirmedMatchPlayers(match, teamId) {
  const teams = match?.player_stats?.teams;
  if (!teamId || !Array.isArray(teams) || teams.length !== 2) return null;
  const expected = new Set([match.team1_id, match.team2_id]);
  if (expected.size !== 2 || !expected.has(teamId) ||
      teams.some(team => !expected.has(team.teamId)) ||
      new Set(teams.map(team => team.teamId)).size !== 2) return null;
  const players = teams.find(team => team.teamId === teamId)?.players;
  if (!Array.isArray(players)) return null;
  const confirmed = new Map();
  for (const player of players) {
    // Zero kills is valid; no recorded activity is not proof of playing.
    if (!player?.playerId || !Number.isFinite(player.kills) ||
        !Number.isFinite(player.deaths) || player.kills < 0 || player.deaths < 0 ||
        player.kills + player.deaths <= 0) continue;
    confirmed.set(player.playerId, player);
  }
  // Incomplete statistics cannot safely identify which room members sat out.
  return confirmed.size >= 5 ? [...confirmed.values()] : null;
}

export function confirmedRosterAppearances(matches, links) {
  const byFaceitId = new Map(links.map(link => {
    const player = Array.isArray(link.players) ? link.players[0] : link.players;
    return [player?.faceit_id, link.player_id];
  }));
  return matches.flatMap(match => (match.confirmedPlayerIds || []).flatMap(faceitId => {
    const player_id = byFaceitId.get(faceitId);
    return player_id ? [{ player_id, match_id: match.id, played_at: match.date }] : [];
  }));
}
