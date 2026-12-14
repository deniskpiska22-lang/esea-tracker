import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ONEWIN_PARTNER_COUNTRIES, ONEWIN_PARTNER_URL, oneWinPartnerUrl } from '../server/onewinReferral.js';
import { createOneWinAdHandler } from '../api/onewin.js';
import { createMatchOddsHandler } from '../api/match-odds.js';
import { createMarketsHandler } from '../api/onewin-markets.js';
import { getAdPolicy } from '../api/ad-policy.js';

const response = () => ({ code: 200, headers: {}, setHeader(k,v) { this.headers[k]=v; },
  status(code) { this.code=code; return this; }, end(body) { this.body=body; return this; },
  json(body) { this.body=body; return this; }, redirect(code,url) { this.code=code; this.location=url; return this; } });
const request = (country,query) => ({ method:'GET', headers:{'x-vercel-ip-country':country}, query });
const matchId = '1-01234567-89ab-cdef-0123-456789abcdef';

test('all 41 eligible supplied GEOs use the exact supplied partner-program URL', () => {
  assert.equal(ONEWIN_PARTNER_COUNTRIES.length, 41);
  assert.equal(new Set(ONEWIN_PARTNER_COUNTRIES).size, 41);
  for (const country of ONEWIN_PARTNER_COUNTRIES) {
    assert.equal(oneWinPartnerUrl(country), 'https://1win.com/?open=register&p=g39d');
    assert.equal(oneWinPartnerUrl(` ${country.toLowerCase()} `), ONEWIN_PARTNER_URL);
  }
  for (const code of ['HU','GR','IE','IT','SK','SI','PL','RO','BG','EE','FI','HR','CZ','LV','LU']) {
    assert.equal(oneWinPartnerUrl(code), null);
  }
  for (const code of ['RU','DE','ES','GB','US','UA','TR','MX','TH','KH','MY','PH','KR','JP','QA','AE','MO','ID','FR',null,undefined,'XX',['HU']]) assert.equal(oneWinPartnerUrl(code),null);
});

test('banner, CS2 fallback, matched odds and legacy Markets clicks share the official link for every supplied GEO', async () => {
  let reads=0;
  const unavailable = async () => { reads++; throw Error('source unavailable'); };
  const ad=createOneWinAdHandler();
  const odds=createMatchOddsHandler({loadMatch:unavailable});
  const markets=createMarketsHandler({loadEvents:unavailable});
  const routes = [
    [ad,{kind:'click'}], [ad,{kind:'click',destination:'cs2'}],
    [odds,{matchId,action:'visit'}], [markets,{action:'browse'}],
    [markets,{action:'visit',eventId:'123'}],
  ];
  for (const country of ONEWIN_PARTNER_COUNTRIES) {
    for (const [handle,query] of routes) {
      const res=response();
      await handle(request(country,{...query,p:'other',url:'https://evil.example',country:'RU'}),res);
      assert.equal(res.code,302);
      assert.equal(res.location,ONEWIN_PARTNER_URL);
      assert.match(res.headers['Cache-Control'],/private, no-store/);
    }
  }
  assert.equal(reads,0);
});

test('Russian and unknown GEO guards and request validation remain ahead of partner redirects', async () => {
  const ad=createOneWinAdHandler();
  const odds=createMatchOddsHandler({loadMatch:async()=>{throw Error('must not read');}});
  const markets=createMarketsHandler();
  for (const country of ['RU','ru',' RU ','','XX','DE','ES','GB','US','TR','HU','QA', ['BR'], 'BR, US']) {
    const res=response(); await ad(request(country,{kind:'click',country:'HU'}),res);
    assert.equal(res.code,403); assert.equal(res.location,undefined);
    const image=response(); await ad(request(country,{kind:'image',lang:'en',country:'BR'}),image);
    assert.equal(image.code,403);
    for (const [handle,query] of [[odds,{matchId,action:'visit'}],[markets,{action:'browse'}]]) {
      const result=response(); await handle(request(country,query),result); assert.equal(result.location,undefined);
    }
  }
  assert.deepEqual(getAdPolicy('RU'),{adsEnabled:false,pariEnabled:true,country:'RU'});
  for (const [handle,query] of [[ad,{kind:'click',destination:'https://evil.example'}],
    [odds,{matchId:'bad',action:'visit'}],[markets,{action:'visit',eventId:'bad'}]]) {
    const res=response(); await handle(request('BR',query),res); assert.equal(res.code,400);
    const post=response(); await handle({...request('BR',query),method:'POST'},post); assert.equal(post.code,405);
  }
});

test('featured odds keep source prices but use the approved partner link for listed countries', async () => {
  const { event,snapshot,capturedAt }=JSON.parse(readFileSync(new URL('./fixtures/onewin-public-market.json',import.meta.url)));
  const now=Date.parse(capturedAt);
  const future={...event,startAt:(now+60000)/1000};
  const handler=createMatchOddsHandler({now:()=>now,loadMatch:async()=>({}),loadEvents:async()=>[future],
    loadSnapshot:async()=>({data:snapshot,fetchedAt:now})});
  const res=response(); await handler(request('BR',{matchId,action:'featured'}),res);
  assert.equal(res.body.featured.length,1);
  assert.equal(res.body.featured[0].href,ONEWIN_PARTNER_URL);
  assert.ok(res.body.featured[0].team1.price>1);
});
