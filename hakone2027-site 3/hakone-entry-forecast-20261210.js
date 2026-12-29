(() => {
  const entry = window.hakoneTeamEntry20261210;
  const meets = window.hakoneDecemberMeetIds.map(id => window.universityMeetResultsAutoDB.meets[id]);
  const seconds = time => time ? time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0) : Infinity;
  const esc = value => String(value ?? '—').replace(/[&<>"']/g,
    char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

  // Freeze the published December 10 forecast for the side-by-side comparison.
  const scoreRows = [
    {"team":"國學院大學","parts":[33.6,24,18.9,8.5,8],"note":"評価上位10人のうち、追加大会で確認できた走者は6人。前回の区間予想の10人は全員登録。","score":93},
    {"team":"青山学院大学","parts":[32.3,23.4,17.8,8,7],"note":"評価上位10人のうち、追加大会で確認できた走者は8人。前回の区間予想から登録外となった選手は折田 壮太。","score":88.5},
    {"team":"中央大学","parts":[32.9,22,17.8,8.3,7],"note":"評価上位10人のうち、追加大会で確認できた走者は10人。前回の区間予想の10人は全員登録。","score":88},
    {"team":"早稲田大学","parts":[32,22.4,15.5,9.1,9],"note":"評価上位10人のうち、追加大会で確認できた走者は4人。前回の区間予想から登録外となった選手は吉倉 ナヤブ直希。","score":88},
    {"team":"創価大学","parts":[32.1,19.7,17.2,9,7],"note":"評価上位10人のうち、追加大会で確認できた走者は9人。前回の区間予想から登録外となった選手は衣川 勇太、池邊 康太郎。","score":85},
    {"team":"駒澤大学","parts":[32.2,21.4,17,6.7,7],"note":"評価上位10人のうち、追加大会で確認できた走者は5人。前回の区間予想から登録外となった選手は菅谷 希弥。","score":84.3},
    {"team":"順天堂大学","parts":[31.1,23,15.9,6.4,7],"note":"評価上位10人のうち、追加大会で確認できた走者は3人。前回の区間予想の10人は全員登録。","score":83.4},
    {"team":"帝京大学","parts":[31,20,17,7.8,7],"note":"評価上位10人のうち、追加大会で確認できた走者は7人。前回の区間予想の10人は全員登録。","score":82.8},
    {"team":"大東文化大学","parts":[31.1,17.4,16.1,8.2,7],"note":"評価上位10人のうち、追加大会で確認できた走者は9人。前回の区間予想から登録外となった選手はエヴァンス キプロップ。","score":79.8},
    {"team":"東洋大学","parts":[30.7,18,15.4,6.4,7],"note":"評価上位10人のうち、追加大会で確認できた走者は9人。前回の区間予想の10人は全員登録。","score":77.5},
    {"team":"城西大学","parts":[29.7,18.4,14.8,7,7],"note":"評価上位10人のうち、追加大会で確認できた走者は7人。前回の区間予想から登録外となった選手は山本 聖也。","score":76.9},
    {"team":"日本大学","parts":[31.5,16.4,15.5,8.2,5],"note":"評価上位10人のうち、追加大会で確認できた走者は9人。前回の区間予想から登録外となった選手は片桐 禅太。","score":76.6},
    {"team":"東海大学","parts":[29.9,18,15.3,6.8,6],"note":"評価上位10人のうち、追加大会で確認できた走者は6人。前回の区間予想の10人は全員登録。","score":76},
    {"team":"中央学院大学","parts":[30.2,17,15.9,5.4,6],"note":"評価上位10人のうち、追加大会で確認できた走者は2人。前回の区間予想の10人は全員登録。","score":74.5},
    {"team":"専修大学","parts":[29.9,16,15.9,6.3,6],"note":"評価上位10人のうち、追加大会で確認できた走者は8人。前回の区間予想の10人は全員登録。","score":74.1},
    {"team":"山梨学院大学","parts":[30.6,16,14.2,6,6],"note":"評価上位10人のうち、追加大会で確認できた走者は6人。前回の区間予想の10人は全員登録。","score":72.8},
    {"team":"法政大学","parts":[28.8,15,14.2,6.4,6],"note":"評価上位10人のうち、追加大会で確認できた走者は9人。前回の区間予想の10人は全員登録。","score":70.4},
    {"team":"神奈川大学","parts":[29,14.3,13.9,5.7,6],"note":"評価上位10人のうち、追加大会で確認できた走者は4人。前回の区間予想から登録外となった選手は清水 陽永。","score":68.9},
    {"team":"日本体育大学","parts":[28.2,14,13.7,5.7,6],"note":"評価上位10人のうち、追加大会で確認できた走者は4人。前回の区間予想の10人は全員登録。","score":67.6},
    {"team":"東京農業大学","parts":[29.5,13.7,14.2,5.7,4],"note":"評価上位10人のうち、追加大会で確認できた走者は4人。前回の区間予想から登録外となった選手は内田 温規、梅原 悠良。前回予想で見込んだ山の経験者が登録外のため、山の評価を下げました。","score":67.1}
  ];

  const model=window.hakoneModelV1;
  const rankedRosters=Object.fromEntries(scoreRows.map(({team})=>[team,entry.teams[team]]));
  const sectionEntry=window.hakoneSectionEntry20261229;
  const openTeam='関東学生連合チーム';
  const sectionOptions={official:sectionEntry.teams,placementHints:sectionEntry.placementHints,referenceTeam:openTeam};
  const results=model.predict({...rankedRosters,[openTeam]:entry.teams[openTeam]},2027,model.collect(2027),sectionOptions);
  const predictions=results.filter(result=>result.team!==openTeam);
  const officialView={entry:sectionEntry,reference:results.find(result=>result.team===openTeam)};
  teams.splice(0,teams.length,...predictions.map(r=>({
    name:r.team, score:r.score, note:'2027年箱根駅伝の暫定戦力評価', tags:['12月29日更新','20項目評価']
  })));

  const rosterDistances = ['5000m', '10000m', 'ハーフマラソン'];

  function averageMark(marks, isHalf) {
    const unitsPerSecond = isHalf ? 1 : 100;
    const total = marks.reduce((sum, mark) => sum + Math.round(mark * unitsPerSecond), 0);
    return {count:marks.length, units:marks.length ? Math.round(total / marks.length) : null};
  }

  const rosterStats = Object.fromEntries(Object.entries(entry.teams).map(([team, roster]) => [
    team, rosterDistances.map((_, index) => {
      const marks = roster.map(p => seconds(p.marks[index])).filter(Number.isFinite).sort((a, b) => a - b);
      return [averageMark(marks, index === 2), averageMark(marks.slice(0, 10), index === 2)];
    })
  ]));

  for (const index of rosterDistances.keys()) {
    for (const group of [0, 1]) {
      const ranked = Object.entries(rosterStats)
        .filter(([team, stats]) => team !== openTeam && stats[index][group].units !== null)
        .map(([, stats]) => stats[index][group])
        .sort((a, b) => a.units - b.units);
      ranked.forEach((stat, position) => {
        const previous = ranked[position - 1];
        stat.rank = previous?.units === stat.units ? previous.rank : position + 1;
      });
    }
  }

  function averageTime(units, isHalf) {
    if (units === null) return '—';
    const unitsPerSecond = isHalf ? 1 : 100;
    const wholeSeconds = Math.floor(units / unitsPerSecond);
    const minutes = Math.floor(wholeSeconds / 60);
    const pad = value => String(value).padStart(2, '0');
    const secs = pad(wholeSeconds % 60);
    return isHalf
      ? `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${secs}`
      : `${minutes}:${secs}.${pad(units % 100)}`;
  }

  function rosterAverages(team) {
    const rows = rosterDistances.map((distance, index) => {
      const cells = rosterStats[team][index].map((stat,group) => {
        const rank = stat.rank ? ` <strong>${stat.rank}位</strong>` : '';
        return `<td>${averageTime(stat.units, index === 2)}${rank} <small>（${stat.count}人${group===0?`・欠損${entry.teams[team].length-stat.count}人`:''}）</small></td>`;
      });
      return `<tr><th scope="row">${distance}</th>${cells.join('')}</tr>`;
    });
    return `<div class="table-wrap"><table class="hakone-roster-averages" aria-label="${esc(team)}の登録選手の平均タイム">
      <thead><tr><th scope="col">種目</th><th scope="col">登録16人の平均</th><th scope="col">上位10人の平均</th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>`;
  }

  function rosterCard(team) {
    const [icon,color,ink,badge=color] = forecastTeamVisual20261012(team);
    const roster = entry.teams[team];
    return `<details class="hakone-ideal-team" style="--forecast-team-color:${color};--forecast-team-badge:${badge};--forecast-team-ink:${ink}">
      <summary><span class="forecast-team-identity"><span class="forecast-team-icon" aria-hidden="true">${esc(icon)}</span><strong>${esc(team)}</strong></span>
      <span class="hakone-ideal-open-label">${roster.length}人${team===openTeam?' · オープン参加':''} ▾</span></summary>
      <div class="hakone-ideal-body">${rosterAverages(team)}<div class="table-wrap"><table><thead><tr><th>選手</th><th>学年</th><th>5000m</th><th>10000m</th><th>ハーフ</th></tr></thead><tbody>
      ${roster.map(p => `<tr><td>${esc(p.name)}${p.university?`（${esc(p.university)}）`:''}</td><td>${p.grade}年</td>${p.marks.map(mark=>`<td>${esc(mark)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></div></details>`;
  }

  const previous = templates.prediction;
  templates.prediction = () => {
    const historical = previous();
    const archiveStart = historical.indexOf('<section class="hakone-ideal-orders hakone-current-orders">');
    const archive = archiveStart < 0 ? '' : historical.slice(archiveStart, historical.lastIndexOf('</section>'));
    return `<section class="container page forecast-refresh-page">
      <div class="page-header"><h1>2027 箱根駅伝予想</h1><p>12月29日更新。公式の区間エントリーから当日変更を予想し、最終オーダーと総合順位を再計算しました。</p></div>
      ${window.renderHakoneModelV1(model,predictions,scoreRows,officialView)}
      <section class="hakone-ideal-orders"><h2>公式チームエントリー</h2>
      <p>20大学と関東学生連合の各16人。タイムは12月10日発表の関東学連のチームエントリー資料に掲載された公認最高記録です。</p>
      <p>上位10人は種目ごとに記録の速い順で集計。記録欄が空欄の選手はその種目の平均から除き、集計人数と欠損数を表示します。順位は出場20大学の平均タイムを速い順に比較し、表示タイムが同じ場合は同順位です。関東学生連合は参考タイムを掲載します。</p>
      <div class="hakone-ideal-team-list">${Object.keys(entry.teams).map(rosterCard).join('')}</div>
      <p class="forecast-sources"><a href="${esc(entry.source)}" target="_blank" rel="noopener">関東学連のチームエントリー一覧</a></p></section>
      <details class="forecast-course-guide"><summary>12月10日時点の旧方式順位（保存版）</summary>
        ${forecastScoreCards20261012(scoreRows,hakoneScoreAxes20261012)}</details>
      <details class="forecast-course-guide"><summary>今回追加した大会・記録会</summary><p>大会によって、大学選手を中心とした確認済みの成績を掲載しています。</p><ul>
      ${meets.map(meet=>`<li>${esc(meet.period)} <a href="${esc(meet.source)}" target="_blank" rel="noopener">${esc(meet.name)}</a></li>`).join('')}
      </ul></details>
      <details class="forecast-course-guide"><summary>チームエントリー前の区間予想（保存版）</summary>${archive}</details>
    </section>`;
  };
  const renderBeforeEntries = render;
  render = function(route = 'home') {
    renderBeforeEntries(route);
    if (route === 'home') {
      const label = document.querySelector('.eyebrow');
      if (label?.textContent.startsWith('Data update')) label.textContent = 'Data update 2026.12.29';
    }
  };
  if (location.hash === '#prediction' || !location.hash || location.hash === '#home') render(location.hash.slice(1) || 'home');
})();
