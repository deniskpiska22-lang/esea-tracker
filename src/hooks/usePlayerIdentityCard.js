import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
export default function usePlayerIdentityCard(faceitId){
 const [result,setResult]=useState(null);
 useEffect(()=>{
  let active=true;
  if(supabase&&/^[a-f0-9-]{36}$/i.test(faceitId||''))supabase.from('player_identity_cards').select('faceit_id,user_id,nickname,real_name,age,photo_path').eq('faceit_id',faceitId).maybeSingle().then(({data})=>{if(active)setResult(data||null);});
  return()=>{active=false;};
 },[faceitId]);
 return result?.faceit_id===faceitId?result:null;
}
