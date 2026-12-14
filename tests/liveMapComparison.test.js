import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveMapComparison, normalizeLiveVeto, orderLiveMapComparison } from '../src/utils/liveMapComparison.js';
const now = Date.parse('2026-10-09T12:00:00Z');
const game = (id, map = 'de_nuke', left = 13, right = 8, date = '2026-10-08') => ({ id, date, mapScores: [{ map, teamScore: left, opponentScore: right }] });
const nuke = matches => buildLiveMapComparison(matches, { now, excludeMatchId: 'live' }).find(row => row.name === 'Nuke');
test('90-day window, duplicate/current games and all maps in BO3', () => {
  const series = game('series');
  series.mapScores.push({ map: 'de_mirage', teamScore: 10, opponentScore: 13 });
  const matches = [series, game('b'), game('c', 'Nuke', 9, 13), game('b'), game('live'), game('old', 'Nuke', 13, 8, '2026-06-01'), game('future', 'Nuke', 13, 8, '2026-10-10')];
  assert.equal(nuke(matches).played, 3);
  assert.equal(nuke(matches).win, 67);
  assert.equal(buildLiveMapComparison(matches, { now }).find(row => row.name === 'Mirage').played, 1);
});
test('missing/insufficient results never masquerade as zero win rate', () => {
  assert.equal(nuke([]).win, null);
  assert.equal(nuke([game('a'),game('b')]).win, null);
  assert.equal(nuke([game('tied','Nuke',0,0)]).played, 0);
  assert.equal(nuke([game('a','Nuke',2,13),game('b','Nuke',2,13),game('c','Nuke',2,13)]).win, 0);
});
test('technical awards and missing map scores cannot inflate the clickable map sample', () => {
  assert.equal(nuke([game('technical', 'Nuke', 1, 0), game('missing', 'Nuke', null, 13)]).played, 0);
  assert.equal(nuke([game('real-shutout', 'Nuke', 13, 0)]).played, 1);
});
test('pick/ban use known own veto history, excluding opponents and deciders', () => {
  const a = game('a'), b = game('b'), c = game('c');
  a.vetoSteps = [{ map: 'Nuke', action: 'Picked', side: 'team' }, { map: 'Mirage', action: 'Banned', side: 'team' }];
  b.vetoSteps = [{ map: 'Nuke', action: 'Banned', side: 'team' }, { map: 'Mirage', action: 'Picked', side: 'opponent' }];
  c.vetoSteps = [{ map: 'Nuke', action: 'Decider', side: null }];
  const record = nuke([a,b,c,game('no-veto')]);
  assert.equal(record.vetoMatches, 2);
  assert.equal(record.pick, 50);
  assert.equal(record.ban, 50);
  assert.equal(nuke([game('no-veto')]).pick, null);
});

test('live veto preserves faction ownership and never attributes the decider', () => {
  const steps = normalizeLiveVeto({payload:{tickets:[{entity_type:'map',entities:[
    {guid:'de_nuke',round:2,status:'pick',selected_by:'faction2'},
    {guid:'de_mirage',round:1,status:'drop',selected_by:'faction1'},
    {guid:'de_ancient',round:3,status:'pick',selected_by:'faction1'},
  ]}]}});
  assert.equal(steps[0].action,'Banned');
  assert.equal(steps[1].selectedBy,'faction2');
  assert.equal(steps[2].action,'Decider');
  assert.equal(steps[2].selectedBy,null);
});


const poolRows = ['Mirage', 'Inferno', 'Nuke', 'Ancient', 'Anubis', 'Dust2', 'Cache']
  .map(name => ({ name, records: [{ win: 78 }, { win: 33 }] }));
const orderedNames = steps => orderLiveMapComparison(poolRows, steps).map(row => row.name);

test('HLTV example: picks in series order, decider, bans in reverse veto order', () => {
  const steps = [
    { map: 'de_anubis', action: 'Banned', selectedBy: 'faction1' },
    { map: 'Nuke', action: 'Banned', selectedBy: 'faction2' },
    { map: 'de_mirage', action: 'Picked', selectedBy: 'faction1' },
    { map: 'Cache', action: 'Picked', selectedBy: 'faction2' },
    { map: 'Inferno', action: 'Banned', selectedBy: 'faction1' },
    { map: 'Dust2', action: 'Banned', selectedBy: 'faction2' },
    { map: 'Ancient', action: 'Decider', selectedBy: null },
  ];
  const result = orderLiveMapComparison(poolRows, steps);
  assert.deepEqual(result.map(row => row.name), ['Mirage', 'Cache', 'Ancient', 'Dust2', 'Inferno', 'Nuke', 'Anubis']);
  assert.deepEqual(result.map(row => row.records), poolRows.map(row => row.records));
  assert.equal(result[1], poolRows[6]);
  assert.deepEqual(poolRows.map(row => row.name), ['Mirage', 'Inferno', 'Nuke', 'Ancient', 'Anubis', 'Dust2', 'Cache']);
  assert.equal(steps[0].map, 'de_anubis');
});

test('BO1 puts the remaining map first and BO5 retains every pick in play order', () => {
  const bans = ['Cache', 'Nuke', 'Ancient', 'Inferno', 'Anubis', 'Dust2']
    .map(map => ({ map, action: 'Banned' }));
  assert.deepEqual(orderedNames([...bans, { map: 'Mirage', action: 'Decider' }]),
    ['Mirage', 'Dust2', 'Anubis', 'Inferno', 'Ancient', 'Nuke', 'Cache']);
  const picks = ['Dust2', 'Mirage', 'Inferno', 'Ancient'].map(map => ({ map, action: 'Picked' }));
  assert.deepEqual(orderedNames([{ map: 'Cache', action: 'Banned' }, { map: 'Nuke', action: 'Banned' },
    ...picks, { map: 'Anubis', action: 'Decider' }]),
    ['Dust2', 'Mirage', 'Inferno', 'Ancient', 'Anubis', 'Nuke', 'Cache']);
});

test('no veto keeps pool order; a partial veto never invents picks or a decider', () => {
  assert.deepEqual(orderedNames([]), poolRows.map(row => row.name));
  assert.deepEqual(orderedNames(null), poolRows.map(row => row.name));
  assert.deepEqual(orderedNames([{ map: 'Nuke', action: 'Banned' }, { map: 'Cache', action: 'Picked' }]),
    ['Cache', 'Mirage', 'Inferno', 'Ancient', 'Anubis', 'Dust2', 'Nuke']);
});

test('duplicate and unknown entries never duplicate, drop or fabricate table rows', () => {
  const result = orderLiveMapComparison(poolRows, [null, {map: 'unknown', action: 'Picked'},
    {map: 'Mirage', action: 'unconfirmed'}, {map: 'de_cache', action: 'Picked'},
    {map: 'Cache', action: 'Picked'}, {map: 'Nuke', action: 'Banned'}]);
  assert.equal(result.length, 7);
  assert.equal(new Set(result.map(row => row.name)).size, 7);
  assert.equal(result[0].name, 'Cache');
  assert.equal(result[6].name, 'Nuke');
});
