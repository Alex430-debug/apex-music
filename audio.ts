import {Mp3Encoder} from '@breezystack/lamejs'
export async function decode(b:Blob){const c=new AudioContext();try{return await c.decodeAudioData(await b.arrayBuffer())}finally{c.close()}}
const W=0.05
function levels(b:AudioBuffer){const n=Math.floor(b.sampleRate*W),out:number[]=[]
const ch=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i))
for(let i=0;i<b.length;i+=n){let m=0;for(const d of ch)for(let j=i;j<Math.min(i+n,b.length);j++)m=Math.max(m,Math.abs(d[j]));out.push(m)}return out}
export const peaks=levels
/* A long quiet gap near either end often separates an advert from the song. It is only a suggestion. */
export function suggest(b:AudioBuffer){const l=levels(b),gaps:[number,number][]=[];let s=-1
l.forEach((v,i)=>{if(v<0.015){if(s<0)s=i}else{if(s>=0&&(i-s)*W>=0.6)gaps.push([s*W,i*W]);s=-1}})
const head=gaps.filter(g=>g[0]>3&&g[1]<45).pop(),tail=gaps.find(g=>g[0]>b.duration-45&&g[1]<b.duration-3)
return{start:head?head[1]:0,end:tail?tail[0]:b.duration,found:!!(head||tail)}}
export function render(b:AudioBuffer,start:number,end:number,fin:number,fout:number,strip:boolean){
const r=b.sampleRate,a=Math.floor(start*r),z=Math.min(b.length,Math.floor(end*r)),l=levels(b),n=Math.floor(r*W),keep:number[]=[]
let quiet=0
for(let i=a;i<z;i++){if(strip){if(i===a||i%n===0)quiet=l[Math.floor(i/n)]<0.01?quiet+1:0;if(quiet*W>0.5)continue}keep.push(i)}
if(!keep.length)throw Error('Nothing left to keep. Widen the selection.')
const out=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:keep.length,sampleRate:r})
for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=out.getChannelData(c)
keep.forEach((k,i)=>{d[i]=s[k]*Math.min(1,fin?i/(fin*r):1,fout?(keep.length-i)/(fout*r):1)})}
return out}
const pcm=(d:Float32Array)=>Int16Array.from(d,v=>Math.max(-1,Math.min(1,v))*32767)
export function wav(b:AudioBuffer){const c=b.numberOfChannels,size=b.length*c*2,v=new DataView(new ArrayBuffer(44+size))
const str=(o:number,s:string)=>[...s].forEach((x,i)=>v.setUint8(o+i,x.charCodeAt(0)))
str(0,'RIFF');v.setUint32(4,36+size,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,c,true)
v.setUint32(24,b.sampleRate,true);v.setUint32(28,b.sampleRate*c*2,true);v.setUint16(32,c*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,size,true)
for(let k=0;k<c;k++){const d=pcm(b.getChannelData(k));d.forEach((s,i)=>v.setInt16(44+(i*c+k)*2,s,true))}
return new Blob([v],{type:'audio/wav'})}
export async function mp3(b:AudioBuffer){
if(![32000,44100,48000].includes(b.sampleRate)){const o=new OfflineAudioContext(b.numberOfChannels,Math.ceil(b.duration*44100),44100),s=o.createBufferSource();s.buffer=b;s.connect(o.destination);s.start();b=await o.startRendering()}
const c=Math.min(2,b.numberOfChannels),e=new Mp3Encoder(c,b.sampleRate,192),L=pcm(b.getChannelData(0)),R=c>1?pcm(b.getChannelData(1)):L,out:BlobPart[]=[]
for(let i=0;i<L.length;i+=1152){out.push(new Uint8Array(e.encodeBuffer(L.subarray(i,i+1152),R.subarray(i,i+1152))));if(i%1152000===0)await new Promise(r=>setTimeout(r))}
out.push(new Uint8Array(e.flush()));return new Blob(out,{type:'audio/mpeg'})}
