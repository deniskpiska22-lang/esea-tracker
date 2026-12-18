import { Fragment, useEffect, useRef, useState } from 'react';
import { currentLanguage } from '../i18n/languages.js';
import { homeDesignCopy } from './homeDesignCopy.js';
import { formatUserDateTime, getTimeZoneLabel } from '../utils/userTime.js';
import { useUserTimeSettings } from '../hooks/useUserTimeSettings.js';
import teams from '../data/teams.generated.js';
import Link from '../components/SiteLink.jsx';
import './HomeDesign.css';

// Illustrative pairings/scores for this isolated design preview, not live data.
const names=['NAVI Junior','Fire Flux','Nemesis Academy','Young TigeRES','Sashi Academy','Phantom Esports Academy','LPH Gaming','DNK'];
const clubs=names.map(name=>teams.find(team=>team.name===name));
const fixtures=[
 {id:'demo-1',pair:[2,3],division:'Main',region:'EU',time:'2026-12-18T18:00:00Z',event:'ESEA S59 · Main Playoffs',bo:3},
 {id:'demo-2',pair:[4,5],division:'Advanced',region:'EU',time:'2026-12-18T18:30:00Z',event:'ESEA S59 · Advanced Playoffs',bo:3},
 {id:'demo-3',pair:[6,7],division:'Advanced',region:'EU',time:'2026-12-18T19:00:00Z',event:'ESEA S59 · Advanced Playoffs',bo:3},
 {id:'demo-4',pair:[0,4],division:'Main',region:'EU',time:'2026-12-18T20:00:00Z',event:'ESEA S59 · Main Playoffs',bo:3},
 {id:'demo-5',pair:[3,5],division:'Intermediate',region:'EU',time:'2026-12-18T20:30:00Z',event:'ESEA S59 · Intermediate',bo:1},
 {id:'demo-6',pair:[2,6],division:'Entry',region:'EU',time:'2026-12-18T21:00:00Z',event:'ESEA S59 · Entry',bo:1},
 {id:'demo-7',pair:[7,1],division:'Open10',region:'EU',time:'2026-12-18T21:30:00Z',event:'ESEA S59 · Open10',bo:1},
];
const spotlight={id:'demo-live',pair:[0,1],division:'Advanced',region:'EU',event:'ESEA S59 · Advanced Playoffs',bo:3,score:[8,6],map:'Mirage'};
const finished=[{...fixtures[0],pair:[0,5],score:[2,0]},{...fixtures[1],pair:[1,6],score:[2,1]},{...fixtures[2],pair:[3,4],bo:1,score:[13,8]},{...fixtures[3],pair:[2,7],score:[1,2]}];

function Mark({team,className=''}) {
 const [broken,setBroken]=useState(false);
 return <span className={`hd-mark ${className}`}>{team?.logo&&!broken?<img src={team.logo} alt="" onError={()=>setBroken(true)} />:<span>{team?.name?.slice(0,2).toUpperCase()}</span>}</span>;
}
function Heading({eyebrow,title,children}) {return <div className="hd-heading"><div>{eyebrow&&<p className="hd-eyebrow">{eyebrow}</p>}<h2>{title}</h2></div>{children}</div>;}
function DemoMatchDialog({match,copy,onClose}) {
 const ref=useRef(null);
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return()=>dialog.close();},[]);
 return <dialog className="hd-dialog" aria-labelledby="hd-demo-match-title" ref={ref} onCancel={onClose} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  <button type="button" className="hd-dialog-close" onClick={onClose} aria-label={copy.close}>×</button><p className="hd-eyebrow">{copy.detail}</p><h2 id="hd-demo-match-title">{clubs[match.pair[0]].name}<span>vs</span>{clubs[match.pair[1]].name}</h2>
  <p>{match.event} · BO{match.bo}</p><p className="hd-dialog-note">{copy.demoNote}</p>
  <div className="hd-dialog-teams">{match.pair.map(index=><Link key={index} to={`/teams/${clubs[index].slug}`}><Mark team={clubs[index]}/><span>{clubs[index].name}</span><small>{copy.team}</small></Link>)}</div>
 </dialog>;
}

