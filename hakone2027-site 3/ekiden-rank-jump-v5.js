/* Jump directly to the existing rank tables without changing the selected year or section. */
(() => {
'use strict';
const app=document.getElementById('app');
if(!app)return;
const configs=[
 {route:'history',page:'#hakone-overall-result',overall:'#hakone-overall-heading',section:'#hakoneDetailedHistory .section-results',sectionFallback:'#hakoneDetailedHistory'},
 {route:'izumo',page:'#race-page-izumo',overall:'#race-result-izumo > .table-wrap',section:'[data-three-sections="izumo"] > .page-header'},
 {route:'zennihon',page:'#race-page-zennihon',overall:'#race-result-zennihon > .table-wrap',section:'[data-three-sections="zennihon"] > .page-header'},
 {route:'newyear',page:'#race-page-newyear',overall:'#race-result-newyear > .table-wrap',section:'#race-result-newyear > section.data-card'},
 {route:'highschool',page:'.highschool-page',overall:'.hs-overall',section:'.hs-section-results'},
 {route:'qualifier',page:'.qualifier-page',overall:'.qualifier-team-table'}
];
function current(){return configs.find(c=>app.querySelector(c.page));}
function target(c,kind){
 const t=app.querySelector(c[kind]||'[data-ev5-never]')||(kind==='section'&&c.sectionFallback?app.querySelector(c.sectionFallback):null);
 return t;
}
function addAnchor(t,kind){
 if(!t)return '';
 if(!t.id)t.id='ev5-rank-'+kind;
 t.classList.add('ev5-rank-target');
 return t.id;
}
function sync(){
 const c=current();if(!c)return;
 const page=app.querySelector(c.page).closest('.page')||app.querySelector(c.page);
 const header=page.querySelector('.page-header');if(!header)return;
 let bar=page.querySelector('.ev5-jump-nav');
 if(!bar){
  bar=document.createElement('nav');bar.className='ev5-jump-nav';bar.setAttribute('aria-label','大会データ内の移動');
  bar.innerHTML='<button type="button" data-ev5-jump="overall"><span>総合順位</span><span aria-hidden="true">↓</span></button>'+(c.section?'<button type="button" data-ev5-jump="section"><span>区間順位</span><span aria-hidden="true">↓</span></button>':'');
  (page.querySelector('.hakone-history-controls')||header).after(bar);
 }
 bar.querySelectorAll('button').forEach(b=>{
  const kind=b.dataset.ev5Jump,t=target(c,kind),id=addAnchor(t,kind);
  b.disabled=!t;
  if(id)b.setAttribute('aria-controls',id);else b.removeAttribute('aria-controls');
 });
}
app.addEventListener('click',e=>{
 const b=e.target.closest('[data-ev5-jump]');if(!b||b.disabled)return;
 const c=current(),t=c&&target(c,b.dataset.ev5Jump);if(!t)return;
 const header=document.querySelector('.site-header');
 const fixed=header&&['fixed','sticky'].includes(getComputedStyle(header).position);
 t.style.scrollMarginTop=(fixed?Math.ceil(header.getBoundingClientRect().height)+16:16)+'px';
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!t.hasAttribute('tabindex'))t.setAttribute('tabindex','-1');
 t.focus({preventScroll:true});
 t.scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'});
});
let pending=false;
const observer=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync();});});
observer.observe(app,{childList:true,subtree:true});
sync();
})();
