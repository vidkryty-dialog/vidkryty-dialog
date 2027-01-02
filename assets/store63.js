'use strict';
function dialogJournal(catalog){
 const key='od6.journal.v1',prefix='od6.material.',part='od6.parts.6.17',blank='0'.repeat(13);
 const items=new Map(catalog.map(x=>[x.n,x])),limit=2000000;
 const fail=code=>{throw new Error(code)};
 const assert=ok=>{if(!ok)fail('invalid')};
 const obj=(v,shape)=>{assert(v&&typeof v==='object'&&!Array.isArray(v));if(shape)assert(JSON.stringify(Object.keys(v).sort())===JSON.stringify(shape.split(' ').sort()))};
 const str=(s,n)=>typeof s==='string'&&s.length<=n;
 const validID=id=>typeof id==='string'&&/^[a-z0-9-]{8,60}$/.test(id);
 const date=t=>Number.isSafeInteger(t)&&t>0&&t<=8640000000000000;
 const rating=x=>{obj(x,'vote conf text');assert(['Y','N','U'].includes(x.vote)&&Number.isInteger(x.conf)&&x.conf>=0&&x.conf<=100&&str(x.text,1800))};
 function check(db){
  obj(db,'entries queue');obj(db.queue);
  assert(Array.isArray(db.entries));const seen=new Set();
  for(const e of db.entries){
   obj(e);assert(validID(e.id)&&!seen.has(e.id)&&date(e.time)&&items.has(e.n));seen.add(e.id);
   if(e.kind==='note'){obj(e,'id time kind n text');assert(str(e.text,3600)&&e.text.trim())}
   else{
    obj(e,'id time kind n before after access source');
    assert(e.kind==='run'&&e.source===items.get(e.n).id&&['only','full','missing','conflict'].includes(e.access));
    rating(e.before);rating(e.after)
   }
  }
  for(const [n,q] of Object.entries(db.queue)){
   assert(items.has(n));obj(q,'pin skip');assert(typeof q.pin==='boolean'&&(q.skip===''||validID(q.skip)))
  }
  return db
 }
 function load(){
  const s=localStorage.getItem(key);
  return s===null?{entries:[],queue:{}}:check(JSON.parse(s))
 }
 function encode(db){
  const s=JSON.stringify(check(db));if(new Blob([s]).size>limit)fail('fullStore');return s
 }
 function change(fn){
  const db=load();fn(db);
  if(db.entries.length||Object.keys(db.queue).length)localStorage.setItem(key,encode(db));
  else localStorage.removeItem(key);
  return db
 }
 function append(v){
  const time=Date.now(),id=time.toString(36)+'-'+Math.random().toString(36).slice(2,13);
  change(db=>db.entries.push({...v,time,id}));return id
 }
 function record(x,s,include){
  if(s.stage!==2)fail('invalid');
  const pack=r=>({vote:r.answer,conf:Number(r.confidence),text:include?r.notes:''});
  return append({kind:'run',n:x.n,source:x.id,before:pack(s.first),after:pack(s),access:s.access})
 }
 function remove(old){
  return change(db=>{
   const i=db.entries.findIndex(e=>e.id===old.id);
   if(i<0||JSON.stringify(db.entries[i])!==JSON.stringify(old))fail('changed');
   db.entries.splice(i,1);
   if(db.queue[old.n]?.skip===old.id)delete db.queue[old.n]
  })
 }
 function updateNote(old,text){
  return change(db=>{
   const e=db.entries.find(v=>v.id===old.id);
   if(!e||e.kind!=='note'||e.text!==old.text)fail('changed');
   e.text=text
  })
 }
 function latest(db){
  const map=new Map();
  for(const e of db.entries)if(e.kind==='run'&&(!map.has(e.n)||map.get(e.n).time<=e.time))map.set(e.n,e);
  return map
 }
 function reviews(db){
  const last=latest(db),rows=[];
  for(const [n,x] of items){
   const run=last.get(n),q=db.queue[n];let reason='';
   if(q?.pin)reason='manual';
   else if(run&&q?.skip!==run.id){
    if(run.access==='conflict'||run.access==='missing')reason=run.access;
    else if(run.after.vote!==x.key)reason='different'
   }
   if(reason)rows.push({n,reason,run})
  }
  return rows
 }
 function review(n,pin){
  return change(db=>{
   const run=latest(db).get(n);
   if(pin)db.queue[n]={pin:true,skip:''};
   else if(run)db.queue[n]={pin:false,skip:run.id};
   else delete db.queue[n]
  })
 }
 function snapshot(){
  const marks={};
  for(const n of items.keys()){
   let m=Number(localStorage.getItem(prefix+n))&3;
   if(m)marks[n]=m
  }
  const parts=localStorage.getItem(part)||blank;
  assert(/^[01]{13}$/.test(parts));
  return {format:'open-dialogue-learning-1',journal:load(),marks,parts}
 }
 function parse(raw){
  if(typeof raw!=='string'||new Blob([raw]).size>limit+50000)fail('invalid');
  let b;try{b=JSON.parse(raw)}catch{fail('invalid')}
  obj(b,'format journal marks parts');assert(b.format==='open-dialogue-learning-1');
  obj(b.marks);assert(typeof b.parts==='string'&&/^[01]{13}$/.test(b.parts));
  for(const [n,m] of Object.entries(b.marks))assert(items.has(n)&&[1,2,3].includes(m));
  encode(b.journal);return b
 }
 function combine(old,b){
  const merged=JSON.parse(JSON.stringify(old));
  const known=new Set(old.journal.entries.map(e=>e.id));
  for(const e of b.journal.entries)if(!known.has(e.id))merged.journal.entries.push(e);
  for(const [n,q] of Object.entries(b.journal.queue))if(!merged.journal.queue[n])merged.journal.queue[n]=q;
  for(const [n,m] of Object.entries(b.marks))merged.marks[n]=(merged.marks[n]||0)|m;
  merged.parts=Array.from(old.parts,(v,i)=>v==='1'||b.parts[i]==='1'?'1':'0').join('');
  encode(merged.journal);
  return merged
 }
 function plan(raw){
  const b=parse(raw),old=snapshot(),after=combine(old,b);
  return {raw,prior:JSON.stringify(old),after,added:after.journal.entries.length-old.journal.entries.length}
 }
 function commit(preview){
  const old=snapshot();if(JSON.stringify(old)!==preview.prior)fail('changed');
  const merged=combine(old,parse(preview.raw)),updates=[];
  if(JSON.stringify(old.journal)!==JSON.stringify(merged.journal))updates.push([key,encode(merged.journal)]);
  for(const [n,m] of Object.entries(merged.marks))if(old.marks[n]!==m)updates.push([prefix+n,String(m)]);
  if(merged.parts!==old.parts)updates.push([part,merged.parts]);
  const undo=[];
  try{
   for(const [k,v] of updates){
    const prev=localStorage.getItem(k);localStorage.setItem(k,v);undo.push([k,prev])
   }
  }catch(err){
   for(const [k,v] of undo.reverse())if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
   throw err
  }
 }
 return {load,append,record,remove,updateNote,reviews,review,snapshot,plan,commit,limit}
}
