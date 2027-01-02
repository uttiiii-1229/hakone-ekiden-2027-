// 過去大会を箱根専用にし、出雲・全日本を独立ページへ分離
(() => {
  const hakoneHistoryState={year:hakoneOverallYears()[0]||2026,section:1};
  const raceState={izumo:{year:2026},zennihon:{year:2026},newyear:{year:2026,section:1}};
  const sectionCounts={hakone:10,izumo:6,zennihon:8,newyear:7};
  const raceMeta={izumo:{title:'出雲駅伝',subtitle:'出雲全日本大学選抜駅伝競走',icon:'⚡'},zennihon:{title:'全日本大学駅伝',subtitle:'秩父宮賜杯 全日本大学駅伝対校選手権大会',icon:'🏃'},newyear:{title:'ニューイヤー駅伝',subtitle:'全日本実業団対抗駅伝競走大会',icon:'🏃'}};

  function normalizeTeam(name=''){
    const n=String(name).trim();
    return ['國學院大學學','國學院大学','國學院大','国学院大学','国学院大'].includes(n)?'國學院大學':n;
  }
  function teamKey(name=''){
    return normalizeTeam(name).normalize('NFKC').replace(/[\s　]+/g,'').replace(/大學/g,'大学').replace(/大学$/,'').replace(/大$/,'');
  }
  function esc(v=''){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function cleanAthlete(name=''){const s=String(name).trim();return s.replace(/\s*\([1-5]\)\s*.*$/,'').trim()||s;}
  function rankLabel(v){return (v===null||v===undefined||v==='')?'—':v;}
  function hakoneOverallYears(){return [...new Set([...Object.keys(window.hakoneOfficialOverallDB||{}),...Object.keys(window.hakonePhase2StaticDB||{}),...Object.keys(window.hakoneDigestVideos||{})])].map(Number).sort((a,b)=>b-a);}
  function years(race){if(race==='newyear')return Object.keys(window.newyearEkidenDB).map(Number).sort((a,b)=>b-a);const last=2026;return Array.from({length:last-2007+1},(_,i)=>last-i);}
  function edition(race,year){return year-({izumo:1988,zennihon:1968,newyear:1956}[race]);}
  function hakoneOfficial(year){return window.hakoneOfficialOverallDB?.[year]||null;}
  function getData(race,year){return (race==='newyear'?window.newyearEkidenDB:window.threeEkidenStandingsDB?.[race])?.[year]||null;}

  function sectionRows(race,year,team){
    const key=teamKey(team),out=[];
    if(race==='hakone'){
      const db=window.hakonePhase2StaticDB?.[year]||{};
      for(let sec=1;sec<=10;sec++){
        const hit=(db?.[sec]||[]).find(r=>teamKey(r?.[2])===key);
        if(hit) out.push({section:sec,athlete:hit?.[3]||'—',rank:hit?.[0],time:hit?.[4]||'—'});
      }
      return out;
    }
    const db=race==='newyear'?getData(race,year):window.threeEkidenSectionsDB?.[race]?.[year];
    if(!db||db.status!=='開催') return out;
    for(let sec=1;sec<=sectionCounts[race];sec++){
      const hit=(db?.sections?.[sec]||[]).find(r=>teamKey(r?.team)===key);
      if(hit) out.push({section:sec,athlete:cleanAthlete(hit?.athlete||'—'),rank:hit?.rank,time:hit?.time||'—'});
    }
    return out;
  }
  function teamButton(race,year,team){
    return `<button type="button" class="race-team-detail-button" data-race-team-detail="${encodeURIComponent(team)}" data-race-kind="${race}" data-race-year="${year}" aria-expanded="false">${esc(normalizeTeam(team))}</button>`;
  }
  function detailRow(race,year,team,colspan){
    const rows=sectionRows(race,year,team);
    const body=rows.length?`<div class="race-team-detail"><div class="race-team-detail-head"><strong>${esc(normalizeTeam(team))}</strong><span>${year}年 区間別成績</span></div><div class="table-wrap"><table class="race-team-detail-table"><thead><tr><th>区間</th><th>選手</th><th>区間順位</th><th>タイム</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${r.section}区</strong></td><td>${esc(r.athlete)}</td><td>${esc(rankLabel(r.rank))}</td><td>${esc(r.time||'—')}</td></tr>`).join('')}</tbody></table></div></div>`:`<div class="race-team-detail"><strong>${esc(normalizeTeam(team))}</strong><div class="notice">この大会の区間別選手データを確認できませんでした。</div></div>`;
    return `<tr class="race-team-detail-row" hidden><td colspan="${colspan}">${body}</td></tr>`;
  }

  function hakoneOverallResult(year){
    const d=hakoneOfficial(year);
    if(!d)return `<div class="notice">${year}年の総合・往路・復路データは登録されていません。${window.hakoneDigestVideos?.[year]?` <a href="https://www.ntv.co.jp/hakone/backnumber/${year-1924}/" target="_blank" rel="noopener noreferrer">日テレ公式の大会ページ</a>`:''}</div>`;
    if(d.status!=='開催')return `<div class="notice"><strong>第${d.edition}回（${year}年）:</strong> ${d.status}</div>`;
    const rs=d.results||[];
    if(d.phase==='outward')return hakoneOutwardResult(year,d);
    const winner=rs.find(r=>r.rank===1)||rs[0];
    const rows=rs.map(r=>{const ref=r.rank==='参考'||r.outwardRank==='参考'||r.returnRank==='参考';return `<tr class="${ref?'reference-row':''}"><td><strong>${rankLabel(r.rank)}</strong></td><td>${teamButton('hakone',year,r.team)}</td><td>${r.time||'—'}</td><td>${rankLabel(r.outwardRank)}</td><td>${r.outwardTime||'—'}</td><td>${rankLabel(r.returnRank)}</td><td>${r.returnTime||'—'}</td></tr>${detailRow('hakone',year,r.team,7)}`;}).join('');
    return `<div class="race-page-summary"><div class="race-summary-card"><small>大会</small><strong>第${d.edition}回・${year}年</strong></div><div class="race-summary-card"><small>総合優勝</small><strong>${normalizeTeam(winner?.team||'—')}</strong></div><div class="race-summary-card"><small>総合タイム</small><strong>${winner?.time||'—'}</strong></div><div class="race-summary-card"><small>出場チーム</small><strong>${rs.length}チーム</strong></div></div><div class="table-wrap"><table><thead><tr><th>総合順位</th><th>大学・チーム</th><th>総合タイム</th><th>往路順位</th><th>往路タイム</th><th>復路順位</th><th>復路タイム</th></tr></thead><tbody>${rows}</tbody></table></div><div class="notice">大学名をタップすると、その大会の各区間の選手・区間順位・タイムを表示します。${d.source?` <a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">公式大会記録</a>`:''}</div>`;
  }
  function hakoneOutwardResult(year,d){
    const winner=d.results.find(row=>row.outwardRank===1);
    const rows=d.results.map(row=>`<tr class="${row.outwardRank==='参考'?'reference-row':''}"><td><strong>${rankLabel(row.outwardRank)}</strong></td><td>${teamButton('hakone',year,row.team)}</td><td>${esc(row.outwardTime)}</td></tr>${detailRow('hakone',year,row.team,3)}`).join('');
    return `<div class="race-page-summary">
      <div class="race-summary-card"><small>大会</small><strong>第${d.edition}回・${year}年</strong></div>
      <div class="race-summary-card"><small>往路優勝</small><strong>${esc(winner.team)}</strong></div>
      <div class="race-summary-card"><small>往路タイム</small><strong>${esc(winner.outwardTime)}</strong></div>
    </div>
    <div class="notice">1月2日の往路結果です。総合・復路順位は復路終了後に確定します。関東学生連合は参考記録です。 <a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">日テレの記録速報</a></div>
    <div class="table-wrap"><table><thead><tr><th>往路順位</th><th>大学・チーム</th><th>往路タイム</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function hakoneOverallHeading(year){
    return hakoneOfficial(year)?.phase==='outward'?'往路順位':'総合・往路・復路順位';
  }

  function hakoneSectionContent(){
    const {year,section}=hakoneHistoryState;
    return hakoneDetailedHistory(year,section,{showTabs:false})
      || `<div class="notice">${year}年の${section}区はサイトに区間成績を収録していません。</div>`;
  }
  function hakoneHistoricalContent(){
    return hakoneSectionContent()+renderHakoneAlltimeTop10(hakoneHistoryState.section);
  }
  function updateHakoneHistory({year=hakoneHistoryState.year,section=hakoneHistoryState.section},fromReplay=false){
    const host=document.querySelector('#hakone-history');
    if(!host)return;
    const changedYear=year!==hakoneHistoryState.year;
    if(!changedYear&&section===hakoneHistoryState.section)return;
    Object.assign(hakoneHistoryState,{year,section});
    if(changedYear){
      host.querySelector('#hakone-overall-heading').textContent=hakoneOverallHeading(year);
      host.querySelector('#hakone-overall-result').innerHTML=hakoneOverallResult(year);
    }
    host.querySelector('#hakoneDetailedHistory').innerHTML=hakoneHistoricalContent();
    host.querySelector('#hakone-digest').innerHTML=window.hakoneDigestMarkup(year,section);
    host.querySelectorAll('[data-history-section]').forEach(button=>{
      const selected=Number(button.dataset.historySection)===section;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('active',selected);
    });
    document.dispatchEvent(new CustomEvent('hakone-history-change',{detail:{year,section,fromReplay}}));
  }
  window.hakoneHistorySelection={
    current:()=>({...hakoneHistoryState}),
    replay:section=>updateHakoneHistory({section},true)
  };

  historyTemplate=function(){
    const years=hakoneOverallYears(),{year,section}=hakoneHistoryState;
    return `<section class="container page" id="hakone-history">
      <div class="page-header"><h1>箱根駅伝 過去大会</h1></div>
      <div class="hakone-history-controls">
        <div class="year-select-control"><label for="hakoneHistoryYear">大会年</label><select class="year-select" id="hakoneHistoryYear">${years.map(y=>`<option value="${y}"${y===year?' selected':''}>${y}年${hakoneOfficial(y)?.edition?`（第${hakoneOfficial(y).edition}回）`:'（動画）'}</option>`).join('')}</select></div>
        <div class="hakone-history-legs" role="group" aria-label="区間">${Array.from({length:10},(_,i)=>`<button type="button" class="tab${i+1===section?' active':''}" data-history-section="${i+1}" aria-pressed="${i+1===section}">${i+1}区</button>`).join('')}</div>
      </div>
      <section id="hakone-digest" class="hakone-digest" aria-labelledby="hakone-digest-title">${window.hakoneDigestMarkup(year,section)}</section>
      <div id="hakoneDetailedHistory">${hakoneHistoricalContent()}</div>
      <section id="hakone-overall" aria-labelledby="hakone-overall-heading"><h2 id="hakone-overall-heading">${hakoneOverallHeading(year)}</h2><div id="hakone-overall-result">${hakoneOverallResult(year)}</div></section>
      <div id="hakone-replay-slot"></div>
    </section>`;
  };
  templates.history=historyTemplate;


  function zennihon2026Note(d){return `<div class="notice"><strong>2026年 結果速報・公式照合前</strong><p>${esc(d.updated)} 更新。全27チーム・全8区間を掲載。日刊スポーツ掲載 ${esc(d.published)}。総合タイムは区間速報の合算で、1〜15位は月陸掲載順位、16位以下は累計タイムによる暫定順位です。中央・駒澤は同タイムですが掲載順位に従っています。日本学連選抜・東海学連選抜はOPNです。</p><a href="${esc(d.overallSource)}" target="_blank" rel="noopener">月陸・総合結果</a> ／ <a href="${esc(d.source)}" target="_blank" rel="noopener">日刊スポーツ・全区間速報</a></div><article class="data-card"><h2>大会の振り返り</h2><p>早稲田大学が5:03:31の大会新で16年ぶりに優勝し、出雲との2冠。2区・3区・5区・8区の4区間で区間賞を獲得しました。2区は増子陽太と帝京・楠岡由浩が同着区間賞。工藤慎作は8区56:20で日本人最高を更新。國學院大學が2位、創価大学は終盤に順位を上げ3位、大東文化大学は7位でシード権を獲得しました。</p></article>`;}
  function newyearSectionResults(d){
    const selected=raceState.newyear.section;
    const buttons=Object.keys(d.sections).map(n=>`<button type="button" class="tab ${Number(n)===selected?'active':''}" data-newyear-section="${n}" aria-pressed="${Number(n)===selected}">${n}区</button>`).join('');
    const rows=d.sections[selected].map(r=>`<tr><td>${esc(r.rank)}</td><td>${esc(r.athlete)}</td><td>${esc(r.team)}</td><td>${esc(r.time)}</td></tr>`).join('');
    return `<section class="data-card"><h2>全選手区間成績</h2><div class="tabs" role="group" aria-label="区間">${buttons}</div><div class="table-wrap"><table><thead><tr><th>区間順位</th><th>選手</th><th>チーム</th><th>タイム</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  function raceResult(race,year){
    const d=getData(race,year),m=raceMeta[race],ed=edition(race,year);
    if(!d)return `<div class="notice">${year}年のデータは登録されていません。</div>`;
    if(d.status!=='開催')return `<div class="notice"><strong>${m.title} 第${ed}回（${year}年）:</strong> ${d.status}</div>`;
    const rs=d.results||[];
    const resultNote=race==='zennihon'&&year===2009?`<div class="notice"><strong>2009年・第41回 公式記録照合済み</strong><p>総合25大学と東海学連選抜（OPN）、全8区間を掲載。通過順位は日本学連の公式掲載値です。区間順位は同公式HTMLの掲載値（OPNを含む参考順位）に従っています。</p><a href="https://www.iuau.jp/ev2009/41zennichi/skh.htm" target="_blank" rel="noopener">日本学生陸上競技連合・公式結果</a></div>`:race==='izumo'&&year===2026?`<div class="notice"><strong>${d.provisional?'速報（公式照合前）':'公式確定'}</strong><p>${esc(d.updated||'')} 更新。全22チーム・全6区を掲載。${d.provisional?'公式結果公開後に走者・順位・タイムを突合し、相違があれば修正します。':''} 中国四国学連選抜はオープン参加（OPN）。</p><a href="${esc(d.source)}" target="_blank" rel="noopener">総合成績の出典</a> ／ <a href="${esc(window.threeEkidenSectionsDB?.izumo?.[year]?.source||'https://www.izumo-ekiden.jp/record/index.html')}" target="_blank" rel="noopener">区間成績の出典</a></div><article class="data-card"><h2>大会の振り返り</h2><p>早稲田大学が2:05:56で優勝。2区・4区・5区・6区の4区間で区間賞を獲得し、國學院大學、アイビーリーグ選抜が続きました。</p></article>`:race==='zennihon'&&year===2026?zennihon2026Note(d):'';
    const rows=rs.map(r=>`<tr class="${r.rank==='OPN'||r.rank==='参考'?'reference-row':''}"><td><strong>${r.rank}</strong></td><td>${teamButton(race,year,r.team)}</td><td>${r.time}</td></tr>${detailRow(race,year,r.team,3)}`).join('');
    const isNewyear=race==='newyear';
    const winnerTime=isNewyear?`<div class="race-summary-card"><small>総合タイム</small><strong>${esc(rs[0]?.time||'—')}</strong></div>`:'';
    const source=isNewyear?` <a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">公式大会記録</a>`:'';
    return `${resultNote}<div class="race-page-summary"><div class="race-summary-card"><small>大会</small><strong>第${ed}回・${year}年</strong></div><div class="race-summary-card"><small>優勝</small><strong>${normalizeTeam(rs[0]?.team||'—')}</strong></div>${winnerTime}<div class="race-summary-card"><small>出場チーム</small><strong>${rs.length}チーム</strong></div></div><div class="table-wrap"><table><thead><tr><th>総合順位</th><th>${isNewyear?'チーム':'大学・チーム'}</th><th>総合タイム</th></tr></thead><tbody>${rows}</tbody></table></div><div class="notice">${isNewyear?'チーム名':'大学名'}をタップすると、その大会の各区間の選手・区間順位・タイムを表示します。${source}</div>${isNewyear?newyearSectionResults(d):''}`;
  }
  function racePage(race){
    const st=raceState[race],m=raceMeta[race],ys=years(race);
    return `<section class="container page race-page" id="race-page-${race}"><div class="page-header"><h1>${m.icon} ${m.title}</h1><p>${m.subtitle}の過去大会結果を独立して掲載。年度ごとの全出場チーム総合成績を確認できます。</p></div><div class="year-select-control"><label for="${race}YearSelect">年度</label><select class="year-select" id="${race}YearSelect" data-race-year-select data-race-page="${race}"><option value="" disabled>年を選択</option>${ys.map(y=>`<option value="${y}" ${y===st.year?'selected':''}>${y}年</option>`).join('')}</select></div><div id="race-result-${race}">${raceResult(race,st.year)}</div></section>`;
  }
  templates.izumo=()=>racePage('izumo');
  templates.zennihon=()=>racePage('zennihon');
  templates.newyear=()=>racePage('newyear');

  function rerenderRace(race){const host=document.querySelector(`#race-page-${race}`);if(!host)return;const wrap=document.createElement('div');wrap.innerHTML=racePage(race);host.replaceWith(wrap.firstElementChild);}

  document.addEventListener('click',e=>{
    const historySection=e.target.closest('[data-history-section]');
    if(historySection){updateHakoneHistory({section:Number(historySection.dataset.historySection)});return;}
    const newyearSection=e.target.closest('[data-newyear-section]');
    if(newyearSection){
      const state=raceState.newyear;
      state.section=Number(newyearSection.dataset.newyearSection);
      newyearSection.closest('section').outerHTML=newyearSectionResults(getData('newyear',state.year));
      document.querySelector('[data-newyear-section][aria-pressed="true"]')?.focus();
      return;
    }
    const btn=e.target.closest('[data-race-team-detail]');
    if(btn){
      const table=btn.closest('table');
      table?.querySelectorAll('[data-race-team-detail][aria-expanded="true"]').forEach(other=>{if(other!==btn){other.setAttribute('aria-expanded','false');const r=other.closest('tr')?.nextElementSibling;if(r?.classList.contains('race-team-detail-row'))r.hidden=true;}});
      const row=btn.closest('tr')?.nextElementSibling;
      if(row?.classList.contains('race-team-detail-row')){const open=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',String(open));row.hidden=!open;}
      return;
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='hakoneHistoryYear'){updateHakoneHistory({year:Number(e.target.value)});return;}
    const rsel=e.target.closest('[data-race-year-select]');
    if(rsel){const race=rsel.dataset.racePage;raceState[race].year=Number(rsel.value);rerenderRace(race);}
  });

  if(!document.getElementById('raceTeamDetailStyle')){
    const s=document.createElement('style');s.id='raceTeamDetailStyle';
    s.textContent='.izumo-live-team{margin:10px 0;border:1px solid #dce5ed;border-radius:10px;overflow:hidden}.izumo-live-team summary{padding:14px;min-height:44px;cursor:pointer;font-weight:700}.izumo-live-team summary small{font-weight:400;color:#607588}.izumo-live-sections{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px}.izumo-live-sections>div{padding:12px;background:#f3f7fa;border-radius:8px;overflow-wrap:anywhere}.izumo-live-sections span{color:#43586b}.izumo-live-ranks>div{display:grid;grid-template-columns:32px minmax(0,1fr) 72px;gap:8px;padding:10px 14px;border-top:1px solid #e5ecf2;overflow-wrap:anywhere}@media(max-width:680px){.izumo-live-sections{grid-template-columns:1fr}.izumo-live-ranks>div{padding:10px}}.race-team-detail-button{border:0;background:transparent;padding:2px 0;color:#174f7d;font:inherit;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.race-team-detail-button[aria-expanded="true"]{color:#0b376d}.race-team-detail-row>td{padding:0!important;background:#f7fafc}.race-team-detail{padding:14px 16px}.race-team-detail-head{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px}.race-team-detail-head span{font-size:.72rem;color:#718190}.race-team-detail-table{min-width:520px}@media(max-width:760px){.race-team-detail{padding:10px 8px}.race-team-detail-table{min-width:500px}.race-team-detail-button{text-align:left}}';
    document.head.appendChild(s);
  }

  const current=location.hash.replace('#','')||'home';
  if(['history','izumo','zennihon','newyear'].includes(current) && typeof render==='function')render(current);
})();

