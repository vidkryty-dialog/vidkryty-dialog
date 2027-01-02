(()=>{
'use strict';
const el=id=>document.getElementById(id), {copy,items}=JSON.parse(el('content').textContent);
const book=dialogJournal(items);
const languages=['uk','ru','en'],votes=[...document.querySelectorAll('[name="vote"]')];
const reviews=['only','full','missing','conflict'];
const langFromHash=()=>languages.indexOf(location.hash.slice(1));
let lang=langFromHash(),index=items.findIndex(x=>x.n===new URLSearchParams(location.search).get('lesson'));
if(index<0)index=items.findIndex(x=>x.n==='5.1');
if(lang<0)try{lang=Number(localStorage.getItem('od09lang'))}catch{}
if(!languages[lang])lang=0;
const blanks=()=>({stage:0,first:null,answer:'',confidence:'',notes:'',access:''});
const states=items.map(blanks),undo=new Map();
const t=k=>copy[k][lang], text=(id,v)=>el(id).textContent=v;
const selected=()=>states[index], item=()=>items[index];
const snap=s=>({answer:s.answer,confidence:s.confidence,notes:s.notes});
const ready=s=>!!(s.answer&&s.confidence!==''&&(!s.stage||reviews.includes(s.access)));
const active=s=>!!(s.stage||s.answer||s.notes||s.confidence);
function options(node,rows,value){
 node.replaceChildren();
 for(const [id,label] of rows){
  const o=document.createElement('option');o.value=id;o.textContent=label;node.append(o)
 }
 node.value=value
}
function path(){
 const u=new URL(location.href);
 u.searchParams.set('lesson',item().n);u.hash=languages[lang];
 try{history.replaceState(null,'',u.href)}catch{}
}
function refresh(){
 const s=selected();
 el('go').disabled=!ready(s);
 text('hint',ready(s)?'':[(!s.answer||s.confidence==='')?t('pending'):'',s.stage&&!s.access?t('pending2'):''].filter(Boolean).join(' '));
 el('flag').hidden=s.access!=='conflict';
 el('reset').disabled=!active(s);el('undo').hidden=!undo.has(index);
}
function changed(){undo.delete(index);refresh()}
function card(type,r){
 const box=document.createElement('div');box.className='score';
 const title=document.createElement('b');title.textContent=t(type)+' · '+t(r.answer)+' · '+r.confidence+'%';
 const gauge=document.createElement('div');gauge.className='rail';
 const fill=document.createElement('i');fill.style.width=r.confidence+'%';gauge.append(fill);box.append(title,gauge);
 if(r.notes.trim()){const note=document.createElement('p');note.textContent=r.notes;box.append(note)}
 return box
}
function result(s,x){
 text('verdict',t('key')+' · '+t(x.key));
 text('outcome',t(s.answer===x.key?'match':'differ'));
 text('reason',x.reason[lang]);
 el('comparison').replaceChildren(card('before',s.first),card('after',s));
 const d=Number(s.confidence)-Number(s.first.confidence);
 text('change',t('delta')+' · '+(d>0?'+':'')+d+' '+t('unit'));
 text('checked',t(s.access));el('warning').hidden=s.access!=='conflict'
}
function report(){
 const s=selected(),x=item(),i=lang;
 if(s.stage!==2)return '';
 const lines=(k,r)=>[t(k)+' · '+t(r.answer)+' · '+r.confidence+'%',r.notes.trim()].filter(Boolean).join('\n');
 return [t('lab')+' · 6.3.0',x.n+' · '+x.name[i],t('claim')+'\n'+x.claim[i],lines('before',s.first),t('source')+' · '+x.id+' · '+x.title[i],x.note[i],x.url,t(s.access),s.access==='conflict'?t('flag'):'',lines('after',s),el('change').textContent,el('verdict').textContent,el('reason').textContent,t('scope'),t('limit')].filter(Boolean).join('\n\n')
}
function render(target){
 const s=selected(),x=item(),l=languages[lang],stage=s.stage;
 document.documentElement.lang=l;document.title=x.n+' · '+t('lab');
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 languages.forEach(code=>el(code).setAttribute('aria-pressed',String(code===l)));
 el('journal').href=el('daily').href='journal.html?lesson='+x.n+'#'+l;
 el('file').hidden=location.protocol!=='file:';
 el('include').checked=!!s.included;el('include').disabled=el('keep').disabled=!!s.saved;
 text('saveMsg',s.saved?t('stored'):'');
 el('home').href='index.html#'+l;el('guide').href='methodology.html#'+l;
 el('lesson').href=x.href[lang];el('original').href=x.url;el('registry').href='source-registry-v4.html#'+l+'-'+x.id;
 options(el('pick'),items.map((e,k)=>[String(k),e.n+' · '+e.name[lang]]),String(index));
 el('prev').disabled=index===0;el('next').disabled=index===items.length-1;
 text('count',(index+1)+' / '+items.length);
 document.querySelectorAll('#steps li').forEach((li,i)=>{
  li.className=i===stage?'now':i<stage?'past':'';
  if(i===stage)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')
 });
 text('claim',x.claim[lang]);text('context',x.n+' · '+x.name[lang]+' — '+x.id+' · '+x.title[lang]);text('locked',s.first?t('before')+' · '+t(s.first.answer)+' · '+s.first.confidence+'%':'');el('evidence').hidden=!stage;
 text('source',t('source')+' · '+x.id);text('citation',x.title[lang]);text('abstract',x.note[lang]);text('prompt',x.question[lang]);
 el('answer').hidden=stage===2;el('readbox').hidden=stage!==1;
 el('result').hidden=stage!==2;
 text('question',t(stage?'second':'first'));text('noteLabel',t(stage?'why':'initial'));
 text('go',t(stage?'compare':'lock'));
 options(el('access'),[['',t('choose')],...reviews.map(k=>[k,t(k)])],s.access);
 options(el('conf'),[['',t('choose')],...Array.from({length:11},(_,i)=>[String(i*10),i*10+'%'])],s.confidence);
 votes.forEach(r=>r.checked=r.value===s.answer);
 el('notes').value=s.notes;
 if(stage===2)result(s,x);
 refresh();el('app').hidden=false;
 if(target){el(target).focus({preventScroll:true});el(target).scrollIntoView({block:'start'})}
}
function visit(i){
 if(!Number.isInteger(i)||i<0||i>=items.length)return;
 index=i;path();render('claim')
}
el('pick').onchange=e=>visit(Number(e.target.value));
el('prev').onclick=()=>visit(index-1);el('next').onclick=()=>visit(index+1);
languages.forEach((code,i)=>el(code).onclick=()=>{
 lang=i;try{localStorage.setItem('od09lang',String(lang))}catch{}
 path();render()
});
window.addEventListener('hashchange',()=>{if(langFromHash()>=0){lang=langFromHash();render()}});
votes.forEach(r=>r.onchange=()=>{if(r.checked){selected().answer=r.value;changed()}});
el('conf').onchange=e=>{selected().confidence=e.target.value;changed()};
el('access').onchange=e=>{selected().access=e.target.value;changed()};
el('notes').oninput=e=>{selected().notes=e.target.value;changed()};
el('go').onclick=()=>{
 const s=selected();if(s.stage===2||!ready(s))return;
 if(s.stage===0){states[index]={...blanks(),stage:1,first:snap(s)};render('citation')}
 else{s.stage=2;render('verdict')}
};
el('reset').onclick=()=>{if(!active(selected()))return;undo.set(index,selected());states[index]=blanks();render('claim')};
el('undo').onclick=()=>{if(undo.has(index)){states[index]=undo.get(index);undo.delete(index);render('claim')}};
el('keep').onclick=()=>{
 const s=selected();if(s.stage!==2||s.saved)return;
 try{
  s.included=el('include').checked;
  s.saved=book.record(item(),s,s.included);
  el('include').disabled=el('keep').disabled=true;text('saveMsg',t('stored'))
 }catch(e){text('saveMsg',t(e.message==='fullStore'||e.name==='QuotaExceededError'?'fullStore':'fail'))}
};
el('save').onclick=()=>{
 if(selected().stage!==2)return;
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\uFEFF',report()],{type:'text/plain;charset=utf-8'}));
 a.href=url;a.download='dialog-'+item().n+'-'+languages[lang]+'.txt';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
};
render();
})();
