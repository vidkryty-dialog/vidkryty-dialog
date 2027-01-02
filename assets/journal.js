(()=>{
'use strict';
const $=id=>document.getElementById(id),{copy,items}=JSON.parse($('content').textContent);
const book=dialogJournal(items),langs=['uk','ru','en'],catalog=new Map(items.map(x=>[x.n,x]));
let lang=langs.indexOf(location.hash.slice(1)),current=catalog.get(new URLSearchParams(location.search).get('lesson'))||items[0];
if(!new URLSearchParams(location.search).has('lesson'))try{
 const marks=book.snapshot().marks;current=items.find(x=>!(marks[x.n]&1))||current
}catch{}
if(lang<0)try{lang=Number(localStorage.getItem('od09lang'))}catch{}
if(!Number.isInteger(lang)||!langs[lang])lang=0;
const t=k=>copy[k][lang],title=x=>x.n+' · '+x.name[lang],put=(id,s)=>$(id).textContent=s;
const node=(tag,s='',cls='')=>{const a=document.createElement(tag);a.textContent=s;a.className=cls;return a};
const btn=(k,fn)=>{const a=node('button',t(k));a.onclick=fn;return a};
const link=(text,href)=>{const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener';return a};
const practice=x=>'judgment-lab.html?lesson='+x.n+'#'+langs[lang];
const count=(b,bit)=>Object.values(b.marks).filter(m=>m&bit).length;
let preview=null,limit=12,version=0;
const drafts=new Map();
function error(e,place='problem'){
 const label=['invalid','changed','fullStore'].includes(e.message)?e.message:e.name==='QuotaExceededError'?'fullStore':'fail';
 put(place,t(label));if(place==='problem')$(place).scrollIntoView({block:'center'})
}
function act(fn){
 try{put('problem','');put('status','');fn();draw()}catch(e){error(e)}
}
function select(){
 $('map64').textContent='Тематична карта|Тематическая карта|Topic map'.split('|')[lang];
 $('map64').href='topics.html?lesson='+current.n+'#'+langs[lang];
 $('pick').value=current.n;$('lesson').href=current.href[lang];$('lab').href=practice(current);
 const u=new URL(location.href);u.searchParams.set('lesson',current.n);u.hash=langs[lang];
 try{history.replaceState(null,'',u.href)}catch{}
}
function links(x){
 const box=node('div','','links');box.append(link(t('lesson'),x.href[lang]),link(t('practice'),practice(x)));return box
}
function historyRow(e){
 const x=catalog.get(e.n),row=node('article'),buttons=links(x);
 row.append(node('small',new Date(e.time).toLocaleString(langs[lang])+' · '+(e.kind==='run'?e.source:t('note'))),node('h3',title(x)));
 if(e.kind==='run'){
  row.append(node('p',x.claim[lang]));
  for(const k of ['before','after']){
   const r=e[k],panel=node('div','','score');panel.append(node('b',t(k)+' · '+t(r.vote)+' · '+r.conf+'%'));
   if(r.text)panel.append(node('p',r.text));row.append(panel)
  }
  row.append(node('p',t(e.access)),node('p',t('key')+' · '+t(x.key),'sub'))
 }else if(drafts.has(e.id)){
  const memo=node('textarea');memo.value=drafts.get(e.id).text;memo.maxLength=3600;memo.rows=4;memo.setAttribute('aria-label',t('note'));
  const save=btn('add',()=>act(()=>{book.updateNote(drafts.get(e.id).old,memo.value.trim());drafts.delete(e.id)}));
  memo.oninput=()=>{drafts.get(e.id).text=memo.value;save.disabled=!memo.value.trim()};memo.oninput();
  row.append(memo);buttons.append(save,btn('cancel',()=>{drafts.delete(e.id);draw()}))
 }else{
  row.append(node('p',e.text,'hint'));
  buttons.append(btn('edit',()=>{drafts.set(e.id,{old:e,text:e.text});draw()}))
 }
 buttons.append(btn('delete',()=>{if(confirm(t('confirm')))act(()=>{book.remove(e);drafts.delete(e.id)})}));
 row.append(buttons);return row
}
function draw(){
 try{
 const b=book.snapshot(),db=b.journal,done=count(b,1),list=book.reviews(db);
 $('stats').replaceChildren();
 for(const [k,v] of [['done',done+' / '+items.length],['stars',count(b,2)],['runs',db.entries.filter(e=>e.kind==='run').length]]){
  const part=node('div');part.append(node('strong',String(v)),node('span',t(k)));$('stats').append(part)
 }
 $('fill').style.width=done/items.length*100+'%';
 const next=items.find(x=>!(b.marks[x.n]&1));
 $('start').replaceChildren(next?link(t('start')+' · '+title(next),next.href[lang]):node('b',t('complete')));
 $('pin').disabled=!!db.queue[current.n]?.pin;
 $('queue').replaceChildren();
 if(!list.length)$('queue').append(node('p',t('empty'),'hint'));
 for(const r of list){
  const x=catalog.get(r.n),row=node('article'),controls=links(x);
  controls.append(btn('dismiss',()=>act(()=>book.review(x.n,false))));
  row.append(node('small',t(r.reason)),node('h3',title(x)),controls);$('queue').append(row)
 }
 const rows=db.entries.filter(e=>!$('filter').checked||e.n===current.n).reverse().sort((a,b)=>b.time-a.time);
 $('entries').replaceChildren(...rows.slice(0,limit).map(historyRow));$('more').hidden=limit>=rows.length;
 if(!rows.length)$('entries').append(node('p',t('empty'),'hint'));
 $('preview').hidden=!preview;
 if(preview){
  const a=preview.after;
  put('counts',t('preview')+' · '+preview.added+' / '+t('total')+' — '+t('done')+' '+count(a,1)+', '+t('stars')+' '+count(a,2)+', '+t('review')+' '+book.reviews(a.journal).length)
 }
 $('app').hidden=false;put('problem','')
 }catch(e){error(e)}
}
function render(){
 document.documentElement.lang=langs[lang];document.title=t('journal')+' · '+t('legend');
 document.querySelectorAll('[data-t]').forEach(a=>a.textContent=t(a.dataset.t));
 langs.forEach((l,i)=>$(l).setAttribute('aria-pressed',String(i===lang)));
 $('home').href='index.html#'+langs[lang];$('file').hidden=location.protocol!=='file:';
 $('pick').replaceChildren(...items.map(x=>{const a=node('option',title(x));a.value=x.n;return a}));
 put('status','');put('response','');select();draw()
}
for(const section of ['review','history','backup']){
 const anchor=$('to-'+section);
 anchor.onclick=e=>{e.preventDefault();$(section).focus({preventScroll:true});$(section).scrollIntoView({block:'start'})}
}
langs.forEach((l,i)=>$(l).onclick=()=>{lang=i;try{localStorage.setItem('od09lang',String(i))}catch{}render()});
$('memo').oninput=()=>{$('add').disabled=!$('memo').value.trim();put('status','')};
$('memo').oninput();
$('pick').onchange=()=>{
 if($('memo').value.trim()&&!confirm(t('discard'))){$('pick').value=current.n;return}
 current=catalog.get($('pick').value);$('memo').value='';$('memo').oninput();limit=12;select();draw()
};
$('add').onclick=()=>act(()=>{
 if(!$('memo').value.trim())return;
 book.append({kind:'note',n:current.n,text:$('memo').value.trim()});
 $('memo').value='';$('memo').oninput();put('status',t('added'))
});
$('pin').onclick=()=>act(()=>{book.review(current.n,true);put('status',t('manual')+' · '+current.n)});
$('filter').onchange=()=>{limit=12;draw()};$('more').onclick=()=>{limit+=12;draw()};
$('download').onclick=()=>{
 try{
  const raw=JSON.stringify(book.snapshot());book.plan(raw);
  const a=node('a'),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  a.href=url;a.download='open-dialogue-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);put('response','')
 }catch(e){error(e,'response')}
};
function clear(){version++;preview=null;$('preview').hidden=true;$('upload').value='';put('response','')}
$('cancel').onclick=clear;
$('upload').onchange=async()=>{
 const file=$('upload').files[0];clear();const token=version;
 if(!file)return;
 try{
  if(file.size>book.limit+50000)throw Error('invalid');
  const raw=await file.text();if(token!==version)return;
  preview=book.plan(raw);draw()
 }catch(e){if(token===version)error(e,'response')}
};
$('apply').onclick=()=>{
 if(!preview)return;
 try{book.commit(preview);clear();draw();put('response',t('merged'))}catch(e){clear();error(e,'response')}
};
window.addEventListener('storage',draw);window.addEventListener('pageshow',draw);render()
})();
