/* UI enhancement: original templates, databases and model remain authoritative. */
(() => {
  'use strict';
  const esc = v => String(v ?? '—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const appRoot = document.getElementById('app');
  if (!appRoot || typeof templates === 'undefined' || typeof render !== 'function') return;
  const palette = ['#f36c7f','#51bda2','#af8cf3','#f6ad60','#70a6ee','#e1d06d'];
  const shortLabels = ['基礎走力','ロード実績','区間適性・山','直近の調子','選手層','調整状態'];
  let activeForecast = null, weights = [], selectedA = '', selectedB = '', replayTimer = null, replayYear = null, replayLeg = 1;
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  function teamColor(name, fallback='#71849b') {
    try { const color = forecastTeamVisual20261012(name)[1]; return /^#[0-9a-f]{3,8}$/i.test(color) ? color : fallback; } catch (_) {return fallback;}
  }
  function labelTeam(name) {return String(name).replace(/大学$|大學$/,'');}
  function teamRow(team, rank, prior, opt={}) {
    const score=Number(team.score), change=prior == null ? null : prior-rank;
    return '<div class="ea-rank" data-ea-team="'+esc(team.team)+'" style="--ea-team:'+teamColor(team.team)+'"><span class="ea-rank-no">'+rank+'</span><div class="ea-rank-name">'+esc(team.team)+'<div class="ea-rank-track"><i style="width:'+Math.max(0,Math.min(100,score))+'%"></i></div></div><span class="ea-rank-change '+(change>0?'up':change<0?'down':'')+'">'+(change===null?'':change>0?'↑'+change:change<0?'↓'+(-change):'–')+'</span><span class="ea-rank-score">'+(Number.isFinite(score)?score.toFixed(1):'—')+'</span></div>';
  }
  function setTheme(theme) {
    document.documentElement.dataset.eaTheme=theme;
    try {localStorage.setItem('ekiden-ui-theme',theme);}catch(_){}
    const btn=document.getElementById('ea-theme');
    if(btn){btn.textContent=theme==='dark'?'☀':'☾';btn.setAttribute('aria-label',theme==='dark'?'ライトテーマへ切り替え':'ダークテーマへ切り替え');btn.title=btn.getAttribute('aria-label');}
    const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme==='dark'?'#10151f':'#f2f5f9';
    drawRadar(); drawReplay();
  }
  const header=document.querySelector('.header-inner');
  if(header){const t=document.createElement('button');t.id='ea-theme';t.className='ea-theme-toggle';t.type='button';const menu=document.getElementById('menuButton');header.insertBefore(t,menu||null);t.addEventListener('click',()=>setTheme(document.documentElement.dataset.eaTheme==='dark'?'light':'dark'));}
  let saved='dark';try{saved=localStorage.getItem('ekiden-ui-theme')||'dark';}catch(_){}
  setTheme(saved==='light'?'light':'dark');
  const homeLinks=[['大学・選手データ','チーム別・自己ベスト','teams'],['大会・記録会','トラック・ロード','meets'],['箱根駅伝','大会記録・区間リプレイ','history'],['箱根駅伝予選会','総合・個人結果','qualifier'],['出雲駅伝','過去大会・区間成績','izumo'],['全日本大学駅伝','過去大会・区間成績','zennihon'],['ニューイヤー駅伝','実業団駅伝の記録','newyear'],['全国高校駅伝','男女の大会記録','highschool'],['PB更新ランキング','自己ベスト更新','pbupdates'],['学年別ランキング','世代別タイム比較','grade-rankings'],['全選手名鑑','選手を探す','athletes'],['三大駅伝選手偏差値','選手の実績比較','topics'],['箱根予選会予想','出場校予測','qualifier-prediction'],['出雲予想','戦力評価','izumo-prediction'],['全日本予想','戦力評価','zennihon-prediction'],['三大駅伝クイズ','駅伝の知識を試す','quiz']];
  templates.home = function(){
    const rankings=(typeof teams!=='undefined'?teams:[]).filter(t=>Number.isFinite(Number(t.score))).slice().sort((a,b)=>b.score-a.score).slice(0,5);
    return '<section class="container ea-home"><div class="ea-home-grid"><section class="ea-hero"><div class="ea-hero-copy"><p class="ea-edition">第103回東京箱根間往復大学駅伝競走</p><h1>箱根駅伝2027</h1><p>2027年1月2日・3日 ｜ 往路スタートまで</p><div id="countdown" class="ea-countdown" aria-label="往路開始までのカウントダウン"></div><button class="ea-action" data-route="prediction">最新の順位予想を見る</button> <button class="ea-secondary" data-route="history">過去大会データ</button></div></section><section class="ea-card"><div class="ea-card-head"><div><div class="ea-kicker">20項目・100点評価</div><h2>総合戦力ランキング</h2></div></div><div class="ea-ranking">'+rankings.map((t,i)=>teamRow({team:t.name,score:t.score},i+1,null)).join('')+'</div><p class="ea-note">予想モデルの戦力点。公式順位・優勝確率ではありません。</p><button class="ea-secondary ea-ranking-link" data-route="prediction">全大学比較・配点シミュレーター</button></section></div><section class="ea-card"><h2>大会・選手データ</h2><div class="ea-link-grid">'+homeLinks.map(([n,desc,r])=>'<button type="button" class="ea-link" data-route="'+r+'"><strong>'+n+'</strong><small>'+desc+'</small></button>').join('')+'</div></section></section>';
  };
  const oldView=window.renderHakoneModelV1;
  if(typeof oldView==='function') window.renderHakoneModelV1=function(model,predictions,previous,sectionOptions){
    activeForecast={model,predictions,previous};
    const names=predictions.map(t=>t.team);
    if(!names.includes(selectedA))selectedA=names.find(n=>n==='早稲田大学')||names[0];
    if(!names.includes(selectedB)||selectedB===selectedA)selectedB=names.find(n=>n!==selectedA)||names[0];
    const base=model.groups.map(([,items])=>items.reduce((s,[,,w])=>s+w,0));
    if(weights.length!==base.length)weights=base.slice();
    const options=n=>names.map(t=>'<option value="'+esc(t)+'"'+(t===n?' selected':'')+'>'+esc(t)+'</option>').join('');
    const original=oldView(model,predictions,previous,sectionOptions);
    const panel='<section class="ea-dashboard" id="ea-prediction-dashboard"><div class="ea-analysis-grid"><article class="ea-card"><h2>大学別戦力比較</h2><div class="ea-form-row"><label>比較する大学 A<select id="ea-a" class="ea-select">'+options(selectedA)+'</select></label><label>比較する大学 B<select id="ea-b" class="ea-select">'+options(selectedB)+'</select></label></div><canvas id="ea-radar" class="ea-canvas" role="img" aria-label="6カテゴリの得点率比較"></canvas><div id="ea-legend" class="ea-chart-legend"></div><div id="ea-radar-table"></div><p class="ea-note">各カテゴリの配点に対する獲得点の割合。100%は満点です。</p></article><article class="ea-card"><h2>順位予想シミュレーター</h2><div class="ea-form-row"><label>予想モード<select class="ea-select" id="ea-preset"><option value="default">総合予想（標準）</option><option value="base">持ちタイム重視</option><option value="road">ロード実績重視</option><option value="course">山・区間適性重視</option><option value="form">直近実績重視</option><option value="depth">選手層重視</option><option value="custom">カスタム</option></select></label></div>'+model.groups.map(([n],i)=>'<label class="ea-weight-row" for="ea-w'+i+'"><span>'+esc(n)+'</span><output id="ea-v'+i+'">'+weights[i]+'点</output><input class="ea-slider" type="range" min="0" max="100" step="1" id="ea-w'+i+'" data-ea-weight="'+i+'" value="'+weights[i]+'"></label>').join('')+'<div class="ea-total"><span>合計配点</span><output id="ea-sum">100 / 100</output></div><div class="ea-form-row"><button class="ea-secondary" type="button" id="ea-reset">初期配点に戻す</button><button class="ea-secondary" type="button" id="ea-normalize">100点に調整</button></div><p id="ea-weight-note" class="ea-note" aria-live="polite"></p></article></div><article class="ea-card"><div class="ea-card-head"><div><h2>カスタム順位予想</h2><p class="ea-note">順位変動は20項目モデルの標準順位との比較です。既存の公式データ・予想結果には反映されません。</p></div><button class="ea-secondary" type="button" id="ea-show-all">全20校を表示</button></div><div id="ea-sim-ranking" class="ea-ranking ea-rank-scroll"></div></article></section>';
    return panel+original;
  };
  function groupData(t){return activeForecast.model.groups.map(([,items])=>{const max=items.reduce((a,[,,w])=>a+w,0);const points=items.reduce((a,[id])=>a+Number(t.parts[id]?.points??0),0);return {max,points,ratio:max?points/max:0};});}
  function canvasContext(id){
    const canvas=document.getElementById(id);if(!canvas)return null;const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return null;
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(box.width*dpr);canvas.height=Math.floor(box.height*dpr);
    const ctx=canvas.getContext('2d');if(!ctx)return null;ctx.scale(dpr,dpr);return {ctx,w:box.width,h:box.height};
  }
  function drawRadar(){
    if(!activeForecast)return;const info=canvasContext('ea-radar');if(!info)return;
    const a=activeForecast.predictions.find(t=>t.team===selectedA),b=activeForecast.predictions.find(t=>t.team===selectedB);if(!a||!b)return;
    const {ctx,w,h}=info, center=[w/2,h/2], radius=Math.max(30,Math.min(w/2-60,h/2-27));
    const point=(i,f)=>[center[0]+Math.cos(i*Math.PI/3-Math.PI/2)*radius*f,center[1]+Math.sin(i*Math.PI/3-Math.PI/2)*radius*f];
    function polygon(values,color,fill){ctx.beginPath();values.forEach((v,i)=>{const [x,y]=point(i,v);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}ctx.strokeStyle=color;ctx.stroke();}
    ctx.lineWidth=1;[.2,.4,.6,.8,1].forEach(v=>polygon(Array(6).fill(v),css('--ea-line')));
    ctx.font='12px sans-serif';ctx.fillStyle=css('--ea-muted');ctx.textAlign='center';ctx.textBaseline='middle';
    shortLabels.forEach((label,i)=>{const [x,y]=point(i,1),[lx,ly]=point(i,1.25);ctx.beginPath();ctx.moveTo(...center);ctx.lineTo(x,y);ctx.strokeStyle=css('--ea-line');ctx.stroke();ctx.fillText(label,lx,ly);});
    const aa=groupData(a),bb=groupData(b);const ca=palette[0],cb=palette[1];ctx.lineWidth=2.4;polygon(bb.map(x=>x.ratio),cb,cb+'28');polygon(aa.map(x=>x.ratio),ca,ca+'28');
    const legend=document.getElementById('ea-legend');if(legend)legend.innerHTML='<span style="--ea-team:'+ca+'">'+esc(a.team)+'</span><span style="--ea-team:'+cb+'">'+esc(b.team)+'</span>';
    const table=document.getElementById('ea-radar-table');if(table)table.innerHTML='<table class="ea-compare-table"><thead><tr><th>カテゴリ</th><th>'+esc(labelTeam(a.team))+'</th><th>'+esc(labelTeam(b.team))+'</th></tr></thead><tbody>'+shortLabels.map((n,i)=>'<tr><td>'+n+'</td><td>'+aa[i].points.toFixed(1)+' / '+aa[i].max+'</td><td>'+bb[i].points.toFixed(1)+' / '+bb[i].max+'</td></tr>').join('')+'</tbody></table>';
  }
  const presets={default:[25,20,20,15,15,5],base:[45,15,15,10,10,5],road:[20,40,15,10,10,5],course:[20,15,40,10,10,5],form:[20,15,15,35,10,5],depth:[20,15,15,10,35,5]};
  function updateWeights(sync=true){
    const host=document.getElementById('ea-sim-ranking');if(!activeForecast||!host)return;
    const total=weights.reduce((s,v)=>s+v,0),sum=document.getElementById('ea-sum');sum.value=total+' / 100';sum.dataset.invalid=String(total!==100);
    const note=document.getElementById('ea-weight-note');
    weights.forEach((v,i)=>{const out=document.getElementById('ea-v'+i);if(out)out.value=v+'点';const input=document.getElementById('ea-w'+i);if(sync&&input)input.value=v;});
    if(total!==100){note.textContent='合計を100点にすると順位が更新されます。';host.setAttribute('aria-busy','true');return;}
    host.removeAttribute('aria-busy');note.textContent='合計100点。各カテゴリの得点率を新しい配点で再集計しています。';
    const scores=rankScores(activeForecast.predictions,weights);
    const from=new Map(Array.from(host.children).map(el=>[el.dataset.eaTeam,el.getBoundingClientRect().top]));
    host.innerHTML=scores.map((t,i)=>teamRow(t,i+1,t.original)).join('');
    const canAnimate=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(canAnimate)Array.from(host.children).forEach(el=>{const y=from.get(el.dataset.eaTeam);if(y!==undefined){const d=y-el.getBoundingClientRect().top;if(d&&Math.abs(d)<800&&el.animate)el.animate([{transform:'translateY('+d+'px)'},{transform:'translateY(0)'}],{duration:300,easing:'ease-out'});}});
  }
  function rankScores(predictions,w){
    return predictions.map((t,i)=>({team:t.team,original:i+1,score:groupData(t).reduce((s,x,j)=>s+x.ratio*w[j],0)})).sort((a,b)=>b.score-a.score||a.original-b.original);
  }
  function normalizeWeights(){const total=weights.reduce((s,v)=>s+v,0);if(!total){weights=presets.default.slice();return;}const raw=weights.map(v=>v*100/total);const floored=raw.map(v=>Math.floor(v));const remainder=100-floored.reduce((s,v)=>s+v,0);raw.map((v,i)=>({i,frac:v-floored[i]})).sort((a,b)=>b.frac-a.frac).slice(0,remainder).forEach(x=>floored[x.i]++);weights=floored;}
  function updatePreset(value){const select=document.getElementById('ea-preset');if(select)select.value=value;}
  function parseTime(t){const p=String(t??'').split(':').map(Number);return p.length===3&&p.every(Number.isFinite)?p[0]*3600+p[1]*60+p[2]:null;}
  function gapFormat(t){if(t===null||!Number.isFinite(t))return '—';return t===0?'トップ': '+'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
  function rowsAt(year,leg){return (window.hakonePhase2StaticDB?.[year]?.[leg]||[]).filter(r=>Number.isFinite(Number(r[1]))&&Number(r[1])>0&&!/学生連合|学連選抜|オープン/.test(r[2])).slice().sort((a,b)=>Number(a[1])-Number(b[1]));}
  function cumulative(year,leg,team){let s=0;for(let i=1;i<=leg;i++){const row=rowsAt(year,i).find(r=>r[2]===team);const t=row?parseTime(row[4]):null;if(t===null)return null;s+=t;}return s;}
  function stopReplay(){if(replayTimer!==null){clearInterval(replayTimer);replayTimer=null;}const p=document.getElementById('ea-play');if(p){p.textContent='再生';p.setAttribute('aria-pressed','false');}}
  const replayLastLeg=()=>window.hakoneOfficialOverallDB?.[replayYear]?.phase==='outward'?5:10;
  function drawReplay(){
    const host=document.getElementById('ea-replay-list');if(!host||replayYear===null||replayLeg>replayLastLeg())return;
    const rows=rowsAt(replayYear,replayLeg),top=rows.length?cumulative(replayYear,replayLeg,rows[0][2]):null;
    host.innerHTML=rows.slice(0,10).map(r=>{const t=cumulative(replayYear,replayLeg,r[2]);return '<div class="ea-rank" style="--ea-team:'+teamColor(r[2])+'"><span class="ea-rank-no">'+esc(r[1])+'</span><span class="ea-rank-name">'+esc(r[2])+'</span><span class="ea-rank-score">'+gapFormat(t===null||top===null||t<top?null:t-top)+'</span></div>';}).join('')||'<p class="ea-note">この区間の通過順位データがありません。</p>';
    const out=document.getElementById('ea-leg-label');if(out)out.textContent=replayLeg+'区終了時点';
    const slider=document.getElementById('ea-leg');if(slider){slider.max=replayLastLeg();slider.value=replayLeg;}
    const chart=canvasContext('ea-replay-chart');if(!chart)return;const {ctx,w,h}=chart;
    const lastLeg=replayLastLeg();
    const finalists=rowsAt(replayYear,lastLeg).slice(0,5),maxRank=Math.max(5,...Array.from({length:lastLeg},(_,i)=>rowsAt(replayYear,i+1).length));
    const dx=(w-44)/(lastLeg-1),dy=(h-55)/Math.max(1,maxRank-1);const X=i=>24+i*dx,Y=r=>20+(r-1)*dy;
    ctx.font='11px sans-serif';ctx.textBaseline='middle';ctx.fillStyle=css('--ea-muted');
    [1,5,10,15,20].filter(r=>r<=maxRank).forEach(r=>{ctx.strokeStyle=css('--ea-line');ctx.beginPath();ctx.moveTo(24,Y(r));ctx.lineTo(w-12,Y(r));ctx.stroke();ctx.textAlign='left';ctx.fillText(r+'位',1,Y(r));});
    for(let i=0;i<lastLeg;i++){ctx.textAlign='center';ctx.fillText((i+1)+'区',X(i),h-12);}
    ctx.beginPath();ctx.strokeStyle=css('--ea-muted');ctx.moveTo(X(replayLeg-1),12);ctx.lineTo(X(replayLeg-1),h-27);ctx.stroke();
    finalists.forEach((r,k)=>{const color=palette[k],name=r[2];ctx.strokeStyle=color;ctx.lineWidth=2.3;ctx.beginPath();let started=false;for(let i=0;i<replayLeg;i++){const row=rowsAt(replayYear,i+1).find(x=>x[2]===name);if(!row){started=false;continue;}const x=X(i),y=Y(Number(row[1]));started?ctx.lineTo(x,y):ctx.moveTo(x,y);started=true;}ctx.stroke();const last=rowsAt(replayYear,replayLeg).find(x=>x[2]===name);if(last){ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(replayLeg-1),Y(Number(last[1])),4,0,Math.PI*2);ctx.fill();}});
    const legend=document.getElementById('ea-replay-legend');if(legend)legend.innerHTML=finalists.map((r,i)=>'<span style="--ea-team:'+palette[i]+'">'+esc(r[2])+'</span>').join('');
  }
  function syncReplay({year,section,fromReplay=false}){
    const replay=document.getElementById('ea-replay');
    if(!replay)return;
    if(!fromReplay)stopReplay();
    replayYear=year;
    replayLeg=section;
    const data=window.hakonePhase2StaticDB?.[year];
    replay.querySelector('.ea-note').textContent=replayLastLeg()===5?'往路の通過順位。グラフは往路上位5校、一覧は選択区間の上位10校。':'公式区間DBに基づく通過順位。グラフは総合上位5校、一覧は選択区間の上位10校。';
    replay.hidden=section>replayLastLeg()||!Array.from({length:10},(_,i)=>data?.[i+1]).some(rows=>rows?.length);
    if(!replay.hidden)drawReplay();
  }
  function mountReplay(){
    const slot=document.getElementById('hakone-replay-slot');
    if(!slot||slot.firstElementChild)return;
    const section=document.createElement('section');section.className='ea-card ea-replay';section.id='ea-replay';
    section.innerHTML='<div class="ea-card-head"><div><h2>箱根駅伝・順位リプレイ</h2><p class="ea-note">公式区間DBに基づく通過順位。グラフは総合上位5校、一覧は選択区間の上位10校。</p></div></div><canvas id="ea-replay-chart" class="ea-canvas" role="img" aria-label="箱根駅伝の区間通過順位グラフ"></canvas><div id="ea-replay-legend" class="ea-chart-legend"></div><div class="ea-form-row"><button type="button" id="ea-play" class="ea-secondary" aria-pressed="false">再生</button><button type="button" id="ea-prev-leg" class="ea-secondary" aria-label="前の区間">‹</button><input type="range" class="ea-slider" min="1" max="10" step="1" value="1" id="ea-leg" aria-label="区間"><button type="button" id="ea-next-leg" class="ea-secondary" aria-label="次の区間">›</button></div><h3 id="ea-leg-label"></h3><div id="ea-replay-list" class="ea-ranking"></div>';
    slot.append(section);
    syncReplay(window.hakoneHistorySelection.current());
  }
  document.addEventListener('hakone-history-change',e=>syncReplay(e.detail));
  document.addEventListener('change',e=>{
    const id=e.target.id;
    if(id==='ea-a'){selectedA=e.target.value;drawRadar();}
    if(id==='ea-b'){selectedB=e.target.value;drawRadar();}
    if(id==='ea-preset'&&presets[e.target.value]){weights=presets[e.target.value].slice();updateWeights();}
  });
  document.addEventListener('input',e=>{
    const i=e.target.dataset?.eaWeight;if(i!==undefined){weights[Number(i)]=Number(e.target.value);updatePreset('custom');updateWeights(false);}
    if(e.target.id==='ea-leg'){stopReplay();window.hakoneHistorySelection.replay(Number(e.target.value));}
  });
  document.addEventListener('click',e=>{
    const id=e.target.closest('button')?.id;
    if(id==='ea-reset'){weights=presets.default.slice();updatePreset('default');updateWeights();}
    if(id==='ea-normalize'){normalizeWeights();updatePreset('custom');updateWeights();}
    if(id==='ea-show-all'){const list=document.getElementById('ea-sim-ranking');const expanded=list.style.maxHeight==='none';list.style.maxHeight=expanded?'410px':'none';e.target.textContent=expanded?'全20校を表示':'表示を折りたたむ';}
    if(id==='ea-prev-leg'||id==='ea-next-leg'){stopReplay();window.hakoneHistorySelection.replay(Math.min(replayLastLeg(),Math.max(1,replayLeg+(id==='ea-next-leg'?1:-1))));}
    if(id==='ea-play'){if(replayTimer!==null){stopReplay();return;}if(replayLeg===replayLastLeg())window.hakoneHistorySelection.replay(1);e.target.textContent='一時停止';e.target.setAttribute('aria-pressed','true');replayTimer=setInterval(()=>{if(!document.getElementById('ea-play')||replayLeg>=replayLastLeg()){stopReplay();return;}window.hakoneHistorySelection.replay(replayLeg+1);if(replayLeg===replayLastLeg())stopReplay();},800);}
  });
  const previousRender=render;
  render=function(route='home'){stopReplay();const result=previousRender(route);if(route==='prediction'){updateWeights();drawRadar();}if(route==='history')mountReplay();return result;};
  let resizeTimer=null;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{drawRadar();drawReplay();},100);});
  render(location.hash.slice(1)||'home');
})();
