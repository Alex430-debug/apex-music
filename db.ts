export type Track={id:string;title:string;artist:string;blob:Blob;duration:number;fav:boolean;pic?:Blob;source?:string}
export type Playlist={id:string;name:string;ids:string[]}
const open=()=>new Promise<IDBDatabase>((ok,no)=>{const r=indexedDB.open('apex',1)
r.onupgradeneeded=()=>{r.result.createObjectStore('tracks',{keyPath:'id'});r.result.createObjectStore('lists',{keyPath:'id'})}
r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function run<T>(s:string,m:IDBTransactionMode,f:(o:IDBObjectStore)=>IDBRequest):Promise<T>{const d=await open()
return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>{d.close();ok(q.result)};t.onabort=()=>{d.close();no(t.error)}})}
export const all=<T,>(s:string)=>run<T[]>(s,'readonly',o=>o.getAll())
export const put=(s:string,v:object)=>run(s,'readwrite',o=>o.put(v))
export const del=(s:string,id:string)=>run(s,'readwrite',o=>o.delete(id))
export async function addTrack(blob:Blob,title:string,artist='Unknown artist',source?:string){
const url=URL.createObjectURL(blob)
const duration=await new Promise<number>(ok=>{const a=new Audio();a.preload='metadata';a.onloadedmetadata=()=>ok(a.duration||0);a.onerror=()=>ok(-1);setTimeout(()=>ok(0),5000);a.src=url})
URL.revokeObjectURL(url)
if(duration<0)throw Error(`${title}: this browser cannot play that format`)
await put('tracks',{id:crypto.randomUUID(),title,artist,blob,duration,fav:false,source})}
