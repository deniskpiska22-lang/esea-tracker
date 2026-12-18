import test from 'node:test';
import assert from 'node:assert/strict';
import { createFaceitAuthHandler, authConfig, cookieValue, faceitIdentity } from '../server/faceitAuth.js';
const player='11111111-2222-4333-8444-555555555555';
const owner='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const cfg={origin:'https://eseatracker.ru',clientId:'client',clientSecret:'secret',callback:'https://eseatracker.ru/api/faceit-auth?action=callback'};
function fixture(){
 const flows=[],accounts=[],users=new Map([[owner,{id:owner,email:'existing@example.com'}]]),calls=[];
 const db={
  from(table){
   const filters=[];let op,body;
   const chain={delete(){op='delete';return chain;},insert(value){op='insert';body=value;return chain;},upsert(value){op='upsert';body=value;return chain;},select(){return chain;},eq(key,value){filters.push(row=>row[key]===value);return chain;},gt(key,value){filters.push(row=>row[key]>value);return chain;},lt(key,value){filters.push(row=>row[key]<value);return chain;},maybeSingle(){return chain.then(r=>({...r,data:r.data[0]||null}));},then(resolve,reject){try{let data=[];const rows=table==='faceit_auth_flows'?flows:accounts;if(op==='insert')rows.push(body);else if(op==='delete'){data=rows.filter(row=>filters.every(filter=>filter(row)));for(const row of data)rows.splice(rows.indexOf(row),1);}else if(op!=='upsert')data=rows.filter(row=>filters.every(filter=>filter(row)));return Promise.resolve({data,error:null}).then(resolve,reject);}catch(error){return Promise.reject(error).then(resolve,reject);}}};return chain;
  },
  async rpc(name,value){calls.push([name,value]);const found=accounts.find(a=>a.faceit_id===value.p_faceit_id||a.user_id===value.p_user_id);if(found&&(found.user_id!==value.p_user_id||found.faceit_id!==value.p_faceit_id))return {error:new Error('FACEIT_ALREADY_LINKED')};if(!found)accounts.push({faceit_id:value.p_faceit_id,user_id:value.p_user_id});return {data:null};},
  auth:{async getUser(token){return token==='valid'?{data:{user:{id:owner}}}:{error:true};},admin:{async createUser(user){if(users.has(user.id))return {error:true};users.set(user.id,user);return {data:{user}};},async getUserById(id){return {data:{user:users.get(id)}};},async generateLink({email}){calls.push(['session',email]);return {data:{properties:{hashed_token:'one-time-session-token'}}};}}}
 };
 const requests=[];
 const handler=createFaceitAuthHandler({getDb:()=>db,config:()=>cfg,fetcher:async(url,init)=>{requests.push([url,init]);return {ok:true,json:async()=>url.endsWith('token')?{access_token:'provider-token'}:{sub:player,nickname:'Renamed-player'}};}});
 function response(){return {headers:{},code:200,setHeader(key,value){this.headers[key]=value;},status(code){this.code=code;return this;},json(body){this.body=body;return this;},redirect(code,url){this.code=code;this.location=url;return this;}};}
 async function run(req){const res=response();await handler({headers:{},query:{},...req},res);return res;}
 async function start(mode='login',extra={}){return run({method:'POST',query:{action:'start'},headers:{origin:cfg.origin,authorization:'Bearer valid'},body:{mode,language:'de'},...extra});}
 async function callback(start,extra={}){const url=new URL(start.body.url);return run({method:'GET',headers:{cookie:start.headers['Set-Cookie'].split(';')[0]},query:{action:'callback',state:url.searchParams.get('state'),code:'provider-code'},...extra});}
 return {start,callback,run,flows,accounts,requests,calls,users};
}
test('requires OAuth credentials and HTTPS; extracts the complete browser nonce',()=>{
 assert.throws(()=>authConfig({}),/NOT_CONFIGURED/);
 assert.throws(()=>authConfig({FACEIT_CLIENT_ID:'id',FACEIT_CLIENT_SECRET:'secret',FACEIT_SITE_ORIGIN:'http://example.com'}));
 assert.equal(cookieValue('a=1; __Host-et-faceit=nonce; x=2'),'nonce');
 assert.throws(()=>faceitIdentity({sub:player,guid:owner}),/IDENTITY_INVALID/);
});
test('start rejects foreign origins and unauthenticated linking',async()=>{
 const f=fixture();assert.equal((await f.start('login',{headers:{origin:'https://evil.example'}})).code,403);
 assert.equal((await f.start('link',{headers:{origin:cfg.origin}})).code,401);assert.equal(f.flows.length,0);
});
test('uses PKCE, opaque stored state and server-only secret',async()=>{
 const f=fixture(),start=await f.start(),url=new URL(start.body.url);
 assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('scope'),'openid profile');
 assert.equal(url.searchParams.has('client_secret'),false);assert.equal(f.flows[0].state_hash===url.searchParams.get('state'),false);
 assert.match(start.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Lax/);
});
test('a callback from another browser cannot consume the valid flow',async()=>{
 const f=fixture(),start=await f.start();const bad=await f.callback(start,{headers:{cookie:'__Host-et-faceit=wrong'}});
 assert.match(bad.location,/FLOW_EXPIRED/);assert.equal(f.flows.length,1);assert.equal(f.requests.length,0);
});
test('first sign-in creates an isolated identity, exchanges once, and never puts tokens in a query',async()=>{
 const f=fixture(),start=await f.start(),result=await f.callback(start);
 assert.match(result.location,/^\/de\/auth\/faceit#token_hash=/);assert.equal(result.location.includes('?token'),false);
 assert.equal(f.users.get(player).email,`${player}@faceit.accounts.eseatracker.invalid`);
 assert.equal(f.accounts[0].faceit_id,player);assert.equal(f.requests[0][1].body.get('code_verifier').length,43);
 assert.match((await f.callback(start)).location,/FLOW_EXPIRED/);assert.equal(f.requests.length,2);
});
test('existing site users link without creating a second site account or issuing a session',async()=>{
 const f=fixture(),start=await f.start('link'),result=await f.callback(start);
 assert.equal(result.location,'/de/auth/faceit?linked=1');assert.equal(f.accounts[0].user_id,owner);assert.equal(f.users.size,1);assert.equal(f.calls.some(([kind])=>kind==='session'),false);
 const login=await f.start(),returning=await f.callback(login);assert.match(returning.location,/#token_hash=/);assert.deepEqual(f.calls.at(-1),['session','existing@example.com']);
});
test('cannot take over an already linked FACEIT identity',async()=>{
 const f=fixture();f.accounts.push({faceit_id:player,user_id:player});const start=await f.start('link');assert.match((await f.callback(start)).location,/ALREADY_LINKED/);assert.equal(f.accounts[0].user_id,player);
});
test('provider cancellation consumes the flow without querying userinfo',async()=>{
 const f=fixture(),start=await f.start(),url=new URL(start.body.url);const result=await f.callback(start,{query:{action:'callback',state:url.searchParams.get('state'),error:'access_denied'}});assert.match(result.location,/CANCELLED/);assert.equal(f.requests.length,0);assert.equal(f.flows.length,0);
});
