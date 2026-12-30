import {useState} from 'react'
import {addTrack} from './db'
import {decode,mp3} from './audio'
type Hit={identifier:string;title:string;creator?:string|string[];licenseurl:string}
type F={name:string;format:string;size?:string;bitrate?:string;private?:string}
const json=async(u:string)=>{const r=await fetch(u);if(!r.ok)throw Error('Internet Archive returned '+r.status);return r.json()}
export default function Downloads({saved,fail}:{saved:()=>void;fail:(e:unknown)=>void}){
const [q,setQ]=useState(''),[hits,setHits]=useState<Hit[]>(),[open,setOpen]=useState<{h:Hit;files:F[]}>(),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false)
const artist=(h:Hit)=>[h.creator??'Unknown artist'].flat().join(', ')
const search=async()=>{const words=q.replace(/[^\p{L}\p{N} ]/gu,' ').trim();if(!words)return;setMsg('Searching…');setOpen(undefined)
try{const p=new URLSearchParams({q:`(${words}) AND mediatype:audio AND licenseurl:*creativecommons*`,rows:'25',output:'json'});for(const f of ['identifier','title','creator','licenseurl'])p.append('fl[]',f)
const d=await json('https://archive.org/advancedsearch.php?'+p);setHits(d.response.docs);setMsg('')}catch(e){setMsg('');fail(e)}}
const show=async(h:Hit)=>{setMsg('Loading formats…');try{const d=await json('https://archive.org/metadata/'+h.identifier)
if(d.metadata?.['access-restricted-item'])throw Error('The source does not permit downloading this item.')
setOpen({h,files:(d.files as F[]).filter(f=>f.private!=='true'&&/\.(mp3|m4a|aac|wav|flac|ogg)$/i.test(f.name))});setMsg('')}catch(e){setMsg('');fail(e)}}
const get=async(f:F,toMp3:boolean)=>{const h=open!.h;setBusy(true)
try{const r=await fetch(`https://archive.org/download/${h.identifier}/${f.name.split('/').map(encodeURIComponent).join('/')}`);if(!r.ok||!r.body)throw Error('Download failed: '+r.status)
const rd=r.body.getReader(),parts:BlobPart[]=[];let n=0
for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;setMsg(f.size?`Downloading ${Math.min(100,Math.round(n/+f.size*100))}%`:`Downloading ${(n/1e6).toFixed(1)} MB`)}
const ext=f.name.split('.').pop()!.toLowerCase();let blob=new Blob(parts,{type:({mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg'} as Record<string,string>)[ext]})
if(toMp3&&ext!=='mp3'){setMsg('Converting to MP3…');blob=await mp3(await decode(blob))}
await addTrack(blob,f.name.split('/').pop()!.replace(/\.\w+$/,''),artist(h),h.licenseurl);saved();setMsg('Saved to your library.')}catch(e){setMsg('');fail(e)}finally{setBusy(false)}}
return <><h1>Downloads</h1><p>Creative Commons audio from the Internet Archive. Licences are declared by uploaders, so check them before reusing a track.</p>
<div className="row"><input placeholder="Artist, title or genre" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&search()}/><button onClick={search}>Search</button></div>
<p role="status">{msg}</p>
{open?<><button onClick={()=>setOpen(undefined)}>Back to results</button><h2>{open.h.title}</h2><a href={open.h.licenseurl} target="_blank" rel="noreferrer">View licence</a>
{!open.files.length&&<p>No downloadable audio files here.</p>}
{open.files.map(f=><div className="card" key={f.name}><b>{f.name}</b><small>{f.format}{f.bitrate&&`, ${f.bitrate} kbps`}{f.size&&`, ${(+f.size/1e6).toFixed(1)} MB`}</small>
<div className="row"><button disabled={busy} onClick={()=>get(f,false)}>Original</button>{!/\.mp3$/i.test(f.name)&&<button disabled={busy} onClick={()=>get(f,true)}>As MP3 192 kbps</button>}</div></div>)}</>
:hits&&(hits.length?hits.map(h=><button className="card" key={h.identifier} onClick={()=>show(h)}><b>{h.title}</b><small>{artist(h)}</small></button>):<p>No results. Try fewer words.</p>)}</>}
