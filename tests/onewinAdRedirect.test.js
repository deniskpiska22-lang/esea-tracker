import test from 'node:test';
import assert from 'node:assert/strict';
import { createOneWinAdHandler } from '../api/onewin.js';
const response = () => ({ code:200,headers:{},setHeader(k,v){this.headers[k]=v;return this;},status(n){this.code=n;return this;},end(){return this;},redirect(code,url){this.code=code;this.location=url;return this;} });
const request = (query = {}, country = 'BR') => ({ method: 'GET', headers: { 'x-vercel-ip-country': country }, query: { kind: 'click', ...query } });

test('eligible CS2 and banner clicks go only to the supplied partner URL', async () => {
  const handle = createOneWinAdHandler();
  for (const country of ['BR', 'IN']) {
    for (const destination of [undefined, 'cs2']) {
      const res = await handle(request({ destination, p: 'other', url: 'https://evil.example', country: 'US' }, country), response());
      assert.equal(res.code, 302);
      assert.equal(res.location, 'https://1win.com/?open=register&p=g39d');
      assert.match(res.headers['Cache-Control'], /no-store/);
    }
  }
});

test('unknown click destinations and unsupported methods do not redirect', async () => {
  const handle = createOneWinAdHandler();
  const invalid = await handle(request({ destination: 'markets' }), response());
  assert.equal(invalid.code, 400);
  assert.equal(invalid.location, undefined);
  const post = await handle({ ...request({ destination: 'cs2' }), method: 'POST' }, response());
  assert.equal(post.code, 405);
  assert.equal(post.location, undefined);
});

test('blocked GEOs cannot redirect through banner or CS2 routes', async () => {
  const handle = createOneWinAdHandler();
  for (const country of ['US', 'DE', 'RU', 'HU', '']) {
    for (const destination of [undefined, 'cs2']) {
      const res = await handle(request({ destination, country: 'BR' }, country), response());
      assert.equal(res.code, 403);
      assert.equal(res.location, undefined);
    }
  }
});
