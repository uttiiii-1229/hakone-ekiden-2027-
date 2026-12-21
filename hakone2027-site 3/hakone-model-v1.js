// The model reads the published results without changing the entry or results databases.
window.hakoneModelV1 = (() => {
  const groups = [
    ['基礎走力', [['half','ハーフマラソン走力',12],['10k','10,000m走力',8],['5k','5,000m走力',5]]],
    ['ロード・駅伝実績', [['hakone_flat','過去の箱根駅伝実績',9],['long_road','長距離ロード実績',7],['short_ekiden','中短距離駅伝実績',4]]],
    ['区間適性・山の戦力', [['leg5','5区・山上り',8],['leg6','6区・山下り',6],['leg2','2区のエース力',4],['other_legs','その他の区間適性',2]]],
    ['直近の調子・成長度', [['recent','秋以降のレース内容',7],['growth','今シーズンの成長度',4],['stability','パフォーマンスの安定性',4]]],
    ['選手層・総合力', [['top3','上位3人のエース力',2],['bottom3','8〜10番手の走力',5],['reserves','11〜16番手の選手層',4],['flexibility','区間配置の自由度',2],['experience','箱根経験者の充実度',2]]],
    ['コンディション・出走見込み', [['availability','主力選手の出走可能性',3],['preparation','レース出場状況・調整状態',2]]]
  ];
  const items = groups.flatMap(([, entries]) => entries);
  const distances = [5,10,21.0975];
  const legs = [21.3,23.1,21.4,20.9,20.8,20.8,21.3,21.4,23.1,23];
  const shortDistances = {izumo:[8,5.8,8.5,6.2,6.4,10.2],zennihon:[9.5,11.1,11.9,11.8,12.4,12.8,17.6,19.7]};
  const officialArchive = year => 'https://www.hakone-ekiden.jp/record/record02.php?tn='+(year-1921);
  const standard = [850,1770,3825];
  const clamp = (n, min=0, max=1) => Math.max(min,Math.min(max,n));
  const mean = values => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;
  const midpoint = values => {
    const sorted = values.slice().sort((a,b)=>a-b);
    return sorted.length ? (sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2 : null;
  };
  const time = value => {
    const match = String(value??'').match(/^(?:\d+:)?\d+:\d{2}(?:\.\d+)?/);
    return match ? match[0].split(':').reduce((sum, part)=>sum*60+Number(part),0) : null;
  };
  const teamKey = s => String(s??'').normalize('NFKC').replace(/\s/g,'').replace(/國/g,'国').replace(/學/g,'学').replace(/澤/g,'沢').replace(/(?:大学|大)$/,'');
  const nameKey = s => String(s??'').normalize('NFKC').split(/\s*\([1-4]\)/)[0].replace(/[\s・･]/g,'').replace(/[髙﨑神齋齊邉邊]/g,c=>({髙:'高',﨑:'崎',神:'神',齋:'斎',齊:'斉',邉:'辺',邊:'辺'})[c]);
  const key = (team,name) => teamKey(team)+'/'+nameKey(name);
  const metric = (value, evidence=1) => ({value, evidence: value===null ? 0 : evidence});
  const mountain = leg => leg===5 || leg===6;
  const byKind = (history, kind) => history.filter(r=>r.kind===kind);
  const relative = rows => midpoint(rows.map(r=>1-r.time/r.median));
  const latest = (history, kind) => byKind(history,kind).sort((a,b)=>b.year-a.year || b.month-a.month).slice(0,3);
  const distanceConvert = (value, from, to) => value*(to/from)**1.07;

  function collect(year) {
    const history = new Map();
    const legTimes = legs.map(()=>[]);
    function add(rows, race) {
      const valid = rows.filter(r=>r.time>0 && r.name && r.team);
      if (!valid.length) return;
      const median = midpoint(valid.filter(r=>!r.open).map(r=>r.time)) ?? midpoint(valid.map(r=>r.time));
      for (const row of valid) {
        if (row.open) continue;
        const id = key(row.team,row.name);
        if (!history.has(id)) history.set(id,[]);
        const records = history.get(id);
        if (race.kind==='track' && records.some(r=>r.kind===race.kind && r.year===race.year && r.month===race.month &&
          r.day===race.day && r.distance===race.distance && r.time===row.time)) continue;
        records.push({...race,...row,median});
      }
      return median;
    }
    for (let past=year-4; past<year; past++) {
      for (const [number,rows] of Object.entries(window.hakonePhase2StaticDB?.[past]||{})) {
        const leg = Number(number);
        const median = add(rows.map(([, ,team,name,mark])=>({team,name,time:time(mark),open:/学生連合|学連選抜/.test(team)})),
          {id:'hakone-'+past+'-'+leg,label:past+'年 箱根'+leg+'区',year:past,month:1,leg,kind:mountain(leg)?'mountain':'flat',distance:legs[leg-1],source:officialArchive(past)});
        if (median) legTimes[leg-1].push(median);
      }
      for (const [event,km] of Object.entries(shortDistances)) {
        const race = window.threeEkidenSectionsDB?.[event]?.[past];
        for (const [number,rows] of Object.entries(race?.sections||{})) {
          const leg=Number(number);
          add(rows.map(r=>({team:r.team,name:r.athlete?.split(/\s*\([1-4]\)/)[0],grade:Number(r.grade)||Number(r.athlete?.match(/\(([1-4])\)/)?.[1]),time:time(r.time),open:r.openParticipation})),
            {id:event+'-'+past+'-'+leg,label:past+'年 '+(event==='izumo'?'出雲':'全日本')+leg+'区',year:past,month:event==='izumo'?10:11,leg,kind:leg>=7?'long':'short',distance:km[leg-1],source:race.source||(event==='izumo'?'https://www.izumo-ekiden.jp/record/':'https://daigaku-ekiden.com/record/')});
        }
      }
      const qualifier=window.hakoneQualifierDB?.years?.[past];
      add((qualifier?.individuals||[]).map(r=>({team:r.team,name:r.name,grade:Number(r.grade),time:time(r.time)})),
        {id:'qualifier-'+past,label:past+'年 箱根予選会',year:past,month:10,kind:'qualifier',distance:distances[2],source:qualifier?.sources?.individuals||(typeof qualifier?.source==='string'?qualifier.source:'https://www.hakone-ekiden.jp/')});
    }
    for (const meet of Object.values(window.universityMeetResultsAutoDB?.meets||{})) {
      const date=String(meet.period??'').match(/(20\d{2})\s*[年/.-]\s*(\d{1,2})\s*[月/.-]\s*(\d{1,2})/);
      if (!date || Number(date[1]) < year-3 || Number(date[1])>=year) continue;
      const [, yr, month, day]=date.map(Number);
      if (month===12 && day>21) continue;
      for (const [event,result] of Object.entries(meet.events||{})) {
        if (!/^男子/.test(event) || /競歩|\d+mW|参考|高校/.test(event)) continue;
        const index=event.includes('ハーフ')?2:event.includes('10000m')?1:event.includes('5000m')?0:-1;
        if (index<0 || !Array.isArray(result.rows)) continue;
        add(result.rows.map(([,name,team,grade,mark])=>({name,team,grade:parseInt(grade,10),time:time(mark)})),
          {id:meet.id+' '+event,label:meet.name+' '+event,year:yr,month,day,kind:index===2?'road':'track',distance:distances[index],source:result.url||meet.source});
      }
    }
    return {history,medians:legTimes.map(x=>midpoint(x))};
  }

  function calibrate(rosters) {
    return distances.map((target,i)=>distances.map((from,j)=>{
      const ratios=Object.values(rosters).flat().flatMap(r=>{
        const a=time(r.marks?.[i]), b=time(r.marks?.[j]);
        return a&&b ? [a/distanceConvert(b,from,target)] : [];
      });
      const adjustment=ratios.length>=12 ? clamp(midpoint(ratios),0.97,1.04) : 1;
      return {adjustment,count:ratios.length};
    }));
  }

  function marksFor(person, history, courseMedians, calibration, medians) {
    const pb=distances.map((_,i)=>time(person.marks?.[i]));
    const flat=latest(history,'flat').slice(0,2);
    const roads=[...latest(history,'qualifier'),...latest(history,'long'),...latest(history,'road')].sort((a,b)=>b.year-a.year||b.month-a.month||b.distance-a.distance).slice(0,3);
    const shorts=latest(history,'short');
    const track=history.filter(r=>r.kind==='track').sort((a,b)=>a.time-b.time);
    return distances.map((target,i)=>{
      if(pb[i]!==null) {
        // Official entry PBs do not include their dates. A large, independently
        // supported discrepancy is a current-form estimate, with the PB preserved.
        if(i===1&&flat.length&&pb[1]>medians[1]){
          const equivalent=midpoint(flat.map(r=>distanceConvert(courseMedians[r.leg-1]*r.time/r.median,r.distance,target)));
          if(equivalent<pb[1]*0.975) {
            return {...estimate(0.65*equivalent+0.35*pb[1],'公式PBと箱根平地の差を補正',0.78,0.032,flat),pb:pb[1]};
          }
        }
        return {pb:pb[i],value:pb[i],method:'公式PB',confidence:1,margin:0,sources:[]};
      }
      const measured = track.find(r=>r.distance===target) || (i===2 ? [...roads].find(r=>r.distance===target) : null);
      if(measured) return estimate(measured.time,'同距離の実戦記録',0.90,0.018,[measured]);
      if(i!==0 && flat.length){
        const half=midpoint(flat.map(r=>distanceConvert(courseMedians[r.leg-1]*r.time/r.median,r.distance,target)));
        return estimate(half,'箱根平地の区間実績',0.80,0.028,flat);
      }
      if(i!==0 && roads.length){
        const value=midpoint(roads.map(r=>distanceConvert(r.time,r.distance,target)));
        return estimate(value,'長距離ロード実績',0.74,0.035,roads);
      }
      const sourceIndex=i===2&&pb[1]!==null?1:i===1&&pb[2]!==null?2:i===0&&pb[1]!==null?1:pb[0]!==null&&i!==0?0:pb[2]!==null&&i===0?2:-1;
      if(sourceIndex>=0){
        const {adjustment,count}=calibration[i][sourceIndex];
        let converted=distanceConvert(pb[sourceIndex],distances[sourceIndex],target)*adjustment;
        if(sourceIndex===0&&shorts.length) converted=0.78*converted+0.22*medians[i]*(1-(relative(shorts)||0));
        const confidence=sourceIndex===0?(shorts.length?0.58:0.41):0.66;
        const method=distances[sourceIndex]+'kmから換算'+(sourceIndex===0&&shorts.length?'＋短距離駅伝':'')+(count>=12?'（PBペア'+count+'人）':'');
        return estimate(converted,method,confidence,sourceIndex===0?0.05:0.037,sourceIndex===0?shorts:[]);
      }
      const supporting=[...flat,...roads,...shorts];
      if(supporting.length){
        return estimate(medians[i]*(1-(relative(supporting)||0)), 'レース内の相対成績',0.42,0.06,supporting.slice(0,3));
      }
      return estimate(medians[i],'同年参照集団の事前平均',0.16,0.075,[]);
      function estimate(value,method,confidence,uncertainty,sources){
        const shrunk=confidence*value+(1-confidence)*medians[i];
        return {pb:null,value:shrunk,method,confidence,margin:shrunk*uncertainty,sources};
      }
    });
  }

  function runnerDetails(person, history, medians, field, calibration, year) {
    const marks=marksFor(person,history,field,calibration,medians);
    const ability = 0.7*marks[2].value/medians[2]+0.25*marks[1].value/medians[1]+0.05*marks[0].value/medians[0];
    const flat=byKind(history,'flat');
    const short=byKind(history,'short');
    const road=history.filter(r=>['long','qualifier','road'].includes(r.kind));
    const track=history.filter(r=>r.kind==='track'&&r.year===year-1);
    const spring=track.filter(r=>r.month>=4&&r.month<=8);
    const autumn=track.filter(r=>r.month>=9).sort((a,b)=>a.month-b.month||a.day-b.day);
    // Same-distance spring/autumn residuals avoid treating an already-fast PB as recent improvement.
    const pairs=distances.slice(0,2).flatMap(distance=>{
      const before=spring.filter(r=>r.distance===distance), after=autumn.filter(r=>r.distance===distance);
      return before.length&&after.length ? [{before,after}] : [];
    });
    const residuals=pairs.map(({before,after})=>{
      const latestRace=after.at(-1);
      const earlier=after.filter(r=>r.month<latestRace.month||r.day<latestRace.day);
      return 1-latestRace.time/midpoint([...before,...earlier].map(r=>r.time));
    });
    const growth=mean(pairs.flatMap(({before,after})=>{
      const latestRace=after.at(-1);
      const earlier=after.filter(r=>r.month<latestRace.month||r.day<latestRace.day);
      return earlier.length?[1-midpoint(earlier.map(r=>r.time))/midpoint(before.map(r=>r.time))]:[];
    }));
    const stability=track.length>=3 ? mean(distances.slice(0,2).flatMap(distance=>{
      const matching=track.filter(r=>r.distance===distance);
      if(matching.length<3)return [];
      const center=midpoint(matching.map(r=>r.time));
      return [-mean(matching.map(r=>Math.abs(r.time/center-1)))];
    })) : null;
    const legTimes=legs.map((distance,i)=>{
      const leg=i+1;
      if(mountain(leg)){
        const same=history.filter(r=>r.kind==='mountain'&&r.leg===leg);
        const ratio=midpoint(same.map(r=>r.time/r.median));
        const generic=1.006+(ability-1)*0.20;
        const value=ratio===null?generic:0.78*ratio+0.22*generic;
        return {value:field[i]*value, margin:ratio===null?(leg===5?185:125):(leg===5?95:72),
          evidence:ratio===null?0:Math.min(0.90,0.65+0.1*same.length), reason:ratio===null?'同区間未確認・区間中央値へ縮約':'前年以前の同区間成績', sources:same.slice().reverse().slice(0,2)};
      }
      let ratio=1+(ability-1)*(leg===2?1.15:1);
      const same=flat.filter(r=>r.leg===leg);
      if(same.length) ratio=0.70*ratio+0.30*(1-relative(same));
      else if(distance>=23&&road.length) ratio=0.88*ratio+0.12*(1-relative(road));
      const confidence=mean(marks.map(r=>r.confidence));
      return {value:field[i]*ratio,margin:field[i]*(0.018+0.04*(1-confidence)),evidence:same.length?0.85:confidence*0.75,
        reason:same.length?'平地の推定走力＋同区間実績':distance>=23&&road.length?'平地の推定走力＋長距離ロード':'距離別の推定走力と区間中央値',sources:same.slice().reverse().slice(0,2)};
    });
    return {...person,officialMarks:person.marks,marks,ability,history,flat,short,road,legTimes,recent:mean(residuals),growth,stability};
  }

  // The state is the occupied-leg mask plus one bit for the international slot.
  function assign(runners) {
    const states=1<<11, allLegs=(1<<10)-1, international=1<<10;
    let cost=Array(states).fill(Infinity), paths=Array(states);
    cost[0]=0;
    paths[0]=[];
    for (const runner of runners) {
      const next=cost.slice(), selected=paths.slice();
      for(let mask=0;mask<states;mask++){
        if(!Number.isFinite(cost[mask]) || (runner.international && (mask&international))) continue;
        for(let i=0;i<10;i++){
          if(mask&(1<<i)) continue;
          const to=mask|(1<<i)|(runner.international?international:0);
          const mark=runner.legTimes[i];
          const candidate=cost[mask]+mark.value+0.18*mark.margin;
          if(candidate<next[to]){
            next[to]=candidate;
            selected[to]=[...paths[mask],{runner,leg:i+1,...mark}];
          }
        }
      }
      cost=next;
      paths=selected;
    }
    return (paths[allLegs+(cost[allLegs+international]<cost[allLegs]?international:0)]||[]).sort((a,b)=>a.leg-b.leg);
  }

  function scoreInputs(runners, lineup) {
    const selected=lineup.map(r=>r.runner).sort((a,b)=>a.ability-b.ability);
    const used=new Set(selected), reserves=runners.filter(r=>!used.has(r));
    const stat=(sample,select,expected=sample.length)=>{
      const values=sample.map(select).filter(Number.isFinite);
      return metric(mean(values),values.length/Math.max(expected,1));
    };
    const mark=i=>metric(-mean(selected.map(r=>r.marks[i].value)),mean(selected.map(r=>r.marks[i].confidence)));
    const section=i=>metric(-lineup[i-1].value,lineup[i-1].evidence);
    const strength=sample=>metric(mean(sample.map(r=>-r.ability)),mean(sample.map(r=>mean(r.marks.map(m=>m.confidence))))||0);
    return {
      half:mark(2),'10k':mark(1),'5k':mark(0),
      hakone_flat:stat(selected,r=>relative(r.flat)),long_road:stat(selected,r=>relative(r.road)),short_ekiden:stat(selected,r=>relative(r.short)),
      leg5:section(5),leg6:section(6),leg2:section(2),other_legs:stat(lineup.filter(r=>![2,5,6].includes(r.leg)),r=>relative(r.sources)),
      recent:stat(selected,r=>r.recent),growth:stat(selected,r=>r.growth),stability:stat(selected,r=>r.stability),
      top3:strength(selected.slice(0,3)),bottom3:strength(selected.slice(7)),reserves:strength(reserves),
      flexibility:metric(mean(runners.map(r=>r.legTimes.filter(m=>m.evidence>=0.8).length)),0.7),
      experience:metric((selected.filter(r=>r.flat.length||r.history.some(m=>m.kind==='mountain')).length+
        0.4*reserves.filter(r=>r.flat.length||r.history.some(m=>m.kind==='mountain')).length)/10),
      availability:metric(null),preparation:metric(null)
    };
  }

  function predict(rosters, year, data) {
    const calibration=calibrate(rosters);
    const medians=distances.map((_,i)=>midpoint(Object.values(rosters).flat().map(r=>time(r.marks?.[i])).filter(Number.isFinite))??standard[i]);
    const entries=Object.entries(rosters).flatMap(([team,roster])=>{
      const runners=roster.map(p=>runnerDetails(p,data.history.get(key(team,p.name))||[],medians,data.medians,calibration,year));
      const lineup=assign(runners);
      return lineup.length===10?[{team,runners,lineup,inputs:scoreInputs(runners,lineup),marks:distances.map((_,i)=>mean(lineup.map(r=>r.runner.marks[i].value))),
        totalTime:Math.round(lineup.reduce((sum,r)=>sum+r.value,0))}]:[];
    });
    for (const entry of entries) {
      entry.parts=Object.fromEntries(items.map(([id,,weight])=>{
        const input=entry.inputs[id];
        const distribution=entries.map(t=>t.inputs[id]).filter(r=>r.evidence>0);
        const below=distribution.filter(r=>r.value<input.value).length;
        const equal=distribution.filter(r=>r.value===input.value).length;
        const percentile=distribution.length>1?(below+(equal-1)/2)/(distribution.length-1):0.5;
        const scaled=0.5+(clamp(percentile)-0.5)*input.evidence;
        return [id,{points:scaled*weight,evidence:input.evidence}];
      }));
      entry.score=Object.values(entry.parts).reduce((sum,p)=>sum+p.points,0);
      entry.coverage=mean(Object.values(entry.parts).map(p=>p.evidence));
    }
    entries.sort((a,b)=>b.score-a.score || a.totalTime-b.totalTime);
    return entries;
  }

  return {groups, items, distances, legs, time, mean, collect, predict, teamKey, key, nameKey, version:'1.0.0', updated:'2026-12-21'};
})();
