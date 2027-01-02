// Unified Hakone section DB viewer v4
// 1994-2026: generated static DB with recalculated passing ranks
(() => {
  const YEARS = new Set(Object.keys(window.hakonePhase2StaticDB||{}).map(Number));
  let currentYear = 2026;

  const sectionRecords = {
    1:{time:'1:00:28', athlete:'青木 瑠郁', university:'國學院大學', edition:'第102回', year:2026},
    2:{time:'1:05:09', athlete:'キムタイ', university:'城西大学', edition:'第102回', year:2026},
    3:{time:'0:59:25', athlete:'イェゴン・ヴィンセント', university:'東京国際大学', edition:'第96回', year:2020},
    4:{time:'1:00:00', athlete:'イェゴン・ヴィンセント', university:'東京国際大学', edition:'第99回', year:2023},
    5:{time:'1:07:16', athlete:'黒田 朝日', university:'青山学院大学', edition:'第102回', year:2026},
    6:{time:'0:56:47', athlete:'野村 昭夢', university:'青山学院大学', edition:'第101回', year:2025},
    7:{time:'1:00:43', athlete:'佐藤 圭汰', university:'駒澤大学', edition:'第101回', year:2025},
    8:{time:'1:03:45', athlete:'塩出 翔太', university:'青山学院大学', edition:'第102回', year:2026},
    9:{time:'1:07:15', athlete:'中村 唯翔', university:'青山学院大学', edition:'第98回', year:2022},
    10:{time:'1:07:31', athlete:'佐藤 圭汰', university:'駒澤大学', edition:'第102回', year:2026}
  };

  function edition(year){ return year-1924; }
  function timeSeconds(time=''){
    const p=String(time).split(':').map(Number);
    if(p.length===3 && p.every(Number.isFinite)) return p[0]*3600+p[1]*60+p[2];
    if(p.length===2 && p.every(Number.isFinite)) return p[0]*60+p[1];
    return Number.POSITIVE_INFINITY;
  }
  function rawRows(year, section){
    const db=window.hakonePhase2StaticDB||{};
    const generated=db?.[year]?.[section]||[];
    if(generated.length) return generated;
    if(year===2026 && typeof hakone2026SectionDB!=='undefined') return hakone2026SectionDB[section]||[];
    return [];
  }
  function sortedRows(year, section){ return [...rawRows(year,section)].sort((a,b)=>timeSeconds(a[4])-timeSeconds(b[4])); }
  function recordCard(section){
    const r=sectionRecords[section];
    if(!r) return '';
    return `<div class="section-record-card" style="margin:14px 0 16px;padding:14px 16px;border:1px solid #d8e5f1;border-radius:12px;background:#f6fbff;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><strong style="color:#0b376d">🏅 ${section}区 区間記録</strong><span style="font-size:20px;font-weight:900;color:#0b376d">${r.time}</span><span>${r.athlete}（${r.university}）</span><small style="color:#6f8196">${r.edition}・${r.year}年 / 現行コース基準</small></div>`;
  }
  function renderSection(year, section, showTabs=true){
    const rows=sortedRows(year,section);
    const event=window.hakoneOfficialOverallDB?.[year];
    const officialSource=event?.sectionSources?.[section];
    if(!rows.length&&event?.phase==='outward')return `<div class="notice">${year}年大会の${section}区は復路の結果待ちです。</div>`;
    const description=officialSource?'区間順位と中継所での累計順位を掲載しています。':'区間順位と、1区から当該区間までの累積タイムから再計算した通過順位を掲載しています。';
    const source=officialSource||officialSectionUrl(year,section);
    return `<div class="section-results"><div class="section-db-head"><div><h2>第${edition(year)}回 ${year}年 箱根駅伝 ${section}区</h2><p class="muted">${description}</p></div><a href="${source}" target="_blank" rel="noopener noreferrer">${officialSource?'日テレの記録速報':'公式区間記録'}</a></div>${showTabs?`<div class="tabs section-tabs">${Array.from({length:10},(_,i)=>`<button class="tab ${i+1===section?'active':''}" data-hakone-unified-section="${i+1}">${i+1}区</button>`).join('')}</div>`:''}${recordCard(section)}${rows.length?`<div class="table-wrap"><table><thead><tr><th>区間順位</th><th>通過順位</th><th>大学</th><th>選手</th><th>区間タイム</th></tr></thead><tbody>${rows.map(r=>{const ref=r[0]==='参考';return `<tr class="${ref?'reference-row':''}"><td><strong>${ref?'参考':r[0]}</strong></td><td>${ref?'参考':r[1]}</td><td>${r[2]}</td><td><strong>${r[3]}</strong></td><td>${r[4]}</td></tr>`;}).join('')}</tbody></table></div>`:`<div class="notice">この区間のデータが見つかりません。</div>`}<div class="notice">${officialSource?'中継所での累計順位は日テレの記録速報に基づきます。':'<strong>通過順位:</strong> その区間までの区間タイム累積値で順位を再計算しています。'}順位対象外のチームは「参考」と表示します。</div></div>`;
  }

  hakoneDetailedHistory=function(year,section=1,{showTabs=true}={}){ year=Number(year); if(YEARS.has(year)){currentYear=year; return renderSection(year,section,showTabs);} return ''; };
  document.addEventListener('click',e=>{const btn=e.target.closest('[data-hakone-unified-section]'); if(!btn)return; const section=Number(btn.dataset.hakoneUnifiedSection); const host=document.querySelector('#hakoneDetailedHistory'); if(host)host.innerHTML=renderSection(currentYear,section);});
})();
