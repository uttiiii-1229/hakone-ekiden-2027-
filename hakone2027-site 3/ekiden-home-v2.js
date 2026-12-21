/* v2 top-page experience; presentation only. Reads the existing ranking and section DB. */
(() => {
  'use strict';
  if (typeof templates==='undefined'||typeof render!=='function')return;
  const escape=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const color=(n)=>{try{const v=forecastTeamVisual20261012(n)[1];if(/^#[0-9a-f]{3,8}$/i.test(v))return v;}catch(_){}return '#71849b';};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const links={
    race:[['箱根駅伝','過去大会・区間リプレイ','history'],['出雲駅伝','過去大会・区間成績','izumo'],['全日本大学駅伝','過去大会・区間成績','zennihon'],['箱根駅伝予選会','総合・個人結果','qualifier'],['ニューイヤー駅伝','実業団駅伝の記録','newyear'],['全国高校駅伝','男女の大会記録','highschool'],['箱根予選会予想','出場校予測','qualifier-prediction'],['出雲予想','戦力評価','izumo-prediction'],['全日本予想','戦力評価','zennihon-prediction']],
    athletes:[['大学・選手データ','チーム別・自己ベスト','teams'],['大会・記録会','トラック・ロード','meets'],['PB更新ランキング','自己ベスト更新','pbupdates'],['学年別ランキング','世代別タイム比較','grade-rankings'],['全選手名鑑','選手を探す','athletes'],['三大駅伝選手偏差値','選手の実績比較','topics'],['三大駅伝クイズ','駅伝の知識を試す','quiz']]
  };
  const latestYear=()=>Object.keys(window.hakonePhase2StaticDB||{}).map(Number).filter(y=>Array.from({length:10},(_,i)=>window.hakonePhase2StaticDB[y]?.[i+1]).every(r=>Array.isArray(r)&&r.length)).sort((a,b)=>b-a)[0]||null;
  const ranks=()=> (typeof teams!=='undefined'?teams:[]).filter(t=>t.name&&t.score!==null&&t.score!==undefined&&Number.isFinite(Number(t.score))).slice().sort((a,b)=>b.score-a.score).map((t,i)=>({name:t.name,score:Number(t.score),rank:i+1}));
  const rows=(y,l)=>(window.hakonePhase2StaticDB?.[y]?.[l]||[]).filter(r=>Number.isFinite(Number(r[1]))&&Number(r[1])>0&&!/学生連合|学連選抜|オープン/.test(r[2])).slice().sort((a,b)=>Number(a[1])-Number(b[1]));
  const parseTime=t=>{const p=String(t??'').split(':').map(Number);return p.length===3&&p.every(Number.isFinite)?p[0]*3600+p[1]*60+p[2]:null;};
  function sumTime(y,l,name){let t=0;for(let i=1;i<=l;i++){const r=rows(y,i).find(x=>x[2]===name);const n=r?parseTime(r[4]):null;if(n===null)return null;t+=n;}return t;}
  const gap=t=>t===null||!Number.isFinite(t)||t<0?'—':t===0?'トップ':'+'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  const fmt=v=>Number(v).toFixed(1);
  const shortName=n=>String(n).replace(/大学$|大學$/,'');
  const dateStart=Date.parse('2027-01-02T08:00:00+09:00');
  let data=[],year=null,selected=0,range=5,leg=1,paused=motion.matches,spotTimer=null,clockTimer=null,replayTimer=null,observer=null,root=null,spotHover=false;
  function linkList(array){return array.map(([n,d,r])=>'<button type="button" class="eh-link" data-route="'+r+'"><strong>'+n+'</strong><span>'+d+'</span></button>').join('');}
  function tickerMarkup(){
    const items=data.slice(0,10).map(t=>'<div class="eh-loop-item"><span>'+t.rank+'位</span>'+escape(shortName(t.name))+'<b>'+fmt(t.score)+'</b><span>点</span></div>').join('');
    return '<div class="eh-loop" aria-label="箱根2027予想 上位10校"><div class="eh-loop-title">2027 予想</div><div class="eh-loop-window" tabindex="0"><div class="eh-loop-track"><div class="eh-loop-group">'+items+'</div><div class="eh-loop-group" aria-hidden="true">'+items+'</div></div></div><button type="button" id="eh-motion" class="eh-icon-btn eh-loop-control" aria-label="'+(paused?'アニメーションを再開':'アニメーションを停止')+'" aria-pressed="'+paused+'">'+(paused?'▶':'Ⅱ')+'</button></div>';
  }
  function timerMarkup(){return ['日','時間','分','秒'].map((n,i)=>'<div class="eh-time"><strong id="eh-time'+i+'">--</strong><small>'+n+'</small></div>').join('');}
  function replayMarkup(){
    if(!year)return '';
    return '<section class="eh-reveal"><div class="eh-section-title"><h2>箱根駅伝・レースリプレイ</h2><button class="eh-ghost" data-route="history">過去大会データ</button></div><div class="eh-history-card"><div class="eh-replay-top"><div><h3 class="eh-replay-head">'+year+'年大会の通過順位を再生</h3><div class="eh-replay-progress"><span id="eh-replay-progress" style="width:10%"></span></div><div class="eh-rail" aria-label="区間を選択">'+Array.from({length:10},(_,i)=>'<button type="button" data-eh-leg="'+(i+1)+'" aria-pressed="'+(i===0)+'">'+(i+1)+'区<small>'+(i===4?'山上り':i===5?'山下り':i<5?'往路':'復路')+'</small></button>').join('')+'</div><div class="eh-replay-controls"><button type="button" class="eh-icon-btn" id="eh-rprev" aria-label="前の区間">‹</button><button type="button" class="eh-primary" id="eh-rplay" aria-pressed="false">▶ 再生</button><button type="button" class="eh-icon-btn" id="eh-rnext" aria-label="次の区間">›</button></div><p class="eh-note">既存の公式区間成績DBから通過順位と累積タイム差を表示します。</p></div><div class="eh-replay-result"><div class="eh-card-top"><h3 id="eh-leg-title">1区終了時点</h3></div><div id="eh-replay-rows"></div></div></div></div></section>';
  }
  templates.home=function(){
    data=ranks();year=latestYear();selected=0;range=5;leg=1;
    return '<section class="container ea-home eh-home'+(paused?' eh-paused':'')+'" id="eh-home"><section class="eh-hero" aria-label="箱根駅伝2027"><img class="eh-hero-photo" src="home-hero-stable.jpg?v=20260908-direct2" alt="大学駅伝のスタートを描いたイラスト" fetchpriority="high"><div class="eh-hero-shine" aria-hidden="true"></div><div class="eh-hero-copy"><p class="eh-event">第103回東京箱根間往復大学駅伝競走</p><h1>箱根駅伝<span>2027</span></h1><p class="eh-hero-date">2027年1月2日・3日</p><div class="eh-hero-actions"><button class="eh-primary" type="button" data-route="prediction">最新の順位予想</button><button class="eh-ghost" type="button" data-route="history">大会データ・区間記録</button></div></div><aside class="eh-count-card"><p class="eh-count-label" id="eh-count-label">往路スタートまで（1月2日 8:00）</p><div class="eh-timer" aria-label="大会までのカウントダウン">'+timerMarkup()+'</div><dl class="eh-coursefacts"><div><dt>217.1<span style="font-size:12px">km</span></dt><dd>総距離</dd></div><div><dt>10</dt><dd>区間</dd></div><div><dt>20</dt><dd>出場大学</dd></div></dl></aside></section>'+tickerMarkup()+(data.length?'<section class="eh-reveal"><div class="eh-section-title"><h2>箱根2027 戦力分析</h2><button type="button" class="eh-ghost" data-route="prediction">全大学を比較</button></div><div class="eh-board"><article class="eh-spot" id="eh-spot"><div class="eh-spot-top"><span>注目チーム</span><span id="eh-spot-count"></span></div><div id="eh-spot-content" class="eh-spot-content"></div><div class="eh-spot-controls"><div class="eh-spot-dots" id="eh-spot-dots" aria-label="注目チームを選択"></div><div class="eh-spot-arrows"><button class="eh-icon-btn" id="eh-sprev" type="button" aria-label="前の大学">‹</button><button class="eh-icon-btn" id="eh-snext" type="button" aria-label="次の大学">›</button></div></div></article><article class="eh-table-card"><div class="eh-card-top"><h3>総合戦力ランキング</h3><div class="eh-segments" aria-label="表示する大学数"><button type="button" data-eh-range="5" aria-pressed="true">TOP 5</button><button type="button" data-eh-range="10" aria-pressed="false">TOP 10</button><button type="button" data-eh-range="20" aria-pressed="false">全校</button></div></div><div id="eh-ranks" class="eh-ranks"></div><p class="eh-note">20項目・100点満点のモデル評価。大学を選ぶと注目チームが切り替わります。</p></article></div></section>':'')+replayMarkup()+'<section class="eh-reveal"><div class="eh-section-title"><h2>データベース</h2></div><div class="eh-links-card"><div class="eh-link-groups"><div><h3>大会・順位予想</h3><div class="eh-links">'+linkList(links.race)+'</div></div><div><h3>選手・記録会</h3><div class="eh-links">'+linkList(links.athletes)+'</div></div></div></div></section></section>';
  };
  const $=id=>document.getElementById(id);
  function updateClock(){
    if(!root?.isConnected)return;
    const remain=Math.max(0,Math.floor((dateStart-Date.now())/1000));
    const nums=[Math.floor(remain/86400),Math.floor(remain/3600)%24,Math.floor(remain/60)%60,remain%60];
    nums.forEach((v,i)=>{const el=$('eh-time'+i);const next=String(v).padStart(2,'0');if(el&&el.textContent!==next){el.textContent=next;if(!paused&&!motion.matches&&el.animate)el.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:190});}});
    if(!remain&&$('eh-count-label'))$('eh-count-label').textContent='往路スタート時刻を迎えました';
  }
  function paintRanks(){
    const host=$('eh-ranks');if(!host)return;
    host.innerHTML=data.slice(0,range).map((t,i)=>'<button type="button" class="eh-rankbtn" data-eh-team="'+i+'" aria-pressed="'+(i===selected)+'" style="--eh-team:'+color(t.name)+';--eh-percent:'+Math.max(0,Math.min(100,t.score))+'%"><span class="eh-pos">'+t.rank+'</span><span class="eh-name">'+escape(t.name)+'<span class="eh-gauge"><i></i></span></span><span class="eh-points">'+fmt(t.score)+'</span></button>').join('');
    root.querySelectorAll('[data-eh-range]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ehRange)===range)));
  }
  function paintSpot(animate=true){
    const t=data[selected],host=$('eh-spot-content'),spot=$('eh-spot');if(!t||!host||!spot)return;
    const prior=year?rows(year,10).find(r=>r[2]===t.name):null;
    spot.style.setProperty('--eh-team',color(t.name));
    const spotCount=$('eh-spot-count');if(spotCount)spotCount.textContent=t.rank+' / '+data.length;
    const detail=prior?year+'年 箱根駅伝 総合'+prior[1]+'位':'前大会の総合順位は記録ページで確認';
    host.innerHTML='<div class="eh-spot-rank"><b>'+t.rank+'</b>位予想</div><h3>'+escape(t.name)+'</h3><div class="eh-score">'+fmt(t.score)+' <small>/ 100点</small></div><div class="eh-spot-meter"><span style="--eh-score:'+Math.max(0,Math.min(100,t.score))+'%"></span></div><div class="eh-spot-detail">'+escape(detail)+'</div>';
    if(animate&&!paused&&!motion.matches&&host.animate)host.animate([{opacity:0,transform:'translateX(9px)'},{opacity:1,transform:'translateX(0)'}],{duration:330,easing:'ease-out'});
    const dots=$('eh-spot-dots');if(dots)dots.innerHTML=data.slice(0,5).map((r,i)=>'<button type="button" class="eh-dot" data-eh-dot="'+i+'" aria-label="'+escape(r.name)+'" aria-current="'+(i===selected)+'"></button>').join('');
    root.querySelectorAll('[data-eh-team]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ehTeam)===selected)));
  }
  function stopSpot(){if(spotTimer!==null){clearInterval(spotTimer);spotTimer=null;}}
  function startSpot(){
    stopSpot();
    if(paused||motion.matches||!root?.isConnected||data.length<2)return;
    spotTimer=setInterval(()=>{if(!root?.isConnected){stopSpot();return;}if(document.hidden||spotHover||$('eh-spot')?.contains(document.activeElement)||$('eh-ranks')?.contains(document.activeElement))return;selected=(selected+1)%Math.min(5,data.length);paintSpot();},6000);
  }
  function drawReplay(){
    if(!year||!root?.isConnected||!$('eh-replay-rows'))return;
    const list=rows(year,leg),lead=list.length?sumTime(year,leg,list[0][2]):null;
    $('eh-leg-title').textContent=leg+'区終了時点';
    $('eh-replay-progress').style.width=leg*10+'%';
    root.querySelectorAll('[data-eh-leg]').forEach(b=>{const n=Number(b.dataset.ehLeg);b.setAttribute('aria-pressed',String(n===leg));b.classList.toggle('eh-done',n<leg);});
    $('eh-replay-rows').innerHTML=list.slice(0,5).map(r=>{const t=sumTime(year,leg,r[2]);return '<div class="eh-replay-row" style="--eh-team:'+color(r[2])+'"><strong>'+escape(r[1])+'</strong><span class="eh-replay-team">'+escape(r[2])+'</span><span>'+gap(t===null||lead===null?null:t-lead)+'</span></div>';}).join('')||'<p class="eh-note">区間データがありません。</p>';
    $('eh-rprev').disabled=leg===1;$('eh-rnext').disabled=leg===10;
  }
  function stopReplay(){if(replayTimer!==null){clearInterval(replayTimer);replayTimer=null;}const b=$('eh-rplay');if(b){b.textContent='▶ 再生';b.setAttribute('aria-pressed','false');}}
  function playReplay(){if(replayTimer!==null){stopReplay();return;}if(leg===10){leg=1;drawReplay();}$('eh-rplay').textContent='Ⅱ 一時停止';$('eh-rplay').setAttribute('aria-pressed','true');replayTimer=setInterval(()=>{if(!root?.isConnected||leg>=10){stopReplay();return;}leg++;drawReplay();if(leg===10)stopReplay();},1000);}
  function syncMotion(){if(!root)return;root.classList.toggle('eh-paused',paused);const b=$('eh-motion');if(b){b.textContent=paused?'▶':'Ⅱ';b.setAttribute('aria-label',paused?'アニメーションを再開':'アニメーションを停止');b.setAttribute('aria-pressed',String(paused));}if(paused){stopSpot();stopReplay();}else startSpot();}
  function mount(){
    root=$('eh-home');if(!root)return;
    updateClock();clockTimer=setInterval(updateClock,1000);
    paintRanks();paintSpot(false);drawReplay();syncMotion();
    const spot=$('eh-spot');if(spot){spot.addEventListener('pointerenter',()=>{spotHover=true;});spot.addEventListener('pointerleave',()=>{spotHover=false;});}
    if(!motion.matches&&typeof IntersectionObserver==='function'){observer=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('eh-in');observer?.unobserve(e.target);}});},{threshold:.12});root.querySelectorAll('.eh-reveal').forEach(el=>observer.observe(el));}
  }
  function unmount(){stopSpot();stopReplay();if(clockTimer!==null)clearInterval(clockTimer);clockTimer=null;observer?.disconnect();observer=null;root=null;spotHover=false;}
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!root?.isConnected||!b||!root.contains(b))return;
    if(b.id==='eh-motion'){paused=!paused;syncMotion();}
    if(b.dataset.ehRange!==undefined){range=Number(b.dataset.ehRange);if(selected>=range)selected=0;paintRanks();paintSpot(false);}
    if(b.dataset.ehTeam!==undefined||b.dataset.ehDot!==undefined){selected=Number(b.dataset.ehTeam??b.dataset.ehDot);paintSpot();startSpot();}
    if(b.id==='eh-sprev'||b.id==='eh-snext'){selected=(selected+(b.id==='eh-snext'?1:-1)+data.length)%data.length;if(selected>=range){range=selected<10?10:20;paintRanks();}paintSpot();startSpot();}
    if(b.dataset.ehLeg!==undefined){stopReplay();leg=Number(b.dataset.ehLeg);drawReplay();}
    if(b.id==='eh-rprev'||b.id==='eh-rnext'){stopReplay();leg=Math.min(10,Math.max(1,leg+(b.id==='eh-rnext'?1:-1)));drawReplay();}
    if(b.id==='eh-rplay')playReplay();
  });
  motion.addEventListener?.('change',e=>{paused=e.matches;syncMotion();});
  const previousRender=render;
  render=function(route='home'){unmount();const result=previousRender(route);if(route==='home')mount();return result;};
  if(!location.hash||location.hash==='#home')render('home');
})();
