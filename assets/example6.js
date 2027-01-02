(()=>{
 const id=new URLSearchParams(location.search).get('example');
 if(!id||!/^S[0-9]{3}$/.test(id))return;
 const cards=Array.from(document.querySelectorAll('.odProof')).filter(x=>x.dataset.record===id);
 if(!cards.length)return;
 const first=()=>{
   const card=cards.find(e=>e.lang===document.documentElement.lang);
   if(!card)return;
   card.open=true;
   card.querySelector('summary').focus({preventScroll:true});
   card.scrollIntoView({block:'start'});
 };
 if(document.readyState==='complete')first();else window.addEventListener('load',first,{once:true});
 cards.forEach(c=>c.addEventListener('toggle',()=>cards.forEach(a=>{if(a.open!==c.open)a.open=c.open})));
})();
