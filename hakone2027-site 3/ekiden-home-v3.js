/* v3: original visual layer for the existing home screen. No changes to the prediction model. */
(() => {
 'use strict';
 if(typeof render!=='function'||typeof templates==='undefined')return;
 const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const color=n=>{try{const v=forecastTeamVisual20261012(n)[1];if(/^#[0-9a-f]{3,8}$/i.test(v))return v;}catch(_){}return '#777d8a';};
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 const $=id=>document.getElementById(id);
 const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
 const course=[
  [21.3,'大手町 → 鶴見','集団の駆け引きと終盤の橋への対応。'],
  [23.1,'鶴見 → 戸塚','往路最長。権太坂などの起伏を含むエース区間。'],
  [21.4,'戸塚 → 平塚','前半は下り基調。海沿いの風と巡航力が鍵。'],
  [20.9,'平塚 → 小田原','山上りへ良い位置でつなぐための重要区間。'],
  [20.8,'小田原 → 箱根町','山上り。国道1号の最高地点は標高約874m。'],
  [20.8,'箱根町 → 小田原','山下り。下りの技術と最後の平地への切り替え。'],
  [21.3,'小田原 → 平塚','復路序盤。平地の巡航と単独走への対応。'],
  [21.4,'平塚 → 戸塚','終盤の遊行寺坂に向けた粘り。'],
  [23.1,'戸塚 → 鶴見','復路最長区間。長距離の持続力を競う。'],
  [23.0,'鶴見 → 大手町','最終区間。ゴールまでの安定したペース配分。']
 ];
 const labels=['5,000m','10,000m','ハーフ'];
 let root=null,replayObserver=null,motionObserver=null,visibilityObserver=null,themeObserver=null,courseLeg=5,athleteIndex=0,athleteEvent=0,athleteTeam='all',athletes=[],athleteTimer=null,athleteInView=false,resizeTimer=null;
 const oldTemplate=templates.home;
 const reduced=()=>media.matches||!!root?.classList.contains('eh-paused')||document.hidden;
 function courseMarkup(){
  return '<section class="ev3-section eh-reveal" id="ev3-course"><div class="eh-section-title"><h2>箱根駅伝 コース攻略</h2><button class="eh-ghost" type="button" data-route="prediction">区間配置・予想を見る</button></div><div class="ev3-layout"><article class="ev3-panel"><canvas class="ev3-canvas" id="ev3-course-canvas" role="img" aria-label="箱根駅伝全10区間の立体的なコース模式図"></canvas><div class="ev3-course-tabs" aria-label="区間を選択">'+course.map((_,i)=>'<button type="button" data-ev3-course="'+(i+1)+'" aria-pressed="'+(i===4)+'">'+(i+1)+'区</button>').join('')+'</div><p class="ev3-source">コースの特徴を立体的に表現した模式図です。標高・地形・道路の実測図ではありません。</p></article><article class="ev3-panel ev3-info"><div><div class="ev3-course-eyebrow" id="ev3-course-eyebrow">往路 · 5区</div><h3 class="ev3-course-title" id="ev3-course-title"></h3><div class="ev3-course-distance" id="ev3-course-distance"></div><div class="ev3-course-desc" id="ev3-course-desc"></div></div><div><div class="ev3-course-info-row"><div class="ev3-source">前大会 区間トップ</div><strong id="ev3-course-record">—</strong></div><p class="ev3-source"><a href="https://www.hakone-ekiden.jp/course/index.php" target="_blank" rel="noopener noreferrer">公式コース情報</a></p></div></article></div></section>';
 }
 function athleteMarkup(){
  const teams=Object.keys(window.hakoneTeamEntry20261210?.teams||{}).filter(n=>!/学生連合|学連選抜/.test(n));
  if(!teams.length)return '';
  const opts='<option value="all">全大学</option>'+teams.map(t=>'<option value="'+esc(t)+'">'+esc(t)+'</option>').join('');
  return '<section class="ev3-section eh-reveal" id="ev3-athletes"><div class="eh-section-title"><h2>注目選手</h2><button class="eh-ghost" type="button" data-route="athletes">全選手名鑑</button></div><div class="ev3-layout"><article class="ev3-panel ev3-athlete" id="ev3-athlete-card"><div class="ev3-athlete-controls"><div class="eh-spot-arrows"><button class="eh-icon-btn" id="ev3-ath-prev" aria-label="前の選手" type="button">‹</button><button class="eh-icon-btn" id="ev3-ath-next" aria-label="次の選手" type="button">›</button></div><span class="ev3-athlete-rank" id="ev3-ath-position"></span></div><div id="ev3-ath-content"></div><p class="ev3-source">第103回箱根駅伝の登録選手・公認PB。未記録は「—」で表示。</p></article><article class="ev3-panel"><div class="ev3-athlete-controls"><label><span class="ev3-source">大学</span><br><select class="ev3-picker" id="ev3-ath-team">'+opts+'</select></label><label><span class="ev3-source">順位基準</span><br><select class="ev3-picker" id="ev3-ath-event"><option value="0">5,000m PB</option><option value="1">10,000m PB</option><option value="2">ハーフ PB</option></select></label></div><div id="ev3-ath-list" class="ev3-people-list"></div><p class="ev3-source">選択した種目の公認記録上位。総合的な戦力順位ではありません。</p></article></div></section>';
 }
 templates.home=function(){
  let html=oldTemplate();
  html=html.replace(/<img class="eh-hero-photo"[^>]*>/,'<img class="eh-hero-photo" src="ekiden-hero-v3.jpg" alt="創作の大学駅伝ランナーを描いたイメージ" fetchpriority="high"><video id="ev3-hero-motion" class="ev3-motion" poster="ekiden-hero-v3.jpg" loop muted playsinline preload="none" disablepictureinpicture aria-hidden="true"><source src="ekiden-hero-motion-v3.mp4" type="video/mp4"></video>');
  html=html.replace('大会データ・区間記録</button></div></div>','大会データ・区間記録</button></div><p class="ev3-motion-caption">背景：駅伝をイメージした創作映像</p></div>');
  const replay=html.indexOf('<section class="eh-reveal"><div class="eh-section-title"><h2>箱根駅伝・レースリプレイ');
  const db=html.indexOf('<section class="eh-reveal"><div class="eh-section-title"><h2>データベース');
  const insert=replay>=0?replay:db;
  if(insert>=0)html=html.slice(0,insert)+courseMarkup()+athleteMarkup()+html.slice(insert);
  return html;
 };
 const year=()=>Object.keys(window.hakonePhase2StaticDB||{}).map(Number).filter(y=>window.hakonePhase2StaticDB[y]?.[10]?.length).sort((a,b)=>b-a)[0]||null;
 const time=x=>{const parts=String(x??'').split(':');if(parts.length<2||parts.length>3||parts.some(v=>!/^\d+(?:\.\d+)?$/.test(v)))return null;return parts.reduce((a,v)=>a*60+Number(v),0);};
 const validRows=(y,l)=>(window.hakonePhase2StaticDB?.[y]?.[l]||[]).filter(r=>Number(r[1])>0&&Number.isFinite(Number(r[1]))&&!/学生連合|学連選抜|オープン/.test(r[2]));
 function courseRecord(l){const y=year();if(!y)return '—';const a=validRows(y,l).filter(r=>time(r[4])!==null).sort((x,z)=>time(x[4])-time(z[4]))[0];return a?y+'年 '+a[3]+'（'+a[2]+'） '+a[4]:'—';}
 /* Pseudo-isometric schematic, not real elevation/coordinates. Segment x-length uses official distances. */
 const total=course.reduce((s,r)=>s+r[0],0);
 const distances=[0];course.forEach(r=>distances.push(distances.at(-1)+r[0]));
 const shape=[.07,.10,.18,.09,.13,.87,.12,.10,.18,.08,.07];
 function drawCourse(){
  const canvas=$('ev3-course-canvas');if(!canvas)return;const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
  const dpr=Math.min(window.devicePixelRatio||1,2),w=box.width,h=box.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);
  const dark=document.documentElement.dataset.eaTheme!=='light';
  const bg=dark?'#080a0d':'#eef2f5',grid=dark?'#262d37':'#cad4df',ground=dark?'#15212c':'#e1e7ed';
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const margin=w<400?21:35, base=h*.78, dx=(w-margin*2-20)/total, height=h*.60;
  const p=(d,z,offset=0)=>[margin+d*dx+offset*.52,base-z*height-offset*.29];
  function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
  const depth=Math.min(35,w*.10);
  poly([p(0,0,-depth/2),p(total,0,-depth/2),p(total,0,depth),p(0,0,depth)],ground,grid);
  for(let i=0;i<11;i++){ctx.strokeStyle=grid;ctx.beginPath();ctx.moveTo(...p(distances[i],0,-depth/2));ctx.lineTo(...p(distances[i],0,depth));ctx.stroke();}
  const points=distances.map((d,i)=>({d,z:shape[i]}));
  // Highlight the route shape of the two mountain sections without asserting a measured profile.
  points.splice(5,0,{d:distances[4]+course[4][0]*.78,z:1});
  points.splice(7,0,{d:distances[5]+course[5][0]*.18,z:1});
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],mid=(a.d+b.d)/2,leg=distances.findIndex((d,j)=>j>0&&mid<d);
   const active=leg===courseLeg, mountain=leg===5||leg===6;
   const front=active?(dark?'#9f2b48':'#cf6076'):(mountain?(dark?'#44444e':'#b9c3ce'):(dark?'#26333f':'#aebcca'));
   const top=active?'#f26883':mountain?'#8ea0af':(dark?'#536c80':'#7f95a8');
   poly([p(a.d,a.z),p(b.d,b.z),p(b.d,0),p(a.d,0)],front);
   poly([p(a.d,a.z),p(b.d,b.z),p(b.d,b.z,depth),p(a.d,a.z,depth)],top);
   ctx.strokeStyle=active?'#fff0f3':dark?'#b5c3d2':'#526979';ctx.lineWidth=active?3:1.3;ctx.beginPath();ctx.moveTo(...p(a.d,a.z,depth*.5));ctx.lineTo(...p(b.d,b.z,depth*.5));ctx.stroke();
  }
  ctx.font=(w<400?'10':'12')+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
  for(let i=0;i<10;i++){const x=p((distances[i]+distances[i+1])/2,0)[0];ctx.fillStyle=i+1===courseLeg?'#e54d6a':css('--ea-muted');ctx.fillText(String(i+1),x,base+10);}
  ctx.textAlign='left';ctx.fillStyle=css('--ea-muted');ctx.font='12px sans-serif';ctx.fillText('大手町',margin,base+29);
  ctx.textAlign='center';ctx.fillText('箱根',p(distances[5],0)[0],base+29);
  ctx.textAlign='right';ctx.fillText('大手町',w-margin,base+29);
  ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle=dark?'#cfd7e1':'#213341';ctx.fillText('山上り・山下り',p(distances[5],0)[0],Math.max(16,base-height-8));
 }
 function updateCourse(){
  const r=course[courseLeg-1];if(!r||!$('ev3-course-title'))return;
  $('ev3-course-eyebrow').textContent=(courseLeg<=5?'往路':'復路')+' · '+courseLeg+'区';
  $('ev3-course-title').textContent=r[1];
  $('ev3-course-distance').innerHTML=r[0].toFixed(1)+' <small>km</small>';
  $('ev3-course-desc').textContent=r[2];
  $('ev3-course-record').textContent=courseRecord(courseLeg);
  root.querySelectorAll('[data-ev3-course]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ev3Course)===courseLeg)));
  drawCourse();
 }
 function athleteData(team,event){
  const roster=Object.entries(window.hakoneTeamEntry20261210?.teams||{}).filter(([t])=>!/学生連合|学連選抜/.test(t)&&(team==='all'||t===team));
  return roster.flatMap(([t,a])=>a.map(p=>({...p,team:t}))).filter(p=>time(p.marks?.[event])!==null).sort((a,b)=>time(a.marks[event])-time(b.marks[event])).slice(0,8);
 }
 function buildAthletes(){athletes=athleteData(athleteTeam,athleteEvent);athleteIndex=0;paintAthleteList();paintAthlete(false);}
 function paintAthleteList(){
  const list=$('ev3-ath-list');if(!list)return;
  list.innerHTML=athletes.map((a,i)=>'<button type="button" class="ev3-person-row" data-ev3-ath="'+i+'" aria-pressed="'+(i===athleteIndex)+'" style="--ev3-team:'+color(a.team)+'"><span>'+(i+1)+'</span><span><strong>'+esc(a.name)+'</strong><small>'+esc(a.team)+'</small></span><strong>'+esc(a.marks[athleteEvent])+'</strong></button>').join('')||'<p class="ev3-source">この条件では公認記録の掲載がありません。</p>';
 }
 function paintAthlete(animate=true){
  const host=$('ev3-ath-content'),card=$('ev3-athlete-card'),a=athletes[athleteIndex];if(!host||!card)return;
  $('ev3-ath-position').textContent=a?(athleteIndex+1)+' / '+athletes.length:'—';
  if(!a){host.innerHTML='<p class="ev3-source">公認記録の掲載がある選手を表示します。</p>';return;}
  card.style.setProperty('--ev3-team',color(a.team));
  host.innerHTML='<div class="ev3-athlete-team">'+esc(a.team)+' · '+esc(a.grade)+'年</div><h3 class="ev3-athlete-name">'+esc(a.name)+'</h3><div class="ev3-athlete-rank">'+labels[athleteEvent]+' 公認PB・選択対象 '+(athleteIndex+1)+'位</div><div class="ev3-marks">'+labels.map((n,i)=>'<div class="ev3-mark"><span>'+n+'</span><strong>'+esc(a.marks?.[i]||'—')+'</strong></div>').join('')+'</div>';
  if(animate&&!reduced()&&host.animate)host.animate([{opacity:0,transform:'translateX(10px)'},{opacity:1,transform:'translateX(0)'}],{duration:340,easing:'ease-out'});
  root.querySelectorAll('[data-ev3-ath]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ev3Ath)===athleteIndex)));
 }
 function stopAthlete(){if(athleteTimer!==null){clearInterval(athleteTimer);athleteTimer=null;}}
 function startAthlete(){stopAthlete();if(reduced()||!root?.isConnected||athletes.length<2)return;athleteTimer=setInterval(()=>{if(!root?.isConnected){stopAthlete();return;}if(reduced()||!athleteInView||$('ev3-athletes')?.contains(document.activeElement))return;athleteIndex=(athleteIndex+1)%athletes.length;paintAthlete();},6500);}
 function syncMotion(){
  const video=$('ev3-hero-motion');if(!video){if(reduced())stopAthlete();else startAthlete();return;}
  const hero=video.closest('.eh-hero'),save=!!navigator.connection?.saveData;
  if(reduced()||save){video.pause();stopAthlete();return;}
  video.muted=true;
  video.play().then(()=>hero?.classList.add('ev3-playing')).catch(()=>hero?.classList.remove('ev3-playing'));
  startAthlete();
 }
 function cumulative(y,leg,name){let s=0;for(let i=1;i<=leg;i++){const r=validRows(y,i).find(x=>x[2]===name),t=r?time(r[4]):null;if(t===null)return null;s+=t;}return s;}
 function gapFmt(t){if(t===null||!Number.isFinite(t)||t<0)return '—';if(t===0)return 'トップ';return '+'+Math.floor(t/60)+':'+String(Math.round(t%60)).padStart(2,'0');}
 function enrichReplay(){
  const host=$('eh-replay-rows'),head=$('eh-leg-title');if(!host||!head||!root)return;
  const leg=Number(head.textContent.match(/\d+/)?.[0]),y=year();
  if(!leg||!y)return;
  const rows=validRows(y,leg).slice().sort((a,b)=>Number(a[1])-Number(b[1])).slice(0,5);
  const leading=rows[0]?cumulative(y,leg,rows[0][2]):null;
  const gaps=rows.map(r=>{const t=cumulative(y,leg,r[2]);return t===null||leading===null?null:t-leading;});
  const max=Math.max(1,...gaps.filter(x=>x!==null));
  Array.from(host.children).forEach((el,i)=>{
   if(!rows[i]||el.dataset.ev3Enhanced==='true')return;
   const r=rows[i],g=gaps[i],previous=leg>1?validRows(y,leg-1).find(x=>x[2]===r[2]):null,d=previous?Number(previous[1])-Number(r[1]):0;
   el.className='ev3-replay-row';el.dataset.ev3Enhanced='true';el.style.setProperty('--ev3-team',color(r[2]));
   const barWidth=g===null?0:Math.min(100,g/max*100);
   el.innerHTML='<span class="ev3-pos">'+esc(r[1])+'</span><span class="ev3-replay-name">'+esc(r[2])+(leg>1&&previous?'<span class="ev3-delta '+(d>0?'up':d<0?'down':'')+'">'+(d>0?'↑'+d:d<0?'↓'+(-d):'–')+'</span>':'')+'<small>'+esc(r[3])+' · 区間 '+esc(r[4])+'</small></span><span class="ev3-replay-gap">'+gapFmt(g)+'</span><span class="ev3-replay-bar" title="トップ差（表示上位5校中の相対値）"><i style="--ev3-width:'+barWidth+'%"></i></span>';
  });
 }
 function mount(){
  root=$('eh-home');if(!root)return;
  courseLeg=5;athleteTeam='all';athleteEvent=0;athleteInView=false;
  updateCourse();buildAthletes();enrichReplay();syncMotion();
  const replay=$('eh-replay-rows');
  if(replay){replayObserver=new MutationObserver(enrichReplay);replayObserver.observe(replay,{childList:true});}
  motionObserver=new MutationObserver(syncMotion);motionObserver.observe(root,{attributes:true,attributeFilter:['class']});
  themeObserver=new MutationObserver(drawCourse);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-ea-theme']});
  if(typeof IntersectionObserver==='function'&&$('ev3-athletes')){visibilityObserver=new IntersectionObserver(entries=>entries.forEach(e=>{athleteInView=e.isIntersecting;}),{threshold:.15});visibilityObserver.observe($('ev3-athletes'));}
  else athleteInView=true;
 }
 function unmount(){stopAthlete();replayObserver?.disconnect();motionObserver?.disconnect();themeObserver?.disconnect();visibilityObserver?.disconnect();replayObserver=motionObserver=themeObserver=visibilityObserver=null;root=null;athleteInView=false;}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!root?.isConnected||!b||!root.contains(b))return;
  if(b.dataset.ev3Course){courseLeg=Number(b.dataset.ev3Course);updateCourse();}
  if(b.dataset.ev3Ath!==undefined){athleteIndex=Number(b.dataset.ev3Ath);paintAthlete();}
  if((b.id==='ev3-ath-prev'||b.id==='ev3-ath-next')&&athletes.length){athleteIndex=(athleteIndex+(b.id==='ev3-ath-next'?1:-1)+athletes.length)%athletes.length;paintAthlete();}
 });
 document.addEventListener('change',e=>{if(!root?.isConnected)return;if(e.target.id==='ev3-ath-team'){athleteTeam=e.target.value;buildAthletes();startAthlete();}if(e.target.id==='ev3-ath-event'){athleteEvent=Number(e.target.value);buildAthletes();startAthlete();}});
 document.addEventListener('visibilitychange',syncMotion);media.addEventListener?.('change',syncMotion);
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawCourse,100);});
 const oldRender=render;render=function(route='home'){unmount();const ret=oldRender(route);if(route==='home')mount();return ret;};
 if(!location.hash||location.hash==='#home')render('home');
})();
