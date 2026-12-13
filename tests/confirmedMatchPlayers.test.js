import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmedMatchPlayers, confirmedRosterAppearances } from '../src/utils/confirmedMatchPlayers.js';
import { stableLineupPlayerIds } from '../src/utils/recentTeamLineup.js';

const players = ['a', 'b', 'c', 'd', 'sub'].map(playerId => ({ playerId, kills: 0, deaths: 10 }));
const match = () => ({ team1_id: 'our', team2_id: 'other', player_stats: { teams: [
  { teamId: 'other', players: [] }, { teamId: 'our', players },
] } });

test('actual stat players win over an absent registered starter, including zero-kill players', () => {
  const value = { ...match(), raw_data: { teams: { faction1: { roster: [{ player_id: 'absent' }] } } } };
  assert.deepEqual(confirmedMatchPlayers(value, 'our').map(player => player.playerId), ['a', 'b', 'c', 'd', 'sub']);
});

test('incomplete stats, no activity, duplicate identities and obsolete opponents do not confirm a lineup', () => {
  for (const badPlayers of [players.slice(0, 4), [...players.slice(0, 4), players[0]],
    players.map(player => ({ ...player, kills: 0, deaths: 0 })),
    players.map(player => ({ ...player, kills: null }))]) {
    const value = match();
    value.player_stats.teams[1].players = badPlayers;
    assert.equal(confirmedMatchPlayers(value, 'our'), null);
  }
  const stale = match();
  stale.player_stats.teams[0].teamId = 'previous-opponent';
  assert.equal(confirmedMatchPlayers(stale, 'our'), null);
  assert.equal(confirmedMatchPlayers({ ...match(), player_stats: null }, 'our'), null);
});

test('series substitutions can include more than five actual players', () => {
  const value = match();
  value.player_stats.teams[1].players = [...players, { playerId: 'sixth', kills: 2, deaths: 4 }];
  assert.equal(confirmedMatchPlayers(value, 'our').length, 6);
});

test('last five uses verified players only, with missing statistics leaving positions unconfirmed', () => {
  const links = [...players, { playerId: 'absent' }].map(player => ({ player_id: `db-${player.playerId}`,
    players: { faceit_id: player.playerId } }));
  links[0].players = [links[0].players];
  const matches = [1, 2, 3, 4, 5].map(id => ({ id: String(id), date: '2026-12-04',
    confirmedPlayerIds: confirmedMatchPlayers(match(), 'our').map(player => player.playerId) }));
  const rows = confirmedRosterAppearances(matches, links);
  assert.deepEqual([...stableLineupPlayerIds(matches, rows)], players.map(player => `db-${player.playerId}`));
  matches[0].confirmedPlayerIds = [];
  assert.equal(stableLineupPlayerIds(matches, confirmedRosterAppearances(matches, links)).size, 0);
});
