import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { useState } from 'react';
import PlayerEditsPanel from '../components/admin/PlayerEditsPanel.jsx';
import '../components/admin/admin.css';
import PlayerAccountPanel from '../components/account/PlayerAccountPanel.jsx';
import '../index.css';
const base={account:{user_id:'00000000-0000-4000-8000-000000000001',faceit_id:'00000000-0000-4000-8000-000000000002',nickname:'LisssTzz'},details:{real_name:'Denis Shishkin',birth_date:'2005-03-25'},requests:[]};
function Review(){const [pending,setPending]=useState(false);const [admin,setAdmin]=useState(false);const data=pending?{...base,requests:[{id:'sample',status:'pending',created_at:'2026-12-18T18:00:00Z'}]}:base;return <BrowserRouter><main style={{maxWidth:1000,margin:'0 auto',padding:'32px 20px'}}><p style={{color:'#f9a153',fontSize:13}}>МАКЕТ ПРОФИЛЯ · демонстрационные данные · не опубликовано</p><header style={{display:'flex',gap:24,alignItems:'center',padding:'28px 0'}}><div style={{width:88,height:88,borderRadius:24,background:'#252f3c',display:'grid',placeItems:'center',fontSize:32,color:'#ff9c4a'}}>LT</div><div><h1 style={{fontWeight:900,fontSize:36,margin:0}}>LisssTzz</h1><p style={{color:'#8a98ad'}}>@LisssTzz · ESEA Tracker</p></div></header><button className="pa-button" onClick={()=>setPending(!pending)}>{pending?'Показать редактор':'Показать заявку на проверке'}</button><button style={{marginLeft:12}} className="pa-button" onClick={()=>setAdmin(!admin)}>{admin?'Профиль':'Модерация'}</button>{admin?<PlayerEditsPanel preview/>:<PlayerAccountPanel key={String(pending)} own userId={base.account.user_id} previewData={data}/>}</main></BrowserRouter>;}
createRoot(document.getElementById('root')).render(<Review/>);
