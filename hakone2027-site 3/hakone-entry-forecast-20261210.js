(() => {
  const entry = window.hakoneTeamEntry20261210;
  const meets = window.hakoneDecemberMeetIds.map(id => window.universityMeetResultsAutoDB.meets[id]);
  const nameKey = name => name.normalize('NFKC').replace(/[\s・･]/g, '').replace(/[髙﨑神齋齊邉邊]/g,
    letter => ({髙:'高',﨑:'崎',神:'神',齋:'斎',齊:'斉',邉:'辺',邊:'辺'})[letter]);
  const seconds = time => time ? time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0) : Infinity;
  const athleteKey = (team, name) => team + '/' + nameKey(name);
  const clamp = (value, max) => Math.min(max, Math.max(0, value));
  const round = value => Number(value.toFixed(1));
  const esc = value => String(value ?? '—').replace(/[&<>"']/g,
    char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

  const recent = new Map();
  for (const meet of meets) {
    for (const [eventName, event] of Object.entries(meet.events)) {
      if (!eventName.startsWith('男子')) continue;
      const distance = ['5000m','10000m','ハーフ','10マイル'].findIndex(label => eventName.startsWith('男子'+label));
      if (distance < 0) continue;
      for (const [, name, team, , mark] of event.rows) {
        const time = seconds(mark);
        if (!Number.isFinite(time) || !mark.includes(':')) continue;
        const key = athleteKey(team, name);
        const records = recent.get(key) || [];
        if (time < seconds(records[distance]?.mark)) records[distance] = {mark, meet: meet.name};
        recent.set(key, records);
      }
    }
  }

  function roadEquivalent(marks) {
    const [, ten, half] = marks;
    if (!Number.isFinite(ten) && !Number.isFinite(half)) return 4000;
    if (!Number.isFinite(half)) return ten * 2.20 + 25;
    if (!Number.isFinite(ten)) return half;
    return 0.8 * half + 0.2 * (ten * 2.20);
  }

  const scoreRows = hakoneScoreRows20261101.map(prior => {
    const roster = entry.teams[prior.team];
    const oldOrder = window.hakoneCurrentOrders20261101.teams[prior.team].runners;
    const registered = new Set(roster.map(p => nameKey(p.name)));
    const unavailable = oldOrder.filter(p => !registered.has(nameKey(p.name)));
    const registeredMountain = oldOrder.slice(4,6).filter(p => p.mountainConfirmed);
    const missingMountain = registeredMountain.filter(p => !registered.has(nameKey(p.name))).length;
    const runners = roster.map(p => {
      const results = recent.get(athleteKey(prior.team, p.name));
      const marks = p.marks.map((mark, i) => Math.min(seconds(mark), seconds(results?.[i]?.mark)));
      return {equivalent: roadEquivalent(marks), hasRecent: Boolean(results?.some(Boolean)), international:p.international};
    }).sort((a,b) => a.equivalent - b.equivalent);
    const firstInternational = runners.find(r => r.international);
    const eligible = runners.filter(r => !r.international || r === firstInternational);
    const average = (start,end) => eligible.slice(start,end).reduce((sum,r) => sum + r.equivalent,0) / (end-start);
    const recentCount = eligible.slice(0,10).filter(r => r.hasRecent).length;
    const parts = [
      round(clamp((prior.parts[0] + 35 - (average(0,10)-3640)/27)/2,35)),
      round(clamp(prior.parts[1] - unavailable.length * 0.65,25)),
      round(clamp((prior.parts[2] + 20 - (average(7,13)-3690)/25)/2,20)),
      round(clamp(prior.parts[3] * 0.85 + recentCount * 0.15,10)),
      clamp(prior.parts[4] - 2 * missingMountain,10)
    ];
    const note = '評価上位10人のうち、追加大会で確認できた走者は' + recentCount + '人。' +
      (unavailable.length ? '前回の区間予想から登録外となった選手は' + unavailable.map(p => p.name).join('、') + '。' : '前回の区間予想の10人は全員登録。') +
      (missingMountain ? '前回予想で見込んだ山の経験者が登録外のため、山の評価を下げました。' : '');
    return {team:prior.team, parts, note, score:round(parts.reduce((a,b) => a+b,0))};
  }).sort((a,b) => b.score-a.score || b.parts[0]-a.parts[0] || b.parts[1]-a.parts[1]);

  teams.splice(0,teams.length,...scoreRows.map(r => ({
    name:r.team, score:r.score, note:r.note, tags:['12月10日更新','チームエントリー反映','秋冬の記録会反映']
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

  const openTeam = '関東学生連合チーム';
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
      const cells = rosterStats[team][index].map(stat => {
        const rank = stat.rank ? ` <strong>${stat.rank}位</strong>` : '';
        return `<td>${averageTime(stat.units, index === 2)}${rank} <small>（${stat.count}人）</small></td>`;
      });
      return `<tr><th scope="row">${distance}</th>${cells.join('')}</tr>`;
    });
    return `<div class="table-wrap"><table class="hakone-roster-averages" aria-label="${esc(team)}の登録選手の平均タイム">
      <thead><tr><th scope="col">種目</th><th scope="col">登録16人の平均</th><th scope="col">上位10人の平均</th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>`;
  }

  function rosterCard(team) {
    const [icon,color,ink] = forecastTeamVisual20261012(team);
    const roster = entry.teams[team];
    return `<details class="hakone-ideal-team" style="--forecast-team-color:${color};--forecast-team-ink:${ink}">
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
      <div class="page-header"><h1>2027 箱根駅伝予想</h1><p>12月10日更新。チームエントリーと秋冬の記録会を反映しました。</p></div>
      <section class="hakone-ideal-orders"><h2>公式チームエントリー</h2>
      <p>20大学と関東学生連合の各16人。タイムは関東学連の登録資料に掲載された公認最高記録です。区間エントリーは12月29日発表予定です。</p>
      <p>上位10人は種目ごとに記録の速い順で集計。記録欄が空欄の選手はその種目の平均から除き、集計人数を表示します。順位は出場20大学の平均タイムを速い順に比較し、表示タイムが同じ場合は同順位です。関東学生連合は参考タイムを掲載します。</p>
      <div class="hakone-ideal-team-list">${Object.keys(entry.teams).map(rosterCard).join('')}</div>
      <p class="forecast-sources"><a href="${esc(entry.source)}" target="_blank" rel="noopener">関東学連のチームエントリー一覧</a></p></section>
      <h2>総合順位予想・総合戦力点</h2><p>順位対象は出場20大学。ハーフを軸に10000mで補完し、上位10人と8〜13番手の平均を評価しました。留学生は出走枠に合わせて1人までとしています。全日本・箱根予選会を反映した11月の評価を基準に、登録外の走者と山の経験者、直近の出走を加味しています。</p>
      ${forecastScoreGuide20261012(hakoneScoreAxes20261012)}
      ${forecastScoreCards20261012(scoreRows,hakoneScoreAxes20261012)}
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
      if (label?.textContent.startsWith('Data update')) label.textContent = 'Data update 2026.12.10';
    }
  };
  if (location.hash === '#prediction' || !location.hash || location.hash === '#home') render(location.hash.slice(1) || 'home');
})();
