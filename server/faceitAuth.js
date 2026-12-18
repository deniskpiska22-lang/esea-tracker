import { createHash, randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { coachClient } from './coachData.js';

export const digest = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const uuid = value => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value || '');
export const languages = new Set(['ru','en','de','pt','es','fr','it']);
const prefix = language => language === 'ru' ? '' : `/${language}`;
export function authConfig(env = process.env) {
  const origin = new URL(env.FACEIT_SITE_ORIGIN || 'https://eseatracker.ru').origin;
  if (!env.FACEIT_CLIENT_ID || !env.FACEIT_CLIENT_SECRET || !origin.startsWith('https://')) throw new Error('FACEIT_NOT_CONFIGURED');
  return { origin, clientId:env.FACEIT_CLIENT_ID, clientSecret:env.FACEIT_CLIENT_SECRET, callback:`${origin}/api/faceit-auth?action=callback` };
}
export function faceitIdentity(info) {
  // Userinfo is obtained server-to-server with the token issued for this flow.
  const id = info.sub || info.guid;
  if (!uuid(id) || (info.sub && info.guid && info.sub !== info.guid)) throw new Error('FACEIT_IDENTITY_INVALID');
  return { id:id.toLowerCase(), nickname:String(info.nickname || info.preferred_username || info.name || '').slice(0,100) || id };
}
const checked = async query => { const {data,error} = await query; if(error) throw error; return data; };
const json = async (fetcher,url,init) => {
  const response = await fetcher(url,{...init,signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok) throw new Error('FACEIT_PROVIDER_ERROR');
  return response.json();
};
const cookie = (value,age=600) => `__Host-et-faceit=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
export function cookieValue(header = '') {
  return header.split(';').map(part=>part.trim()).find(part=>part.startsWith('__Host-et-faceit='))?.slice(17) || '';
}
export function createFaceitAuthHandler({getDb=coachClient,config=authConfig,fetcher=fetch,now=()=>Date.now()}={}) {
  return async (req,res) => {
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    let language='en';
    try {
      const cfg=config();
      const action=req.query?.action;
      if(req.method==='GET' && action==='status') return res.status(200).json({enabled:true});
      const db=getDb();
      if(req.method==='POST' && action==='start') {
        if(req.headers.origin!==cfg.origin) return res.status(403).json({error:'FACEIT_ORIGIN_INVALID'});
        const body=req.body || {};
        if(!['login','link'].includes(body.mode)) return res.status(400).json({error:'FACEIT_MODE_INVALID'});
        language=languages.has(body.language)?body.language:'en';
        let userId=null;
        if(body.mode==='link') {
          const token=req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
          const {data,error}=token ? await db.auth.getUser(token) : {error:true};
          if(error || !data?.user) return res.status(401).json({error:'FACEIT_LOGIN_REQUIRED'});
          userId=data.user.id;
        }
        // Reuse a browser nonce, so a second tab cannot invalidate the first flow.
        const existing=cookieValue(req.headers.cookie);
        const browser=/^[A-Za-z0-9_-]{43}$/.test(existing)?existing:random();
        const state=random(), verifier=random();
        // Bound retained state without ever logging codes, secrets or bearer tokens.
        await checked(db.from('faceit_auth_flows').delete().lt('expires_at',new Date(now()).toISOString()));
        await checked(db.from('faceit_auth_flows').insert({state_hash:digest(state),browser_hash:digest(browser),verifier,user_id:userId,language,expires_at:new Date(now()+600000).toISOString()}));
        const url=new URL('https://accounts.faceit.com/');
        Object.entries({client_id:cfg.clientId,redirect_uri:cfg.callback,response_type:'code',scope:'openid profile',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',redirect_popup:'false'}).forEach(([key,value])=>url.searchParams.set(key,value));
        res.setHeader('Set-Cookie',cookie(browser));
        return res.status(200).json({url:url.href});
      }
      if(req.method!=='GET' || action!=='callback') return res.status(405).json({error:'METHOD_NOT_ALLOWED'});
      const state=req.query.state, browser=cookieValue(req.headers.cookie);
      if(typeof state!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(state) || !browser) throw new Error('FACEIT_FLOW_EXPIRED');
      // Atomic consume prevents replay and binds linking to the initiating browser.
      const flows=await checked(db.from('faceit_auth_flows').delete().eq('state_hash',digest(state)).eq('browser_hash',digest(browser)).gt('expires_at',new Date(now()).toISOString()).select('*'));
      const flow=flows?.[0];
      if(!flow) throw new Error('FACEIT_FLOW_EXPIRED');
      language=flow.language;
      if(req.query.error) throw new Error('FACEIT_CANCELLED');
      if(typeof req.query.code!=='string' || req.query.code.length>2048) throw new Error('FACEIT_CODE_INVALID');
      const tokens=await json(fetcher,'https://api.faceit.com/auth/v1/oauth/token',{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')}`,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:req.query.code,redirect_uri:cfg.callback,code_verifier:flow.verifier})});
      if(typeof tokens.access_token!=='string' || !tokens.access_token) throw new Error('FACEIT_PROVIDER_ERROR');
      const identity=faceitIdentity(await json(fetcher,'https://api.faceit.com/auth/v1/resources/userinfo',{headers:{Authorization:`Bearer ${tokens.access_token}`}}));
      const found=await checked(db.from('faceit_accounts').select('user_id').eq('faceit_id',identity.id).maybeSingle());
      let userId=flow.user_id || found?.user_id;
      if(flow.user_id && found && found.user_id!==flow.user_id) throw new Error('FACEIT_ALREADY_LINKED');
      if(!userId) {
        // Never merge by email or nickname. A FACEIT login has its own identity.
        // Deterministic UUID/email make concurrent first sign-ins converge.
        userId=identity.id;
        const {error}=await db.auth.admin.createUser({id:userId,email:`${identity.id}@faceit.accounts.eseatracker.invalid`,email_confirm:true,user_metadata:{username:`fc_${identity.id.replaceAll('-','').slice(0,20)}`,display_name:identity.nickname}});
        if(error) {
          const {data:existing,error:lookupError}=await db.auth.admin.getUserById(userId);
          if(lookupError || existing?.user?.email!==`${identity.id}@faceit.accounts.eseatracker.invalid`) throw new Error('FACEIT_ACCOUNT_CREATE_FAILED');
        }
      }
      await checked(db.from('players').upsert({faceit_id:identity.id,nickname:identity.nickname},{onConflict:'faceit_id',ignoreDuplicates:true}));
      await checked(db.rpc('server_link_faceit',{p_user_id:userId,p_faceit_id:identity.id,p_nickname:identity.nickname}));
      if(flow.user_id) return res.redirect(303,`${prefix(language)}/auth/faceit?linked=1`);
      const {data:account,error:accountError}=await db.auth.admin.getUserById(userId);
      if(accountError || !account?.user?.email) throw new Error('FACEIT_SESSION_FAILED');
      const {data:link,error:linkError}=await db.auth.admin.generateLink({type:'magiclink',email:account.user.email});
      if(linkError || !link?.properties?.hashed_token) throw new Error('FACEIT_SESSION_FAILED');
      // Fragment never reaches HTTP logs or referrers; browser removes it before verification.
      return res.redirect(303,`${prefix(language)}/auth/faceit#token_hash=${encodeURIComponent(link.properties.hashed_token)}`);
    } catch(error) {
      const code=/^FACEIT_[A-Z_]+$/.test(error.message)?error.message:'FACEIT_REQUEST_FAILED';
      if(req.query?.action==='callback') return res.redirect(303,`${prefix(language)}/auth/faceit?error=${code}`);
      return res.status(code==='FACEIT_NOT_CONFIGURED'?503:400).json({error:code});
    }
  };
}
