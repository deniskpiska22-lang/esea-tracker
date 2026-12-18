import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient.js';
import { accountCopy as c, accountError } from '../i18n/playerAccount.js';
import Link from '../components/SiteLink.jsx';
// Consume a fragment once, including under React StrictMode. Remove credentials immediately.
let callbackAttempt;
function complete(){
 const query=new URLSearchParams(window.location.search),hash=new URLSearchParams(window.location.hash.slice(1));
 const token=hash.get('token_hash');
 window.history.replaceState(null,'',window.location.pathname);
 if(query.get('error')) return Promise.reject(new Error(query.get('error')));
 return (async()=>{
  if(!supabase) throw new Error('FACEIT_SESSION_FAILED');
  if(token){const {error}=await supabase.auth.verifyOtp({token_hash:token,type:'magiclink'});if(error)throw error;}
  else if(!query.has('linked')) throw new Error('FACEIT_FLOW_EXPIRED');
  const {data:{user},error}=await supabase.auth.getUser();if(error || !user)throw new Error('FACEIT_LOGIN_REQUIRED');
  const profile=await supabase.from('profiles').select('username').eq('id',user.id).single();
  if(profile.error)throw profile.error;
  return `/profile/${encodeURIComponent(profile.data.username)}`;
 })();
}
export default function FaceitCallbackPage(){
 const navigate=useNavigate(),[error,setError]=useState(''),started=useRef(false);
 useEffect(()=>{
  if(!started.current){started.current=true;callbackAttempt ||= complete();}
  let active=true;callbackAttempt.then(path=>{if(active)navigate(path,{replace:true});}).catch(error=>{if(active)setError(accountError(error.message));});
  return()=>{active=false;};
 },[navigate]);
 return <main className="pa-callback"><h1>{error||c('loading')}</h1>{error&&<Link to="/login">{c('retry')}</Link>}</main>;
}
