(()=>{
'use strict';
const tag=document.currentScript,number=tag.dataset.number,base=tag.dataset.base;
const host=document.createElement('div');
host.id='odCourseBar';
tag.before(host);
const panel=host.attachShadow({mode:'open'});
panel.innerHTML=`<style>
:host{display:block;clear:both;color-scheme:light;padding:12px 8px;margin:14px auto 32px;max-width:900px;text-align:left}
aside{font:16px/1.45 system-ui,sans-serif;color:#f4fbfb;background:#113445;border-radius:17px;padding:clamp(14px,3vw,24px);overflow-wrap:anywhere}
header,div,footer{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
header,footer{justify-content:space-between}
header{margin-bottom:14px}footer{border-top:1px solid #537384;padding-top:12px;margin-top:14px}
span{color:#b5e4dc}a{color:#ffe1a6;display:flex;align-items:center;min-height:44px;text-decoration:underline}
button{padding:9px 14px;border:1px solid #87acae;border-radius:10px;background:#20475a;color:white;cursor:pointer;font:inherit;min-height:44px;max-width:100%;overflow-wrap:anywhere}
button[aria-pressed=true]{background:#b8f0dc;color:#063b35}
:focus-visible{outline:3px solid #ffd184;outline-offset:3px}small{display:block;margin-top:10px;color:#dbeae9}small[hidden],a[hidden]{display:none}
@media print{:host{display:none}}
</style><aside><header><strong></strong><span role="status"></span></header><div><button type="button"></button><button type="button"></button></div><small hidden></small><footer><a></a><a></a></footer></aside>`;
const q=s=>panel.querySelector(s),[done,star]=panel.querySelectorAll('button'),[home,next]=panel.querySelectorAll('a');
let limited=false;
const key='od6.material.'+number;
function read(){try{return Number(localStorage.getItem(key))&3}catch{limited=true;return 0}}
let bits=read();
function render(){
 const code=document.documentElement.lang.slice(0,2),i=Math.max(0,['uk','ru','en'].indexOf(code)),t=s=>s.split('|')[i];
 q('strong').textContent=t('Матеріал|Материал|Material')+' '+number;
 q('span').textContent=bits&1?t('✓ Опрацьовано|✓ Пройдено|✓ Completed'):t('Без позначки|Без отметки|Not marked');
 done.textContent=bits&1?t('Зняти позначку|Снять отметку|Mark incomplete'):t('Позначити як опрацьоване|Отметить как пройденное|Mark complete');
 star.textContent=bits&2?t('★ Вилучити із закладок|★ Удалить из закладок|★ Remove bookmark'):t('☆ У закладки|☆ В закладки|☆ Bookmark');
 done.setAttribute('aria-pressed',String(!!(bits&1)));star.setAttribute('aria-pressed',String(!!(bits&2)));
 home.href=base+'index.html#'+['uk','ru','en'][i];
 home.textContent=t('← Мій каталог|← Мой каталог|← My catalogue');
 next.hidden=!tag.dataset.next;
 if(!next.hidden){next.href=base+JSON.parse(tag.dataset.paths)[i];next.textContent=t('Далі|Далее|Next')+' · '+tag.dataset.next+' →'}
 q('small').hidden=!limited&&location.protocol!=='file:';
 q('small').textContent=limited?t('Сховище недоступне. Позначки діють лише на цій сторінці.|Хранилище недоступно. Отметки действуют только на этой странице.|Storage unavailable. Marks only apply on this page.'):t('Для спільних позначок на всіх сторінках відкрийте сайт через HTTPS.|Для общих отметок на всех страницах откройте сайт по HTTPS.|Use the HTTPS site to share marks across pages.');
}
function toggle(bit){
 if(!limited)bits=read();
 bits^=bit;
 try{if(bits)localStorage.setItem(key,String(bits));else localStorage.removeItem(key);limited=false}catch{limited=true}
 render();
}
done.onclick=()=>toggle(1);star.onclick=()=>toggle(2);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
function refresh(){if(!limited)bits=read();render()}
window.addEventListener('pageshow',refresh);
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh()});
render()
})();
