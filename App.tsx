import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {addTrack,all,del,put,Track,Playlist} from './db'
import Studio from './Studio'
import Downloads from './Downloads'
import './styles.css'
const time=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
const pics=new Map<string,string>()
const pic=(t:Track)=>{if(!t.pic)return;const k=t.id+t.pic.size;if(!pics.has(k))pics.set(k,URL.createObjectURL(t.pic));return pics.get(k)}
const D={play:'M7 4l13 8-13 8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',prev:'M5 4h3v16H5zM20 4v16L9 12z',next:'M16 4h3v16h-3zM4 4l11 8-11 8z',down:'M4 8l2-2 6 6 6-6 2 2-8 8z',shuf:'M3 6h4l10 10h1v-3l4 4-4 4v-3h-3L5 8H3zM3 16h3l3-3 1.5 1.5L7 18H3zM13 9.5L15 6h3V3l4 4-4 4V8h-2l-1.5 3z',rep:'M7 6h10V3l5 4-5 4V8H7v4H5V8zM17 16H7v-3l-5 4 5 4v-3h12v-6h-2z'}
const Icon=({n}:{n:keyof typeof D})=><svg viewBox="0 0 24 24" aria-hidden><path d={D[n]}/></svg>
const art=(t:Track)=>{const u=pic(t);if(u)return <span className="art" aria-hidden style={{background:`url("${u}") center/cover`}}/>;const h=[...t.title+t.artist].reduce((a,c)=>a+c.charCodeAt(0),0);return <span className="art" aria-hidden style={{background:`repeating-radial-gradient(circle at ${h%90}% ${h%70}%,#1e7bff ${h%5}px,#07102a ${12+h%14}px)`}}/>}
function App(){
const [tab,setTab]=useState('Home'),[tracks,setTracks]=useState<Track[]>([]),[lists,setLists]=useState<Playlist[]>([]),[view,setView]=useState('all'),[q,setQ]=useState('')
const [queue,setQueue]=useState<string[]>([]),[cur,setCur]=useState(''),[playing,setPlaying]=useState(false),[pos,setPos]=useState(0),[dur,setDur]=useState(0),[vol,setVol]=useState(1),[shuffle,setShuffle]=useState(false),[repeat,setRepeat]=useState<'off'|'all'|'one'>('off')
const [full,setFull]=useState(false),[edit,setEdit]=useState<Track>(),[menu,setMenu]=useState<Track>(),[err,setErr]=useState(''),[space,setSpace]=useState('')
const audio=useRef<HTMLAudioElement>(null),url=useRef('')
const fail=(e:unknown)=>setErr(e instanceof Error?e.message:String(e))
const load=async()=>{try{setTracks(await all<Track>('tracks'));setLists(await all<Playlist>('lists'));const s=await navigator.storage?.estimate?.();if(s)setSpace(`${(((s.quota??0)-(s.usage??0))/1e9).toFixed(1)} GB available to this app`)}catch(e){fail(e)}}
useEffect(()=>{load();navigator.storage?.persist?.();if(import.meta.url.includes('/assets/'))navigator.serviceWorker?.register('/sw.js')},[])
const track=tracks.find(t=>t.id===cur)
const upcoming=tracks.find(t=>t.id===queue[(queue.indexOf(cur)+1)%queue.length])
const touch=useRef(0)
const play=(t:Track,ids?:string[])=>{const a=audio.current!;if(ids)setQueue(ids);URL.revokeObjectURL(url.current);url.current=URL.createObjectURL(t.blob);a.src=url.current;setCur(t.id);a.play().catch(fail)}
const toggle=()=>{const a=audio.current!;a.paused?a.play().catch(fail):a.pause()}
const step=(d:number,ended=false)=>{const a=audio.current!;if(ended&&repeat==='one'){a.currentTime=0;a.play();return}
if(d<0&&a.currentTime>3){a.currentTime=0;return}
let i=queue.indexOf(cur)+d
if(shuffle&&queue.length>1){const o=queue.filter(x=>x!==cur);i=queue.indexOf(o[Math.floor(Math.random()*o.length)])}
else if(ended&&i>=queue.length&&repeat==='off')return
const t=tracks.find(x=>x.id===queue[(i+queue.length)%queue.length]);if(t)play(t)}
useEffect(()=>{const m=navigator.mediaSession;if(!m||!track)return;m.metadata=new MediaMetadata({title:track.title,artist:track.artist,artwork:[{src:'/icon.png',sizes:'512x512',type:'image/png'}]})
m.setActionHandler('play',toggle);m.setActionHandler('pause',toggle);m.setActionHandler('previoustrack',()=>step(-1));m.setActionHandler('nexttrack',()=>step(1));m.setActionHandler('seekto',d=>{audio.current!.currentTime=d.seekTime??0})})
const importFiles=async(f:FileList|null)=>{for(const x of Array.from(f??[])){const n=x.name.replace(/\.\w+$/,''),[a,...r]=n.split(' - ');try{await addTrack(x,r.length?r.join(' - '):n,r.length?a:undefined)}catch(e){fail(e)}}load()}
const save=async(s:string,v:object)=>{try{await put(s,v);await load()}catch(e){fail(e)}}
const remove=async(t:Track)=>{if(!confirm(`Delete ${t.title}?`))return;if(t.id===cur){audio.current!.pause();audio.current!.removeAttribute('src');setCur('');setFull(false)}
await del('tracks',t.id);setQueue(x=>x.filter(i=>i!==t.id));setMenu(undefined);load()}
const rename=(t:Track)=>{const title=prompt('Title',t.title);if(title===null)return;const artist=prompt('Artist',t.artist);if(artist===null)return;save('tracks',{...t,title:title.trim()||t.title,artist:artist.trim()||t.artist});setMenu(undefined)}
const newList=()=>{const name=prompt('Playlist name')?.trim();if(name)save('lists',{id:crypto.randomUUID(),name,ids:[]})}
const rows=(l:Track[])=>l.map(t=><div className={'track'+(t.id===cur?' on':'')} key={t.id}><button className="main" onClick={()=>play(t,l.map(x=>x.id))}>{art(t)}<span><b>{t.title}</b><small>{t.artist}, {time(t.duration)}</small></span></button>
<button aria-label="Favourite" aria-pressed={t.fav} onClick={()=>save('tracks',{...t,fav:!t.fav})}>{t.fav?'♥':'♡'}</button><button aria-label="More options" onClick={()=>setMenu(t)}>⋯</button></div>)
const list=lists.find(l=>l.id===view)
const shown=view==='fav'?tracks.filter(t=>t.fav):list?list.ids.flatMap(i=>tracks.filter(t=>t.id===i)):tracks
const found=tracks.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(q.toLowerCase()))
const importer=<label className="btn">Import from Files<input hidden type="file" multiple accept="audio/*,.mp3,.m4a,.aac,.wav,.flac" onChange={e=>{importFiles(e.target.files);e.target.value=''}}/></label>
return <><main>
{err&&<button className="err" role="alert" onClick={()=>setErr('')}>{err} (tap to dismiss)</button>}
{tab==='Home'&&<><h1>APEX Music</h1>{importer}{tracks.length?<><h2>Favourites</h2>{tracks.some(t=>t.fav)?rows(tracks.filter(t=>t.fav)):<p>Tap ♡ on a song to keep it here.</p>}<h2>Your music</h2>{rows(tracks.slice(0,8))}</>:<p>Your library is empty. Import songs, or find free music under Downloads.</p>}</>}
{tab==='Search'&&<><h1>Search</h1><input placeholder="Title or artist" value={q} onChange={e=>setQ(e.target.value)}/>{found.length?rows(found):<p>No matching songs.</p>}</>}
{tab==='Library'&&<><h1>Library</h1><p>{tracks.length} songs, {(tracks.reduce((n,t)=>n+t.blob.size,0)/1e6).toFixed(1)} MB. {space}</p>
<div className="row">{importer}<button onClick={newList}>New playlist</button></div>
<select value={view} onChange={e=>setView(e.target.value)}><option value="all">All songs</option><option value="fav">Favourites</option>{lists.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
{list&&<button onClick={async()=>{if(confirm('Delete this playlist?')){await del('lists',list.id);setView('all');load()}}}>Delete playlist</button>}
{shown.length?rows(shown):<p>Nothing here yet.</p>}</>}
<div hidden={tab!=='Downloads'}><Downloads saved={load} fail={fail}/></div>
</main>
{menu&&<section className="sheet"><button onClick={()=>setMenu(undefined)}>Close</button><h2>{menu.title}</h2>
<button onClick={()=>{if(cur){setQueue(x=>{const y=x.filter(i=>i!==menu.id);y.splice(y.indexOf(cur)+1,0,menu.id);return y})}else play(menu,[menu.id]);setMenu(undefined)}}>Play next</button>
<button onClick={()=>{audio.current!.pause();setEdit(menu);setMenu(undefined)}}>Edit audio</button><button onClick={()=>rename(menu)}>Edit details</button>
{lists.map(l=>{const has=l.ids.includes(menu.id);return <button key={l.id} onClick={()=>{save('lists',{...l,ids:has?l.ids.filter(i=>i!==menu.id):[...l.ids,menu.id]});setMenu(undefined)}}>{has?'Remove from':'Add to'} {l.name}</button>})}
<button onClick={()=>remove(menu)}>Delete song</button></section>}
{edit&&<Studio track={edit} done={()=>{setEdit(undefined);load()}} fail={fail}/>}
{track&&!full&&<div className="mini"><button className="main" onClick={()=>setFull(true)}>{art(track)}<span><b>{track.title}</b><small>{track.artist}</small></span></button><button className="ic" aria-label={playing?'Pause':'Play'} onClick={toggle}><Icon n={playing?'pause':'play'}/></button></div>}
{track&&full&&<section className="sheet now">
<div className="blur" style={{background:pic(track)?`url("${pic(track)}") center/cover`:'radial-gradient(circle at 40% 30%,#1e7bff,#07102a 65%)'}}/>
<div className="row between"><button className="ic" aria-label="Close player" onClick={()=>setFull(false)}><Icon n="down"/></button><label className="btn pick">Change cover<input hidden type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)save('tracks',{...track,pic:f});e.target.value=''}}/></label></div>
<div className="covers" onTouchStart={e=>{touch.current=e.touches[0].clientX}} onTouchEnd={e=>{const d=e.changedTouches[0].clientX-touch.current;if(Math.abs(d)>50)step(d<0?1:-1)}}>{art(track)}{upcoming&&!shuffle&&upcoming.id!==cur&&art(upcoming)}</div>
<h2>{track.title}</h2><p>{track.artist}</p>
<input aria-label="Seek" type="range" min={0} max={dur||0} value={pos} onChange={e=>{audio.current!.currentTime=+e.target.value}}/><div className="row between"><small>{time(pos)}</small><small>{time(dur)}</small></div>
<div className="row between"><button className="ic" aria-label="Shuffle" aria-pressed={shuffle} onClick={()=>setShuffle(!shuffle)}><Icon n="shuf"/></button><button className="ic" aria-label="Previous" onClick={()=>step(-1)}><Icon n="prev"/></button><button className="ic big" aria-label={playing?'Pause':'Play'} onClick={toggle}><Icon n={playing?'pause':'play'}/></button><button className="ic" aria-label="Next" onClick={()=>step(1)}><Icon n="next"/></button><button className="ic" aria-label={'Repeat '+repeat} aria-pressed={repeat!=='off'} onClick={()=>setRepeat(repeat==='off'?'all':repeat==='all'?'one':'off')}><Icon n="rep"/>{repeat==='one'&&'1'}</button></div>
<label>Volume (on iPhone, use the side buttons)<input type="range" min={0} max={1} step={0.05} value={vol} onChange={e=>{setVol(+e.target.value);audio.current!.volume=+e.target.value}}/></label>
<h2>Queue</h2>{queue.map((id,i)=>{const t=tracks.find(x=>x.id===id);return t&&<div className={'track'+(id===cur?' on':'')} key={id}><button className="main" onClick={()=>play(t)}>{t.title}</button>
<button aria-label="Move up" disabled={!i} onClick={()=>{const y=[...queue];[y[i-1],y[i]]=[y[i],y[i-1]];setQueue(y)}}>↑</button><button aria-label="Remove from queue" disabled={id===cur} onClick={()=>setQueue(queue.filter(x=>x!==id))}>✕</button></div>})}</section>}
<nav>{['Home','Search','Library','Downloads'].map(n=><button key={n} aria-current={tab===n} onClick={()=>setTab(n)}>{n}</button>)}</nav>
<audio ref={audio} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onTimeUpdate={e=>setPos(e.currentTarget.currentTime)} onDurationChange={e=>setDur(e.currentTarget.duration||0)} onEnded={()=>step(1,true)}/></>}
createRoot(document.getElementById('root')!).render(<App/>)
