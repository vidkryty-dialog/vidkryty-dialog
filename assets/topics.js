(()=>{
'use strict';
const $=id=>document.getElementById(id),{items,paths,copy}=JSON.parse($('content').textContent);
const langs=['uk','ru','en'],catalog=new Map(items.map(x=>[x.n,x]));
const t=k=>copy[k][lang],title=n=>n+' · '+catalog.get(n).name[lang],sec=n=>n.split('.')[0];
const text=(id,v)=>$(id).textContent=v;
function node(tag,v=''){const e=document.createElement(tag);e.textContent=v;return e}
function button(v,fn){const b=node('button',v);b.onclick=fn;return b}
function options(id,rows,val){
 $(id).replaceChildren(...rows.map(([value,label])=>{const o=node('option',label);o.value=value;return o}));$(id).value=val
}
let lang=0,path,lesson,filter='',marks=new Set(),limited=false;
function read(){
 marks.clear();limited=location.protocol==='file:';
 if(!limited)try{
  for(const {n} of items)if(Number(localStorage.getItem('od6.material.'+n))&1)marks.add(n)
 }catch{marks.clear();limited=true}
}
function first(p){return p.ns.find(n=>!marks.has(n))||p.ns[0]}
function load(){
 const params=new URLSearchParams(location.search);
 lang=langs.indexOf(location.hash.slice(1));
 if(lang<0)try{lang=Number(localStorage.getItem('od09lang'))}catch{}
 if(!Number.isInteger(lang)||!langs[lang])lang=0;
 read();lesson=params.get('lesson');
 path=paths.find(p=>p.id===params.get('route'))||paths.find(p=>p.ns.includes(lesson))||paths[0];
 if(!path.ns.includes(lesson))lesson=first(path);
 render()
}
function routeURL(n){
 const [file,hash]=catalog.get(n).href[lang].split('#');
 return file+'?route='+path.id+(hash?'#'+hash:'')
}
function url(){
 const u=new URL(location.href);
 u.searchParams.set('route',path.id);u.searchParams.set('lesson',lesson);u.hash=langs[lang];
 try{history.replaceState(null,'',u.href)}catch{}
}
function focus(id){$(id).focus({preventScroll:true});$(id).scrollIntoView({block:'start'})}
function go(p,n,scroll){
 path=p;lesson=n||first(p);$('outline').open=false;render();if(scroll)focus('title')
}
function code(p){return String(paths.indexOf(p)+1).padStart(2,'0')}
function progress(p){return limited?'':t('done')+' '+p.ns.filter(n=>marks.has(n)).length+' / '+p.ns.length}
function gallery(){
 const box=$('gallery');box.replaceChildren();
 for(const p of paths){
  const sections=[...new Set(p.ns.map(sec))];
  if(filter&&!sections.includes(filter))continue;
  const b=button('',()=>go(p,null,true)),line=node('span');
  b.setAttribute('aria-current',String(p===path));
  for(const n of sections)line.append(node('b',t('sec'+n)));
  b.append(node('small',t('route')+' '+code(p)+(limited?'':'   ·   '+progress(p))),node('strong',p.title[lang]),line);
  box.append(b)
 }
}
const stops=new Map();
function select(n){
 lesson=n;url();$('find').value=n;
 for(const [k,b] of stops)b.setAttribute('aria-pressed',String(n===k));
 const pos=path.ns.indexOf(n);
 text('section',(pos+1)+' / '+path.ns.length+' · '+t('sec'+sec(n))+(marks.has(n)?'   ✓ '+t('done'):''));
 text('name',title(n));$('open').href=routeURL(n);
 $('prev').disabled=pos===0;$('next').disabled=pos===path.ns.length-1;
 $('note').href=$('journal').href='journal.html?lesson='+n+'#'+langs[lang];text('note',t('write')+' · '+n);
 const other=paths.filter(p=>p!==path&&p.ns.includes(n));
 const exits=$('exits');exits.replaceChildren();
 if(other.length){
  exits.append(node('p',t('cross')));
  for(const p of other)exits.append(button(code(p)+' · '+p.title[lang],()=>go(p,n,true)))
 }
}
function draw(){
 text('code',t('route')+' '+code(path));text('progress',progress(path));$('limit').hidden=!limited;
 text('title',path.title[lang]);text('task',path.task[lang]);
 $('tracks').replaceChildren();stops.clear();
 path.stages.forEach((group,i)=>{
  const stage=node('div'),line=node('div');stage.className='stage';line.className='stops';
  stage.append(node('strong','0'+(i+1)+' · '+t(['context','analysis','check64'][i])));
  for(const n of group){
   const done=marks.has(n),b=button((done?'✓ ':'')+n,()=>select(n));
   b.title=title(n);b.setAttribute('aria-label',title(n)+(done?' · '+t('done'):''));
   line.append(b);stops.set(n,b)
  }
  stage.append(line);$('tracks').append(stage)
 });
 $('list').replaceChildren(...path.ns.map(n=>{
  const li=node('li'),a=node('a',(marks.has(n)?'✓ ':'')+title(n));a.href=routeURL(n);li.append(a);return li
 }));
 const resume=path.ns.find(n=>!marks.has(n));
 $('resume').hidden=limited||!resume;if(resume)text('resume',t('continue')+' · '+resume);
 select(lesson);gallery()
}
function render(){
 document.documentElement.lang=langs[lang];document.title=path.title[lang]+' · '+t('map');
 document.querySelectorAll('[data-t]').forEach(a=>a.textContent=t(a.dataset.t));
 langs.forEach((l,i)=>$(l).setAttribute('aria-pressed',String(i===lang)));
 $('home').href='index.html#'+langs[lang];
 options('routes',paths.map(p=>[p.id,code(p)+' · '+p.title[lang]]),path.id);
 options('find',items.map(x=>[x.n,title(x.n)]),lesson);
 options('filter',[['',t('any')],...Array.from({length:10},(_,i)=>[String(i+1),(i+1)+' · '+t('sec'+(i+1))])],filter);
 draw();$('app').hidden=false
}
$('routes').onchange=()=>go(paths.find(p=>p.id===$('routes').value));
$('find').onchange=()=>{const n=$('find').value;go(path.ns.includes(n)?path:paths.find(p=>p.ns.includes(n)),n)};
$('filter').onchange=()=>{filter=$('filter').value;gallery()};
$('overview').onclick=e=>{e.preventDefault();focus('heading')};
$('prev').onclick=()=>{if(!$('prev').disabled)select(path.ns[path.ns.indexOf(lesson)-1])};
$('next').onclick=()=>{if(!$('next').disabled)select(path.ns[path.ns.indexOf(lesson)+1])};
$('resume').onclick=()=>go(path,first(path),true);
langs.forEach((l,i)=>$(l).onclick=()=>{lang=i;try{localStorage.setItem('od09lang',String(i))}catch{}render()});
window.addEventListener('hashchange',load);
window.addEventListener('pageshow',()=>{read();draw()});
window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith('od6.material.')){read();draw()}});
load()
})();
