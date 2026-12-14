import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

// This worker executes main() when imported. Load only the real functions
// under test; the surrounding adapters are stubbed to prevent live writes.
const source = readFileSync(new URL('../scripts/autoSyncMatches.js', import.meta.url), 'utf8');
function section(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first);
  return source.slice(first, last);
}
const count = section('function expectedSeriesMapCount', 'async function fetchFinishedMatchStats');
const importer = section('async function syncFinishedMapStats()', 'async function runNodePipelineScript');
const fetcher = section('async function fetchFinishedMatchStats', 'async function syncFinishedMapStats()');
const sandbox = { assert, console: { log() {}, warn() {}, error() {} } };

test('finished match importer preserves incomplete, stale, or foreign rows', async () => {
  await runInNewContext([count, importer, "const postMatchOnly = true, targetedPostMatchIds = ['demo'], MAP_STATS_BATCH_SIZE = 1, RUN_PLAYER_SYNC = false;\nconst sleep = async () => {}, runPool = async (rows, cb) => { for(const row of rows) await cb(row); };\nconst mapsForMatch = rounds => rounds;\nconst normalizeName = value => value, localTeam = () => null;\nlet match, incoming, writes, filters, concurrent, foreign;\nconst fetchFinishedMatchStats = async () => ({ rounds: incoming, playerStats: { teams:[{teamId:'one',players:[{}]},{teamId:'two',players:[{}]}] }});\nconst assertStatsBelongToMatch = () => { if(foreign) throw Error('foreign'); };\nconst supabase = { from() {\n  const q = { select() { return q; }, in() {return q;}, eq(...parts) { filters.push(parts); return q; }, order(){return q;}, limit(){return {data:[match]};}, update(patch){writes.push(patch);q.then=resolve=>resolve({data:concurrent ? [] : [{id: 'demo'}]});return q;} };\n  return q;\n} };\nconst a={map:'A', team1_score:13,team2_score:5}, b={map:'B',team1_score:13,team2_score:3}, c={map:'C',team1_score:5,team2_score:13};\nasync function run(scores, maps, stored=[], options={}) {\n  match={id:'demo',best_of:options.bo||3,team1_score:scores[0],team2_score:scores[1],map_scores:stored,team1_id:'one',team2_id:'two'};\n  incoming=maps; writes=[]; filters=[]; concurrent=options.concurrent; foreign=options.foreign;\n  return syncFinishedMapStats();\n}\n", `
(async()=>{

  assert.equal((await run([2,1],[a,b])).empty,1);assert.equal(writes.length,0);
  assert.equal((await run([2,1],[a,b,c])).synced,1);assert.equal(writes[0].stats_synced,true);
  assert.equal((await run([2,0],[a,b])).synced,1);assert.equal(JSON.stringify(filters.slice(-2)), JSON.stringify([['stats_synced',false],['stats_unavailable',false]]));
  assert.equal((await run([13,7],[a],[],{bo:1})).synced,1);
  assert.equal((await run([2,0],[])).empty,1);assert.equal(writes.length,0);
  assert.equal((await run([2,0],[a,b],[a,b,c])).empty,1);assert.equal(writes.length,0);
  assert.equal((await run([2,0],[a,b],[],{foreign:true})).failed,1);assert.equal(writes.length,0);
  assert.equal((await run([2,0],[a,b],[],{concurrent:true})).synced,0);
})()
`].join('\n'), { ...sandbox });
});

test('partial official data falls back to a complete paired source', async () => {
  await runInNewContext([count, fetcher, `

const faceitApiKey = 'fake';
let official, internal, internalCalls = 0;
const fetchJson = async () => official;
const normalizeOfficialMatchStats = data => data;
const fetchInternalStatsV3 = async () => { internalCalls += 1; return internal; };
const normalizeInternalMatchStats = data => data.rounds;
const normalizeInternalPlayerStats = data => data.playerStats;
(async () => {
  const match = { id: 'test', team1_score: 2, team2_score: 1, best_of: 3 };
  internal = { rounds: [1, 2, 3], playerStats: { source: 'internal' } };
  official = { rounds: [1, 2], playerStats: { source: 'official' } };
  const recovered = await fetchFinishedMatchStats(match);
  assert.equal(recovered.rounds.length, 3);
  assert.equal(recovered.playerStats.source, 'internal');
  assert.equal(recovered.source, 'stats-v3');
  official = { rounds: [1, 2, 3], playerStats: { source: 'official' } };
  const complete = await fetchFinishedMatchStats(match);
  assert.equal(complete.source, 'data-v4');
  assert.equal(internalCalls, 1);
})()
`].join('\n'), { ...sandbox });
});
