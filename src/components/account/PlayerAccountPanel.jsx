import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import Link from '../SiteLink.jsx';
import { accountCopy as c } from '../../i18n/playerAccount.js';
import { useUserTimeSettings } from '../../hooks/useUserTimeSettings.js';
import { formatUserDateTime } from '../../utils/userTime.js';
import { playerEditPatch, photoExtension } from '../../utils/playerEdits.js';
import FaceitButton from './FaceitButton.jsx';
import './playerAccount.css';
import { playerPhotoUrl } from '../../lib/playerPhoto.js';
export default function PlayerAccountPanel({userId,own=false,previewData}) {
 const [workspace,setWorkspace]=useState(previewData||null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const load=useCallback(async()=>{
  if(previewData){setWorkspace(previewData);setLoading(false);return;}
  if(!supabase){setLoading(false);return;}
  setError('');setLoading(true);
  try{
   const response=own?await supabase.rpc('player_account_workspace'):await supabase.from('player_identity_cards').select('faceit_id,nickname').eq('user_id',userId).maybeSingle();
   if(response.error)throw response.error;
   setWorkspace(own?response.data:{account:response.data});
  }catch{setError(c('error'));}finally{setLoading(false);}
 },[userId,own,previewData]);
 useEffect(()=>{let active=true;queueMicrotask(()=>{if(active)load();});return()=>{active=false;};},[load]);
 if(!own && !workspace?.account)return null;
 if(!own)return <div className="player-account pa-public"><span className="pa-badge">✓ {c('linked')}</span><Link className="pa-link" to={`/players/${encodeURIComponent(workspace.account.faceit_id)}`}>{workspace.account.nickname} ↗</Link></div>;
 return <section className="player-account" aria-label={c('title')}><div className="pa-header"><div><div className="pa-eyebrow">ESEA TRACKER × FACEIT</div><h2>{c('title')}</h2><p>{c('intro')}</p></div></div>
 {loading?<p role="status">{c('loading')}</p>:error?<><p role="alert" className="pa-error">{error}</p><button className="pa-button" onClick={load}>{c('retry')}</button></>:workspace?.account?<PlayerWorkspace key={workspace.details?.updated_at||workspace.account.faceit_id} workspace={workspace} reload={load} preview={Boolean(previewData)}/>:<><FaceitButton link/><p>{c('note')}</p></>}
 </section>;
}
function PlayerWorkspace({workspace,reload,preview}){
 useUserTimeSettings();
 const {account,details,requests=[]}=workspace;
 const [values,setValues]=useState({real_name:details?.real_name||'',birth_date:details?.birth_date||''});
 const [file,setFile]=useState(null),[photo,setPhoto]=useState(playerPhotoUrl(details?.photo_path)||''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 const uploaded=useRef(null);
 const pending=requests.some(row=>row.status==='pending');
 useEffect(()=>()=>{if(photo.startsWith('blob:'))URL.revokeObjectURL(photo);},[photo]);
 async function submit(event){
  event.preventDefault();setError('');setSuccess('');setBusy(true);
  try{
   let path=uploaded.current?.file===file?uploaded.current?.path:null;
   if(file&&!path){
    const extension=photoExtension(file);path=`${account.user_id}/${crypto.randomUUID()}.${extension}`;
    if(!preview){const response=await supabase.storage.from('player-submissions').upload(path,file,{contentType:file.type,upsert:false});if(response.error)throw response.error;}
    uploaded.current={file,path};
   }
   const patch=playerEditPatch(details,values,path);
   if(!Object.keys(patch).length){setError(c('changed'));return;}
   if(preview){setSuccess(c('saved'));return;}
   const response=await supabase.rpc('submit_player_edit',{p_patch:patch});
   if(response.error)throw response.error;
   setSuccess(c('saved'));await reload();
  }catch{setError(c('error'));}finally{setBusy(false);}
 }
 return <><div className="pa-linked"><strong>{account.nickname}</strong><span className="pa-badge">✓ {c('linked')}</span><Link className="pa-link" to={`/players/${encodeURIComponent(account.faceit_id)}`}>{c('open')} ↗</Link></div><p>{c('note')}</p><h2>{c('edit')}</h2><p>{c('moderation')}</p>
 {pending?<p className="pa-status pending" role="status">{c('waiting')}</p>:<form className="pa-form" onSubmit={submit}>
 <label className="pa-field">{c('name')}<input value={values.real_name} maxLength={100} minLength={2} onChange={event=>setValues({...values,real_name:event.target.value})} autoComplete="name"/></label>
 <label className="pa-field">{c('birth')}<input type="date" min="1900-01-01" value={values.birth_date} onChange={event=>setValues({...values,birth_date:event.target.value})}/><small>{c('birthNote')}</small></label>
 <label className="pa-field pa-wide">{c('photo')}<div className="pa-photo">{photo&&<img src={photo} alt={c('photo')}/>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{const selected=event.target.files?.[0];setError('');if(!selected){setFile(null);setPhoto(playerPhotoUrl(details?.photo_path)||'');return;}try{photoExtension(selected);setFile(selected);setPhoto(URL.createObjectURL(selected));}catch{event.target.value='';setError(c('photoNote'));}}}/></div><small>{c('photoNote')}</small></label>
 <div className="pa-wide"><button className="pa-button" disabled={busy} type="submit">{busy?c('loading'):c('submit')}</button></div></form>}
 {error&&<p role="alert" className="pa-error">{error}</p>}{success&&<p role="status" className="pa-success">{success}</p>}
 {requests.length>0&&<div className="pa-history"><h3>{c('history')}</h3>{requests.map(row=><div key={row.id} className="pa-history-row"><span className={`pa-status ${row.status}`}>{c(row.status)}</span><time dateTime={row.created_at}>{formatUserDateTime(row.created_at,{day:'numeric',month:'short',year:'numeric'})}</time>{row.review_note&&<p>{row.review_note}</p>}</div>)}</div>}</>;
}
