import {useEffect,useRef,useState} from 'react'
import {addTrack,Track} from './db'
import {decode,mp3,peaks,render,suggest,wav} from './audio'
export default function Studio({track,done,fail}:{track:Track;done:()=>void;fail:(e:unknown)=>void}){
const [buf,setBuf]=useState<AudioBuffer>(),[s,setS]=useState(0),[e,setE]=useState(0),[fi,setFi]=useState(0),[fo,setFo]=useState(0),[strip,setStrip]=useState(false),[msg,setMsg]=useState('Reading audio…'),[file,setFile]=useState<File>()
const cv=useRef<HTMLCanvasElement>(null),node=useRef<{c:AudioContext}>()
const stop=()=>{node.current?.c.close();node.current=undefined}
useEffect(()=>{decode(track.blob).then(b=>{setBuf(b);setE(b.duration);setMsg('')}).catch(()=>setMsg('This file cannot be decoded for editing.'));return stop},[track])
useEffect(()=>{const c=cv.current;if(!c||!buf)return;const g=c.getContext('2d')!,l=peaks(buf);g.clearRect(0,0,700,120)
for(let x=0;x<700;x++){const v=Math.max(...l.slice(Math.floor(x/700*l.length),Math.floor((x+1)/700*l.length)+1)),t=x/700*buf.duration;g.fillStyle=t>=s&&t<=e?'#1e7bff':'#23304f';g.fillRect(x,60-v*58,1,v*116+1)}},[buf,s,e])
const make=()=>render(buf!,s,e,fi,fo,strip)
const preview=()=>{try{stop();const b=make(),c=new AudioContext(),n=c.createBufferSource();n.buffer=b;n.connect(c.destination);n.start();node.current={c}}catch(x){fail(x)}}
const save=async(kind:'wav'|'mp3')=>{try{stop();setMsg('Exporting…');const b=make(),blob=kind==='wav'?wav(b):await mp3(b)
await addTrack(blob,track.title+' (edit)',track.artist,track.source);setFile(new File([blob],`${track.title} (edit).${kind}`,{type:blob.type}));setMsg('Saved to your library. The original is unchanged.')}catch(x){setMsg('');fail(x)}}
const share=async()=>{const f=file!;if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}}
const range=(label:string,v:number,max:number,set:(n:number)=>void)=><label>{label}: {v.toFixed(1)} s<input type="range" min={0} max={max} step={0.1} value={v} onChange={x=>set(+x.target.value)}/></label>
return <section className="sheet"><button onClick={()=>{stop();done()}}>Close</button><h2>Edit {track.title}</h2><p role="status">{msg}</p>
{buf&&<><canvas ref={cv} width={700} height={120}/>
{range('Start',s,buf.duration,v=>setS(Math.min(v,e)))}{range('End',e,buf.duration,v=>setE(Math.max(v,s)))}{range('Fade in',fi,10,setFi)}{range('Fade out',fo,10,setFo)}
<label><input type="checkbox" checked={strip} onChange={x=>setStrip(x.target.checked)}/> Shorten silences over 0.5 s</label>
<div className="row"><button onClick={()=>{const g=suggest(buf);setS(g.start);setE(g.end);setMsg(g.found?'Possible advert marked outside the blue area. Preview before exporting.':'No likely advert gap found.')}}>Find possible ads</button><button onClick={preview}>Preview</button><button onClick={stop}>Stop</button><button onClick={()=>{setS(0);setE(buf.duration);setFi(0);setFo(0);setStrip(false)}}>Reset</button></div>
<div className="row"><button onClick={()=>save('wav')}>Export WAV</button><button onClick={()=>save('mp3')}>Export MP3</button>{file&&<button onClick={share}>Save to Files</button>}</div></>}</section>}
