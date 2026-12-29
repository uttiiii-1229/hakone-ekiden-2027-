window.renderHakoneModelV1 = (model, predictions, previous, sectionOptions) => {
  const escaped = value => String(value??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const percent = value => Math.round(value*100)+'%';
  const label = value => value>=0.78?'高':value>=0.55?'中':'低';
  const format = seconds => {
    if (seconds===null) return '—';
    const rounded=Math.round(seconds), h=Math.floor(rounded/3600), m=Math.floor(rounded/60)%60;
    return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(rounded%60).padStart(2,'0');
  };
  const source = race => /^https:\/\//.test(race.source||'')
    ? `<a href="${escaped(race.source)}" target="_blank" rel="noopener noreferrer">${escaped(race.label)}</a>`
    : escaped(race.label);
  const old = new Map(previous.map((team,i)=>[team.team,{rank:i+1,score:team.score}]));
  const compare = new Map(model.items.map(([id])=>[id,model.mean(predictions.map(t=>t.parts[id].points))]));
  const changeText = change => change>0?`${change}つ上昇`:change<0?`${-change}つ下降`:'同順位';
  const points = number => number.toFixed(2);

  function reasons(team){
    const contributions=model.items.map(([id,name])=>({name,diff:team.parts[id].points-compare.get(id)})).sort((a,b)=>b.diff-a.diff);
    const formatDiff = ({name,diff})=>`${name} ${diff>=0?'+':''}${points(diff)}点`;
    return `20校平均との差が大きい項目は、${contributions.slice(0,2).map(formatDiff).join('、')}。下側では${contributions.slice(-2).reverse().map(formatDiff).join('、')}。`;
  }
  function breakdown(team){
    return `<div class="table-wrap"><table><thead><tr><th>評価項目</th><th>得点／配点</th><th>根拠の充足度</th></tr></thead>
      <tbody>${model.groups.map(([group,items])=>{
        const sum=items.reduce((total,[id])=>total+team.parts[id].points,0);
        const max=items.reduce((total,[,,weight])=>total+weight,0);
        return `<tr><th scope="row">${group}</th><td><strong>${points(sum)} / ${max}</strong></td><td></td></tr>`+
          items.map(([id,name,weight])=>{
            const stat=team.parts[id];
            return `<tr><td>${name}</td><td>${points(stat.points)} / ${weight}</td><td>${stat.evidence?percent(stat.evidence):'中立（十分な情報なし）'}</td></tr>`;
          }).join('');
      }).join('')}</tbody></table></div>`;
  }
  function legEvidence(race){
    const rank = Number.isInteger(race.rank) ? `・${race.rank}位` : '';
    return `${source(race)} ${format(race.time)}${rank}`;
  }
  function guidePreference(runner){
    const preference=runner.guidePreference;
    if(!preference)return '';
    return Array.isArray(preference)?preference.map(leg=>leg+'区').join('・'):preference;
  }
  function runners(team){
    const official=sectionOptions?.entry.teams[team.team];
    const heading=official?'<th scope="col">区間</th><th scope="col">12/29 公式登録</th><th scope="col">最終出走予想</th>':'<th scope="col">区間・想定走者</th>';
    return `<div class="table-wrap"><table><thead><tr>${heading}<th scope="col">区間予想タイム</th><th scope="col">配置の根拠</th></tr></thead><tbody>
      ${team.lineup.map(r=>{
        const half = r.runner.officialMarks[2];
        const changed=r.official&&r.official!==r.runner;
        const names=official
          ? `<th scope="row">${r.leg}区</th><td>${escaped(r.official?.name)}</td><td><strong>${escaped(r.runner.name)}</strong><br><small>${changed?'補欠から交代予想':'登録どおりの予想'}</small></td>`
          : `<th scope="row">${r.leg}区 ${escaped(r.runner.name)}<br><small>${escaped(r.role)}</small></th>`;
        return `<tr>${names}
          <td>${format(r.value)} ±${Math.round(r.margin)}秒</td>
          <td>${escaped(r.reason)}${r.sources.length?'<br>'+r.sources.map(legEvidence).join('<br>'):''}
          ${r.hint?`<br><small>${escaped(r.hint.reason)} <a href="${escaped(r.hint.source)}" target="_blank" rel="noopener noreferrer">出典</a></small>`:''}
          ${r.runner.guidePreference?`<br><small>ガイドの希望 ${escaped(guidePreference(r.runner))}${r.matchesPreference?'（配置と一致）':''}</small>`:''}
          ${half&&[2,8,9,10].includes(r.leg)?`<br><small>公式ハーフPB ${escaped(half)}</small>`:''}</td></tr>`;
      }).join('')}
      </tbody></table></div>${official?`<p><strong>12/29の補欠登録</strong>　${official.reserves.map(escaped).join('、')}</p>`:''}`;
  }
  function athleteTable(team){
    const assigned=new Map(team.lineup.map(r=>[r.runner,r.leg]));
    return `<div class="table-wrap"><table><thead><tr><th>登録選手</th><th>5,000m</th><th>10,000m</th><th>ハーフマラソン</th></tr></thead><tbody>
      ${team.runners.map(r=>`<tr><th scope="row">${escaped(r.name)} <small>${assigned.has(r)?assigned.get(r)+'区':'控え候補'}</small>${r.guidePreference?`<br><small>ガイドの希望 ${escaped(guidePreference(r))}</small>`:''}</th>
        ${r.marks.map((m,i)=>`<td>${m.pb?'公式PB '+escaped(r.officialMarks[i]):'公式欄 —'}${m.confidence===1?'':`<br>推定 ${format(m.value)} <small>信頼度 ${label(m.confidence)}</small><br><small>${format(m.value-m.margin)}〜${format(m.value+m.margin)} ／ ${escaped(m.method)}${m.sources.length?'<br>'+m.sources.map(source).join(' ／ '):''}</small>`}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }
  function teamCard(team,i){
    const prior=old.get(team.team), current=i+1;
    const [icon,color,ink,badge=color]=forecastTeamVisual20261012(team.team);
    const changes=team.lineup.filter(r=>r.official&&r.official!==r.runner).length;
    const estimateCount=j=>team.lineup.filter(r=>r.runner.marks[j].confidence<1).length;
    return `<details class="hakone-ideal-team" style="--forecast-team-color:${color};--forecast-team-badge:${badge};--forecast-team-ink:${ink}">
      <summary><span class="forecast-team-identity"><span class="forecast-team-icon" aria-hidden="true">${escaped(icon)}</span><strong>${current}位 ${escaped(team.team)}</strong></span>
      <span class="hakone-ideal-open-label">${points(team.score)}点 · 旧${prior.rank}位</span></summary>
      <div class="hakone-ideal-body"><p><strong>${changeText(prior.rank-current)}</strong>（旧方式 ${points(prior.score)}点）。${reasons(team)}</p>
      <p>根拠の充足度 ${percent(team.coverage)}。想定10人のハーフ平均 ${format(team.marks[2])}（推定${estimateCount(2)}人）、10,000m平均 ${format(team.marks[1])}（推定${estimateCount(1)}人）。</p>
      <details><summary>6カテゴリ・20項目の得点</summary>${breakdown(team)}</details>
      <details open><summary>${sectionOptions?`公式区間登録と最終オーダー予想 · 交代予想 ${changes}人`:'10区間の配置と予想タイム'} · ${format(team.totalTime)}</summary>${runners(team)}</details>
      <details><summary>登録選手の公式PBと推定根拠</summary>${athleteTable(team)}</details></div></details>`;
  }
  const validation=window.hakoneModelV1Backtest;
  function backtest(){
    if(!validation)return '';
    const stat=n=>n.toFixed(2);
    return `<details class="forecast-course-guide"><summary>前版（1.0.0）の時系列検証</summary>
      <p>配置改修前のモデルの検証結果です。各大会前に公開された公式エントリーと、その年の箱根本戦より前の記録で再計算しました。順位比較の基準は、同じ登録選手の公式ハーフ上位10人平均です（10人に満たない学校は記録のある選手で算出）。2027年の旧方式には当時の戦力点・区間予想が必要なため、過年度の比較にはPB基準を使っています。</p>
      <div class="table-wrap"><table><thead><tr><th>大会</th><th>対象校</th><th>新方式 順位MAE</th><th>PB基準 順位MAE</th><th>新方式 ρ</th><th>PB基準 ρ</th><th>優勝校的中</th><th>実際の上位3校／10校の的中数</th><th>区間タイムMAE</th><th>総合タイムMAE</th></tr></thead><tbody>
      ${validation.map(r=>`<tr><th scope="row"><a href="${escaped(r.source)}" target="_blank" rel="noopener noreferrer">${r.year}年</a></th><td>${r.count}</td><td>${stat(r.mae)}</td><td>${stat(r.baselineMae)}</td><td>${stat(r.rho)}</td><td>${stat(r.baselineRho)}</td><td>${r.winner?'○':'×'}</td><td>${r.top3} / ${r.seed}</td><td>${format(r.legMae)}</td><td>${format(r.timeMae)}</td></tr>`).join('')}
      </tbody></table></div><p>MAEは平均絶対誤差（小さいほど良い）、ρはスピアマン順位相関（1に近いほど良い）。区間タイムは同じ学校・区間の実績と比較しました。総合タイムは完走校で集計しています。</p></details>`;
  }
  return `<section class="hakone-ideal-orders"><h2>20項目・100点の総合順位予想</h2>
    <p>モデル ${model.version} · ${model.updated}更新 · 出場20大学。各指標を20校内で比較し、根拠が少ないほど中立点に寄せています。主力の出走可否・調整状態は、全校を同じ基準で確認できる資料が不足しているため中立です。</p>
    ${sectionOptions?`<p><strong>最終オーダーは当サイトの予想です。</strong> 12/29の正競技者は登録された区間に固定し、補欠との交代のみを、往路・復路それぞれ4人以内、合計6人以内で検討しました。区間実績や距離適性を評価し、差が小さい場合は公式登録を優先し、一部の区間は過去の実績や報道で確認できる本人の希望も考慮しています。総合順位は最終予想の10人をもとに再計算しています。</p>
    <p class="forecast-sources"><a href="${escaped(sectionOptions.entry.source)}" target="_blank" rel="noopener">関東学連 12/29 区間エントリー一覧表（PDF）</a></p>`:''}
    <p>区間タイムと推定幅は別計算の暫定値です。1区は一斉スタートの経験、2区と復路の長区間は長距離ロード、3・7区は高速巡航の実績を加味します。5区と6区はそれぞれ同区間の実績を優先し、山の実績がない選手は暫定候補として表示します。推定幅は目安です。距離換算には、予想時点の公式エントリーで両種目に記録がある選手の比率を使っています。</p>
    <p>大会ガイドの⑩欄で確認した8大学の希望区間は、走力や実績が近い候補の配置に使います。配置の比較では1区間を希望した場合に8秒相当、複数区間は5秒相当、往路・後半などの希望は2秒相当を優遇します。同じ山の区間を走った実績がない選手の5・6区は最大2秒相当です。希望による予想タイムの補正はありません。未確認・区間指定なしは中立です。</p>
    <div class="hakone-ideal-team-list">${predictions.map(teamCard).join('')}</div>
    ${sectionOptions?.reference?`<details class="forecast-course-guide"><summary>関東学生連合チームの公式登録・最終予想（オープン参加）</summary>${runners(sectionOptions.reference)}</details>`:''}${backtest()}
    <p class="forecast-sources"><a href="https://www.hakone-ekiden.jp/record/" target="_blank" rel="noopener">箱根公式記録</a> ／ <a href="https://www.hakone-ekiden.jp/course/index.php" target="_blank" rel="noopener">公式コース</a></p></section>`;
};
