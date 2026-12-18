import { useCallback, useState } from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { accountCopy as c } from '../../i18n/playerAccount.js';
import { useAdminResource } from './useAdminResource.js';
import { DateLabel, Notice, Skeleton } from './AdminUI.jsx';
import { playerPhotoUrl } from '../../lib/playerPhoto.js';
import { formatUserDateTime } from '../../utils/userTime.js';
import Link from '../SiteLink.jsx';
import '../account/playerAccount.css';
export default function PlayerEditsPanel({preview=false}){
 const [status,setStatus]=useState('pending'),[page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=useCallback(async()=>{
  if(preview)return {rows:previewRows(status),count:status==='pending'?1:0};
  const {data,error}=await supabase.rpc('admin_player_edits',{p_status:status,p_offset:page*25});if(error)throw error;return data;
 },[status,page,preview]);
 const {data,loading,error:loadError,refresh}=useAdminResource(load);
 async function review(id,approve,note){setBusy(true);setError('');try{const {error}=await supabase.rpc('review_player_edit',{p_id:id,p_approve:approve,p_note:note});if(error)throw error;await refresh();}catch{setError(c('error'));}finally{setBusy(false);}}
 return <section className="admin-panel"><div className="admin-panel-body admin-stack"><div className="pa-actions">{['pending','approved','rejected'].map(value=><button className="admin-btn" aria-pressed={status===value} key={value} onClick={()=>{setStatus(value);setPage(0);}}>{c(value)}</button>)}</div><Notice error>{(error||loadError)&&c('error')}</Notice>{loadError&&<button className="admin-btn" onClick={refresh}>{c('retry')}</button>}
 {loading?<Skeleton/>:!data?.rows.length?<p>{c('empty')}</p>:data.rows.map(row=><Request key={row.id} row={row} busy={busy||preview} review={review}/>)}
 <div className="pa-actions"><button className="admin-btn" disabled={!page||loading} onClick={()=>setPage(page-1)}>{c('previous')}</button><button className="admin-btn" disabled={loading||(page+1)*25>=(data?.count||0)} onClick={()=>setPage(page+1)}>{c('next')}</button></div></div></section>;
}
function Request({row,busy,review}){
 const [note,setNote]=useState('');
 const labels={real_name:'name',birth_date:'birth',photo_path:'photo'};
 function value(key,text){if(!text)return '—';if(key==='photo_path')return <a href={playerPhotoUrl(text)} target="_blank" rel="noopener noreferrer"><img src={playerPhotoUrl(text)} alt={c('photo')}/></a>;return key==='birth_date'?formatUserDateTime(text,{day:'numeric',month:'long',year:'numeric'}):text;}
 return <article className="pa-queue-card"><div className="pa-header"><div><h3><Link to={`/players/${row.faceit_id}`}>{row.nickname}</Link></h3><Link to={`/profile/${encodeURIComponent(row.username)}`}>@{row.username}</Link></div><DateLabel value={row.created_at}/></div><div className="pa-diff"><strong/><b>{c('before')}</b><b>{c('after')}</b></div>{Object.entries(row.patch).map(([key,text])=><div key={key} className="pa-diff"><strong>{c(labels[key])}</strong><span>{value(key,row.previous[key])}</span><span>{value(key,text)}</span></div>)}
 {row.status==='pending'?<><label className="pa-field">{c('reason')}<textarea className="pa-note" value={note} maxLength={500} onChange={event=>setNote(event.target.value)}/></label><div className="pa-actions"><button className="pa-button" disabled={busy} onClick={()=>review(row.id,true,note)}>{c('approve')}</button><button className="admin-btn" disabled={busy} onClick={()=>review(row.id,false,note)}>{c('reject')}</button></div></>:<p>{c(row.status)} · <DateLabel value={row.reviewed_at}/><br/>{row.review_note}</p>}</article>;
}

function previewRows(status){return status==='pending'?[{id:'sample-review',faceit_id:'00000000-0000-4000-8000-000000000002',nickname:'ExamplePlayer',username:'example_player',user_id:'00000000-0000-4000-8000-000000000001',status:'pending',created_at:'2026-12-18T18:00:00Z',previous:{real_name:null,birth_date:null},patch:{real_name:'Example Player',birth_date:'2000-01-02'}}]:[];}
