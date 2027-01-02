(()=>{
 const boxes=Array.from(document.querySelectorAll('.odScroll'));
 function measure(box){
  const wide=box.scrollWidth>box.clientWidth+1 && box.clientWidth>0;
  box.previousElementSibling.hidden=!wide;
  if(wide){box.tabIndex=0;box.setAttribute('role','region');box.setAttribute('aria-label',box.dataset.label)}
  else for(const k of ['tabindex','role','aria-label'])box.removeAttribute(k)
 }
 const refresh=()=>boxes.forEach(measure);
 if('ResizeObserver' in window){
  const watch=new ResizeObserver(records=>records.forEach(e=>measure(e.target)));
  boxes.forEach(box=>watch.observe(box))
 }else{
  window.addEventListener('resize',refresh);window.addEventListener('hashchange',refresh);
  document.addEventListener('toggle',refresh,true)
 }
 window.addEventListener('pageshow',refresh);refresh()
})();
