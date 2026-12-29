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
  // Role evidence is drawn from comparable races, not inferred from a runner's physique.
  const roles = [
    {label:'集団スタート・終盤の切り替え', track:0.30, opening:0.45, short:0.15, endurance:0.10, roadRisk:38},
    {label:'23.1km・坂のあるエース区間', long:0.45, endurance:0.35, flat:0.20, roadRisk:50},
    {label:'下り基調・海沿いの高速巡航', track:0.23, short:0.32, flat:0.25, endurance:0.20, roadRisk:30},
    {label:'起伏のある海沿い・往路のつなぎ', short:0.10, long:0.26, flat:0.36, endurance:0.28, roadRisk:34},
    {label:'山上り'},
    {label:'山下り'},
    {label:'復路の平地・巡航力', track:0.24, short:0.22, flat:0.30, endurance:0.24, roadRisk:27},
    {label:'遊行寺坂を含む終盤の粘り', long:0.32, flat:0.30, endurance:0.38, roadRisk:37},
    {label:'復路最長・単独走での持久力', long:0.42, flat:0.21, endurance:0.37, roadRisk:47},
    {label:'23kmのアンカー・安定性', long:0.35, flat:0.25, endurance:0.40, roadRisk:46}
  ];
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
        const median = add(rows.map(([rank, ,team,name,mark])=>({rank,team,name,time:time(mark),open:/学生連合|学連選抜/.test(team)})),
          {id:'hakone-'+past+'-'+leg,label:past+'年 箱根'+leg+'区',year:past,month:1,leg,kind:mountain(leg)?'mountain':'flat',distance:legs[leg-1],source:officialArchive(past)});
        if (median) legTimes[leg-1].push(median);
      }
      for (const [event,km] of Object.entries(shortDistances)) {
        const race = window.threeEkidenSectionsDB?.[event]?.[past];
        for (const [number,rows] of Object.entries(race?.sections||{})) {
          const leg=Number(number);
          add(rows.map(r=>({rank:r.rank,team:r.team,name:r.athlete?.split(/\s*\([1-4]\)/)[0],grade:Number(r.grade)||Number(r.athlete?.match(/\(([1-4])\)/)?.[1]),time:time(r.time),open:r.openParticipation})),
            {id:event+'-'+past+'-'+leg,label:past+'年 '+(event==='izumo'?'出雲':'全日本')+leg+'区',year:past,month:event==='izumo'?10:11,leg,kind:leg>=7?'long':'short',distance:km[leg-1],source:race.source||(event==='izumo'?'https://www.izumo-ekiden.jp/record/':'https://daigaku-ekiden.com/record/')});
        }
      }
      const qualifier=window.hakoneQualifierDB?.years?.[past];
      add((qualifier?.individuals||[]).map(r=>({rank:r.rank,team:r.team,name:r.name,grade:Number(r.grade),time:time(r.time)})),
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
    const legTimes=roles.map((role,i)=>legEstimate(role,i,history,flat,short,road,marks,medians,field,ability,year));
    return {...person,officialMarks:person.marks,marks,ability,history,flat,short,road,legTimes,recent:mean(residuals),growth,stability};
  }

  function legEstimate(role, index, history, flat, short, road, marks, medians, field, ability, year) {
    const leg=index+1;
    const courseTime=field[index];
    const order=(rows,count=2)=>rows.slice().sort((a,b)=>b.year-a.year||b.month-a.month).slice(0,count);
    const same=order(history.filter(r=>r.leg===leg&&(r.kind==='flat'||r.kind==='mountain')),3);
    const recentRatio = rows => {
      const weights=rows.map(r=>0.72**Math.max(0,year-1-r.year));
      const sum=weights.reduce((a,b)=>a+b,0);
      return sum ? rows.reduce((a,r,i)=>a+weights[i]*(1-r.time/r.median),0)/sum : null;
    };
    const sameStrength=recentRatio(same);
    if(mountain(leg)){
      const generic=1.006+(ability-1)*0.16;
      const value=courseTime*(sameStrength===null?generic:0.84*(1-sameStrength)+0.16*generic);
      const margin=same.length?(leg===5?95:72):(leg===5?185:125);
      const evidence=same.length?Math.min(0.93,0.70+0.09*same.length):0;
      const penalty=same.length ? 12*Math.max(0,year-1-same[0].year) : leg===5?95:80;
      return {value,margin,evidence,placementCost:value+0.22*margin+penalty,role:role.label,sources:same,
        reason:same.length?'同じ山の区間実績を優先。直近の記録を重く評価。':'同区間の実績を未確認。山の走力は区間中央値に寄せた暫定候補。'};
    }

    const long=order(road.filter(r=>r.distance>=17.5));
    // An opening-leg result verifies experience with a mass start, not an athlete's tactics.
    const opening=order(history.filter(r=>r.leg===1&&(r.kind==='flat'||r.kind==='short')));
    const shortRaces=order(short);
    const otherFlat=order(flat.filter(r=>r.leg!==leg));
    const trackStrength=0.58*(1-marks[0].value/medians[0])+0.42*(1-marks[1].value/medians[1]);
    const enduranceStrength=1-marks[2].value/medians[2];
    const values={track:trackStrength,opening:recentRatio(opening),short:recentRatio(shortRaces),
      long:recentRatio(long),flat:recentRatio(otherFlat),endurance:enduranceStrength};
    const fit=Object.entries(values).reduce((sum,[type,value])=>sum+(role[type]||0)*clamp(value??(1-ability),-0.075,0.075),0);
    const experienceWeight=same.length?0.38:0;
    const roleWeight=0.28;
    const strength=(1-roleWeight-experienceWeight)*(1-ability)+roleWeight*fit+experienceWeight*(sameStrength??0);
    const value=courseTime*(1-strength);
    const confidence=mean(marks.map(m=>m.confidence));
    const longVerified=flat.length>0||long.length>0||marks[2].pb!==null;
    const directRisk=longVerified?0:role.roadRisk;
    const openingRisk=leg===1&&!opening.length?17:0;
    const aceRisk=leg===2?courseTime*0.16*Math.max(0,ability-0.95):0;
    const sameCredit=same.length?Math.max(8,31-8*(year-1-same[0].year)):0;
    const margin=courseTime*(0.016+0.038*(1-confidence))+(longVerified?0:18);
    const label=leg===1&&opening.length?'駅伝のスタート区間を経験':leg===3||leg===7?'トラック走力と駅伝の巡航実績':
      long.length?'ハーフ・全日本7〜8区など長距離ロード':'距離別の走力推定';
    const roleSources=leg===1?[...opening,...shortRaces]:leg===3||leg===7?[...shortRaces,...otherFlat]:[...long,...otherFlat];
    const sources=[...new Map([...same,...roleSources].map(r=>[r.id,r])).values()].slice(0,3);
    return {value,margin,evidence:same.length?0.88:confidence*0.74,role:role.label,sources,
      placementCost:value+0.16*margin+directRisk+openingRisk+aceRisk-sameCredit,
      reason:[same.length?'箱根の同区間実績':null,label,longVerified?null:'20km前後の実績が薄く推定の幅が大きい'].filter(Boolean).join('。')+'。'};
  }

  function placement(mark, runner, index) {
    const leg=index+1, preference=runner.guidePreference;
    let credit=0;
    if(Array.isArray(preference)&&preference.includes(leg)) credit=preference.length===1?8:5;
    if((preference==='往路'||preference==='前半区間')&&leg<=5) credit=2;
    if(preference==='後半区間'&&leg>=6) credit=2;
    if(mountain(leg)&&!mark.sources.some(r=>r.kind==='mountain'&&r.leg===leg)) credit=Math.min(credit,2);
    return {cost:mark.placementCost-credit,matchesPreference:credit>0};
  }

  // The state is the occupied-leg mask plus one bit for the international slot.
  function assign(runners) {
    const states=1<<11, allLegs=(1<<10)-1, international=1<<10;
    let cost=Array(states).fill(Infinity), paths=Array(states);
    cost[0]=0;
    paths[0]=[];
    for (const runner of runners) {
      const placementCosts=runner.legTimes.map((mark,i)=>placement(mark,runner,i));
      const next=cost.slice(), selected=paths.slice();
      for(let mask=0;mask<states;mask++){
        if(!Number.isFinite(cost[mask]) || (runner.international && (mask&international))) continue;
        for(let i=0;i<10;i++){
          if(mask&(1<<i)) continue;
          const to=mask|(1<<i)|(runner.international?international:0);
          const mark=runner.legTimes[i];
          const {cost:placementCost,matchesPreference}=placementCosts[i];
          const candidate=cost[mask]+placementCost;
          if(candidate<next[to]){
            next[to]=candidate;
            selected[to]=[...paths[mask],{runner,leg:i+1,...mark,matchesPreference}];
          }
        }
      }
      cost=next;
      paths=selected;
    }
    return (paths[allLegs+(cost[allLegs+international]<cost[allLegs]?international:0)]||[]).sort((a,b)=>a.leg-b.leg);
  }

  function assignFromOfficial(runners, official, hints={}) {
    const byName=new Map(runners.map(r=>[nameKey(r.name),r]));
    const starters=official.starters.map(name=>byName.get(nameKey(name)));
    const reserves=official.reserves.map(name=>byName.get(nameKey(name)));
    if(starters.length!==10||reserves.length>6||[...starters,...reserves].some(r=>!r)||
       new Set([...starters,...reserves]).size!==starters.length+reserves.length){
      throw new Error('Invalid official Hakone section entry');
    }
    const options=starters.map((starter,index)=>[starter,...reserves].map((runner,i)=>{
      const mark=runner.legTimes[index], fit=placement(mark,runner,index);
      // Retain the published starter when the projected advantage is marginal.
      const leg=index+1, hill=mountain(leg);
      const sameHillExperience=runner.legTimes[index].sources.some(r=>r.kind==='mountain'&&r.leg===leg);
      const replacementPenalty=i>0?(hill?(sameHillExperience?28:58):22):0;
      const hint=hints[leg];
      const supported=hint&&nameKey(hint.runner)===nameKey(runner.name)?hint:null;
      return {choice:{runner,official:starter,leg,...mark,matchesPreference:fit.matchesPreference,hint:supported},
        cost:fit.cost+replacementPenalty-(supported?90:0), bit:i===0?0:1<<(i-1)};
    }));
    const memo=new Map();
    function best(index, used, outward, returning, hasInternational) {
      if(index===10)return {cost:0,lineup:[]};
      const id=`${index}:${used}:${outward}:${returning}:${hasInternational}`;
      if(memo.has(id))return memo.get(id);
      let result={cost:Infinity,lineup:[]};
      for(const option of options[index]){
        const runner=option.choice.runner, changed=option.bit!==0;
        if((used&option.bit)||(runner.international&&hasInternational))continue;
        const nextOut=outward+(changed&&index<5?1:0), nextReturn=returning+(changed&&index>=5?1:0);
        if(nextOut>4||nextReturn>4||nextOut+nextReturn>6)continue;
        const tail=best(index+1,used|option.bit,nextOut,nextReturn,hasInternational||!!runner.international);
        const cost=option.cost+tail.cost;
        if(cost<result.cost)result={cost,lineup:[option.choice,...tail.lineup]};
      }
      memo.set(id,result);
      return result;
    }
    return best(0,0,0,0,false).lineup;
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

  function predict(rosters, year, data, {official={},placementHints={},referenceTeam}={}) {
    const rankedRosters=Object.fromEntries(Object.entries(rosters).filter(([team])=>team!==referenceTeam));
    const calibration=calibrate(rankedRosters);
    const medians=distances.map((_,i)=>midpoint(Object.values(rankedRosters).flat().map(r=>time(r.marks?.[i])).filter(Number.isFinite))??standard[i]);
    const guidePreferences=new Map(Object.entries(year===2027?window.hakoneGuidePreferences2027??{}:{}).flatMap(([team,preferences])=>
      Object.entries(preferences).map(([name,preference])=>[key(team,name),preference])));
    const allEntries=Object.entries(rosters).flatMap(([team,roster])=>{
      const runners=roster.map(p=>{
        const athleteKey=key(team,p.name);
        const runner=runnerDetails(p,data.history.get(athleteKey)||[],medians,data.medians,calibration,year);
        return {...runner,guidePreference:guidePreferences.get(athleteKey)??null};
      });
      const lineup=official[team]?assignFromOfficial(runners,official[team],placementHints[team]):assign(runners);
      return lineup.length===10?[{team,runners,lineup,inputs:scoreInputs(runners,lineup),marks:distances.map((_,i)=>mean(lineup.map(r=>r.runner.marks[i].value))),
        totalTime:Math.round(lineup.reduce((sum,r)=>sum+r.value,0))}]:[];
    });
    const entries=allEntries.filter(entry=>entry.team!==referenceTeam);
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
    const reference=allEntries.find(entry=>entry.team===referenceTeam);
    return reference?[...entries,reference]:entries;
  }

  return {groups, items, distances, legs, time, mean, collect, predict, teamKey, key, nameKey, version:'1.3.0', updated:'2026-12-29'};
})();
