import { useState } from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { currentLanguage } from '../../i18n/languages.js';
import { accountCopy as c, accountError } from '../../i18n/playerAccount.js';
export default function FaceitButton({link=false}) {
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function start(){
  setBusy(true);setError('');
  try {
   const {data}=await supabase.auth.getSession();
   const response=await fetch('/api/faceit-auth?action=start',{method:'POST',headers:{'Content-Type':'application/json',...(link&&data?.session?{Authorization:`Bearer ${data.session.access_token}`}:{})},body:JSON.stringify({mode:link?'link':'login',language:currentLanguage()})});
   const result=await response.json();
   if(!response.ok) throw new Error(result.error);
   const url=new URL(result.url);if(url.origin!=='https://accounts.faceit.com') throw new Error('INVALID_URL');
   window.location.assign(url.href);
  }catch(error){setError(accountError(error.message));setBusy(false);}
 }
 return <div className="faceit-connect"><button className="pa-button" type="button" disabled={busy || !supabase} onClick={start}><span aria-hidden="true">◀</span> {busy?c('loading'):c(link?'connect':'login')}</button>{error&&<p role="alert" className="pa-error">{error}</p>}</div>;
}