export default function HomeDesign() {
 useUserTimeSettings();
 const c=homeDesignCopy[currentLanguage()]||homeDesignCopy.en;
 useEffect(()=>{const frame=requestAnimationFrame(()=>{document.title=`${c.preview} | ESEA Tracker`;});return()=>cancelAnimationFrame(frame);},[c.preview]);
 const dayLabel = value => formatUserDateTime(value,{weekday:'long',day:'numeric',month:'long'});
 const [division,setDivision]=useState('All');const [region,setRegion]=useState('All');const [search,setSearch]=useState('');const [selected,setSelected]=useState(null);
 const divisions=['All','Advanced','Main','Intermediate','Entry','Open10'];
 const rows=fixtures.filter(match=>(division==='All'||match.division===division)&&(region==='All'||match.region===region)&&
   `${clubs[match.pair[0]].name} ${clubs[match.pair[1]].name} ${match.event}`.toLowerCase().includes(search.toLowerCase().trim()));
 return <main className="home-design"><div className="hd-wrap">
  <div className="hd-preview-note"><span>{c.preview}</span><small>{c.demoNote}</small></div>
  <header className="hd-titlebar"><div><p className="hd-eyebrow">{c.eyebrow}</p><h1>{c.title}</h1><p className="hd-intro">{c.intro}</p></div><Link to="/matches" className="hd-outline-button">{c.allMatches}</Link></header>
  <div className="hd-topline"><div className="hd-regions" role="group" aria-label={c.region}>{['All','EU','NA','SA','AS','OCE'].map(value=><button type="button" aria-pressed={region===value} className={region===value?'is-active':''} onClick={()=>setRegion(value)} key={value}>{value==='All'?c.all:value}</button>)}</div><span className="hd-league-label">ESEA LEAGUE <b>S59</b><span className="hd-time-zone">{getTimeZoneLabel(new Date(fixtures[0].time))}</span></span></div>
  <div className="hd-main-grid"><div className="hd-main-column">
   <section className="hd-featured" aria-label={c.live}><div className="hd-featured-bg"/><div className="hd-featured-top"><span className="hd-live-label"><i/>{c.now}</span><span>{spotlight.event} · BO3</span></div>
    <div className="hd-featured-score"><div className="hd-featured-team"><Mark team={clubs[0]}/><strong>{clubs[0].name}</strong></div><div className="hd-score-center"><span><b>8</b><em>:</em><b>6</b></span><small>MIRAGE <span>·</span> {c.map.toUpperCase()} 1 / 3</small></div><div className="hd-featured-team"><Mark team={clubs[1]}/><strong>{clubs[1].name}</strong></div></div>
    <div className="hd-featured-bottom"><div className="hd-map-pips"><span className="is-playing">Mirage</span><span>Nuke</span><span>Ancient</span></div><button type="button" className="hd-primary-button" onClick={()=>setSelected(spotlight)}>{c.watch}</button></div>
   </section>
   <section className="hd-schedule" aria-labelledby="hd-schedule-heading"><Heading title={c.upcoming}><span className="hd-section-count">{rows.length}</span></Heading>
    <div className="hd-schedule-tools"><div className="hd-divisions" role="group" aria-label={c.division}>{divisions.map(value=><button type="button" key={value} aria-pressed={division===value} className={division===value?'is-active':''} onClick={()=>setDivision(value)}>{value==='All'?c.all:value}</button>)}</div><label className="hd-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><input value={search} onChange={event=>setSearch(event.target.value)} aria-label={c.search} placeholder={c.search}/></label></div>
    <div className="hd-match-list">{rows.length?rows.map((match,index)=><Fragment key={match.id}>{(!index||dayLabel(match.time)!==dayLabel(rows[index-1].time))&&<p className="hd-list-day">{dayLabel(match.time)}</p>}<button type="button" className="hd-match-row" onClick={()=>setSelected(match)}>
     <time dateTime={match.time}>{formatUserDateTime(match.time,{hour:'2-digit',minute:'2-digit'},{showTimeZone:false})}</time><div className="hd-row-teams"><span><Mark team={clubs[match.pair[0]]}/><b>{clubs[match.pair[0]].name}</b></span><em>vs</em><span><Mark team={clubs[match.pair[1]]}/><b>{clubs[match.pair[1]].name}</b></span></div><div className="hd-row-event"><b>{match.division}</b><span>ESEA S59 · BO{match.bo}</span></div><span className="hd-row-format">BO{match.bo}</span>
    </button></Fragment>):<div className="hd-empty"><p>{c.empty}</p><button type="button" onClick={()=>{setDivision('All');setRegion('All');setSearch('');}}>{c.clear}</button></div>}</div>
    <Link to="/matches" className="hd-bottom-link">{c.allMatches}</Link>
   </section>
   <section className="hd-results"><Heading title={c.results}/><div className="hd-result-grid">{finished.map((match,index)=><button type="button" key={index} className="hd-result" onClick={()=>setSelected(match)}><div className="hd-result-caption"><span>{match.division}</span><small>BO{match.bo}</small></div>{match.pair.map((team,i)=><div className={match.score[i]>match.score[1-i]?'hd-result-team is-winner':'hd-result-team'} key={team}><Mark team={clubs[team]}/><b>{clubs[team].name}</b><strong>{match.score[i]}</strong></div>)}</button>)}</div></section>
  </div><aside className="hd-sidebar">
   <section className="hd-ranking"><Heading eyebrow="ESEA TRACKER" title={c.rankings}><svg className="hd-ranking-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 20V12h4v8m4 0V4h4v16m4 0V8M2 20h20"/></svg></Heading>
    <div className="hd-ranked-teams">{[1,0,3,6,2].map((index,rank)=><Link to={`/teams/${clubs[index].slug}`} key={index} className="hd-ranked-team"><span className={`hd-rank-number hd-rank-${rank}`}>{String(rank+1).padStart(2,'0')}</span><Mark team={clubs[index]}/><div><strong>{clubs[index].name}</strong><small>{rank<3?'Advanced':'Main'}</small></div><span className="hd-rank-trend">{rank===2?'−':'+'+(rank+1)}</span></Link>)}</div><Link to="/rankings" className="hd-bottom-link">{c.full}</Link>
   </section>
   <section className="hd-event"><p className="hd-eyebrow">{c.events}</p><div className="hd-event-art" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2"><path d="M32 17h36v22c0 16-9 24-18 24S32 55 32 39Zm0 8H18v10c0 12 7 19 18 19m32-29h14v10c0 12-7 19-18 19M50 63v17m-17 6h34m-29-6h24"/></svg><span>CS2</span></div><h2>{c.calendar}</h2><p>{c.demoEvent} · ESEA</p><Link to="/calendar" className="hd-outline-button">{c.viewEvent}</Link></section>
   <section className="hd-social"><span className="hd-x" aria-hidden="true">𝕏</span><h2>{c.community}</h2><p>{c.communityText}</p><a href="https://x.com/Esea_Tracker" target="_blank" rel="noopener noreferrer">@Esea_Tracker</a></section>
  </aside></div>
  <section className="hd-editorial"><Heading title={c.stories}/><div className="hd-editorial-grid"><Link to="/rankings" className="hd-editorial-card"><div><p className="hd-eyebrow">{c.teams}</p><h3>{c.feature1}</h3><p>{c.feature1Text}</p></div><span className="hd-editorial-symbol" aria-hidden="true">⌁</span></Link><Link to="/players" className="hd-editorial-card"><div><p className="hd-eyebrow">{c.players}</p><h3>{c.feature2}</h3><p>{c.feature2Text}</p></div><span className="hd-editorial-symbol" aria-hidden="true">◎</span></Link></div></section>
  <footer className="hd-footer"><b>ESEA<span>TRACKER</span></b><span>{c.preview}</span></footer>
 </div>{selected&&<DemoMatchDialog match={selected} copy={c} onClose={()=>setSelected(null)}/>}</main>;
}
