/* Adaptador: oferece a mesma interface de banco usada pelo portal (doc/collection/onSnapshot),
   gravando na tabela "docs" do Supabase, com atualização em tempo real. */
const CFG=window.FROTA_CONFIG||{};
const sb=(CFG.url&&window.supabase)?window.supabase.createClient(CFG.url,CFG.anonKey):null;
const collOf=p=>p.split("/").slice(0,-1).join("/");
const lastSeg=p=>p.split("/").pop();
const snapDoc=(path,row)=>({id:lastSeg(path),exists:!!row,data:()=>row?.data,metadata:{fromCache:false,hasPendingWrites:false}});
const listeners={coll:new Map(),doc:new Map()};let channel=null;
function ensureChannel(){if(channel||!sb)return;channel=sb.channel("docs-all").on("postgres_changes",{event:"*",schema:"public",table:"docs"},ev=>{const row=ev.new&&ev.new.path?ev.new:ev.old;if(!row?.path)return;const coll=row.coll||collOf(row.path);
  for(const f of listeners.coll.get(coll)||[])f.refresh(ev);for(const f of listeners.doc.get(row.path)||[])f.refresh(ev)}).subscribe()}
function add(map,k,v){if(!map.has(k))map.set(k,new Set());map.get(k).add(v);return()=>map.get(k).delete(v)}
const fail=e=>{const err=new Error(e?.message||"erro");err.code=/row-level|permission|violates/i.test(e?.message||"")?"invalid_argument":"unavailable";return err};
function docRef(path){return{id:lastSeg(path),path,
 async get(){const{data,error}=await sb.from("docs").select("data").eq("path",path).maybeSingle();if(error)throw fail(error);return snapDoc(path,data)},
 async set(data){const{error}=await sb.from("docs").upsert({path,coll:collOf(path),data,updated_at:new Date().toISOString()});if(error)throw fail(error)},
 async update(data){const cur=await this.get();await this.set({...(cur.data()||{}),...data})},
 async delete(){const{error}=await sb.from("docs").delete().eq("path",path);if(error)throw fail(error)},
 onSnapshot(next,err){ensureChannel();let row=null;const load=async()=>{const{data,error}=await sb.from("docs").select("data").eq("path",path).maybeSingle();if(error){err&&err(fail(error));return}row=data;next(snapDoc(path,row))};
  const l={refresh:ev=>{if(ev.eventType==="DELETE")row=null;else row={data:ev.new.data};next(snapDoc(path,row))}};load();return add(listeners.doc,path,l)},
 collection(sub){return collRef(path+"/"+sub)}}}
function collRef(coll){return{path:coll,doc:id=>docRef(coll+"/"+(id||crypto.randomUUID())),
 async add(data){const r=docRef(coll+"/"+crypto.randomUUID());await r.set(data);return r},
 async get(){const rows=await fetchColl(coll);return qsnap(rows)},
 onSnapshot(next,err){ensureChannel();let rows=new Map();const emit=()=>next(qsnap([...rows.values()]));
  (async()=>{try{for(const r of await fetchColl(coll))rows.set(r.path,r);emit()}catch(e){err&&err(fail(e))}})();
  const l={refresh:ev=>{const r=ev.new&&ev.new.path?ev.new:null;if(ev.eventType==="DELETE")rows.delete(ev.old.path);else if(r)rows.set(r.path,{path:r.path,data:r.data});emit()}};return add(listeners.coll,coll,l)}}}
/* dados pesados (frota, linhas, pontos, posições) vêm da cópia estática do site (CDN, comprimida),
   desde que seja a mesma versão do banco; senão, do banco */
const STATIC_COLLS=["fleet","lines","stops","live"];
async function fetchStatic(coll){const base="data/"+coll,same=(a,b)=>a&&b&&a.importedAt===b.importedAt&&a.chunks===b.chunks&&a.count===b.count;
 const[dbm,stm]=await Promise.all([sb.from("docs").select("path,data").eq("path",coll+"/meta").maybeSingle().then(r=>{if(r.error)throw r.error;return r.data}),fetch(base+"_meta.json").then(r=>r.ok?r.json():null).catch(()=>null)]);
 if(!dbm||!same(dbm.data,stm))throw new Error("cópia estática desatualizada: "+coll);
 const parts=await Promise.all(Array.from({length:dbm.data.chunks},(_,i)=>fetch(`${base}_c${i}.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()})));
 return[dbm,...parts.map((d,i)=>({path:`${coll}/c${i}`,data:d}))]}
async function fetchColl(coll){if(STATIC_COLLS.includes(coll)){try{return await fetchStatic(coll)}catch(e){console.warn(e.message||e)}}const out=[];for(let from=0;;from+=1000){const{data,error}=await sb.from("docs").select("path,data").eq("coll",coll).order("path").range(from,from+999);if(error)throw error;out.push(...data);if(data.length<1000)break}return out}
const qsnap=rows=>{const docs=rows.sort((a,b)=>a.path.localeCompare(b.path)).map(r=>snapDoc(r.path,r));return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false}}};
const DB=sb?{doc:docRef,collection:collRef}:null;
const USER=sb?{async id(){const{data}=await sb.auth.getSession();return data.session?.user?.id||null},
 async canEdit(){const{data}=await sb.rpc("is_admin");return !!data},async can(){const{data}=await sb.auth.getSession();return !!data.session},async isOwner(){return this.canEdit()},
 async profiles(){return{}},async email(){const{data}=await sb.auth.getSession();return data.session?.user?.email||""}}:null;
const ASSETS=sb?{async upload(file){const{data:s}=await sb.auth.getSession();const uid=s.session?.user?.id;if(!uid)throw new Error("Entre para enviar fotos.");const name=`${uid}/${crypto.randomUUID()}.jpg`;const{error}=await sb.storage.from("fotos").upload(name,file,{contentType:file.type||"image/jpeg"});if(error)throw error;return{id:name,url:sb.storage.from("fotos").getPublicUrl(name).data.publicUrl}},
 async delete(id){await sb.storage.from("fotos").remove([id])},url:id=>sb.storage.from("fotos").getPublicUrl(id).data.publicUrl}:null;
window.claudeShim={use:async n=>({db:DB,user:USER,assets:ASSETS}[n]??null),sb};
