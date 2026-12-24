/* Course distance and elevation reference: official Hakone Ekiden section diagrams, visually approximated. */
(() => {
'use strict';
if(typeof render!=='function'||typeof templates==='undefined')return;
const official='https://www.hakone-ekiden.jp/course/index.php';
const legs=[
 [21.3,'大手町','鶴見','集団走・終盤の仕掛け','平坦な蒲田周辺を過ぎ、18km付近の六郷橋で短い上り・下りが現れる。前半には新八ツ山橋の起伏も。'],
 [23.1,'鶴見','戸塚','花の2区・エース対決','横浜駅を過ぎて権太坂へ。最後の約3kmも起伏が続き、余力が問われる。'],
 [21.4,'戸塚','平塚','湘南・スピード勝負','序盤の高低差から海岸線へ。下りでペースを作り、海風に対応できるか。'],
 [20.9,'平塚','小田原','山へのつなぎ・終盤の上り','大磯・二宮を通過。小田原市街から中継所にかけて緩い上りが待つ。'],
 [20.8,'小田原','芦ノ湖','山上り・往路の決戦','湯本から大平台・宮ノ下を経て標高約874mの国道1号最高点へ。そこから芦ノ湖へ下る。'],
 [20.8,'芦ノ湖','小田原','山下り・復路の起点','序盤は最高地点まで上り、その後は急な下り。最後の平地への切り替えが重要。'],
 [21.3,'小田原','平塚','単独走・リズム維持','小田原から海沿いへ向かう。中盤以降の細かな起伏でペースを乱さないことが重要。'],
 [21.4,'平塚','戸塚','後半の遊行寺坂','湘南の海沿いから藤沢へ。後半の坂に備え、ペースを維持する力が必要。'],
 [23.1,'戸塚','鶴見','長距離の持続力・追い上げ','戸塚を出て権太坂を下り、横浜の市街地へ。シード争いや逆転に注目。'],
 [23,'鶴見','大手町','最終区間・フィニッシュ','序盤の六郷橋と中盤の新八ツ山橋を越え、品川・日本橋を経て大手町へ。']
];
/* Approximate road-course elevation read from the published official section charts.
   Samples are visually estimated, not GPS/survey values. Official distances are retained.
   Named stations are independent of the denser elevation profile. */
const profileSamples=[[[0,3],[1,2],[1.7,1],[2.4,3],[3.2,3],[4,3],[5,4],[5.4,5],[6,4],[6.8,4],[7.2,5],[7.5,7],[7.8,14],[8.1,6],[8.4,3],[9.2,4],[10,2],[11,2],[12,1],[13,1],[14,2],[15.3,3],[16,3],[17,2],[17.7,3],[18,5],[18.2,13],[18.4,5],[18.6,2],[19,1],[20,1],[21.3,1]],[[0,1],[0.5,4],[1,1],[2,2],[3,2],[4,2],[5,2],[5.7,7],[6.3,3],[7,4],[8.4,1],[10,2],[11,3],[11.6,10],[12,7],[12.8,8],[13.5,15],[14,20],[14.6,36],[15.1,53],[15.4,58],[16,40],[17,25],[18,19],[19,18],[20,22],[21,43],[21.5,29],[21.7,30],[22.1,22],[22.5,30],[23.1,56]],[[0,57],[0.3,63],[0.5,59],[1,68],[1.5,53],[2.2,47],[3,53],[3.6,55],[4,52],[4.3,55],[5.1,43],[5.5,23],[5.8,9],[6.2,21],[6.5,12],[7,10],[7.2,17],[7.5,9],[8,4],[8.3,9],[9,8],[9.3,12],[9.6,8],[10.4,9],[11,6],[11.9,6],[12.3,8],[13,5],[14,8],[14.6,7],[15,12],[15.4,8],[16,8],[16.6,4],[17,4],[17.5,7],[18.2,12],[18.4,7],[19,9],[20,9],[20.7,8],[21.4,4]],[[0,4],[0.9,9],[1,11],[1.3,6],[1.5,10],[2,12],[2.5,21],[3.1,18],[3.8,15],[4.4,4],[5,15],[5.7,17],[6.1,21],[6.7,16],[7.2,21],[8,19],[8.5,23],[8.9,21],[9.2,8],[9.5,8],[9.9,21],[10.3,10],[10.6,8],[11,13],[11.5,10],[11.8,18],[12.4,6],[13,10],[14,9],[14.8,6],[15.3,8],[16,5],[17,4],[17.9,7],[18.5,10],[19.2,13],[19.5,12],[20,21],[20.5,32],[20.9,35]],[[0,35],[1,55],[2,80],[2.8,93],[3.5,110],[4,145],[5,210],[6,260],[7,330],[7.5,365],[8,400],[9,415],[9.3,440],[10,490],[11,560],[11.8,620],[12.5,650],[13.5,720],[14.5,785],[15.5,850],[15.7,840],[16.2,874],[17,860],[18,790],[19.1,730],[19.6,737],[20.3,740],[20.8,728]],[[0,727],[0.5,738],[1,730],[1.8,729],[2.5,770],[3.5,850],[4,865],[4.6,874],[5,850],[5.3,860],[6,810],[7,748],[8,680],[9.1,625],[10.2,560],[11,500],[11.7,425],[12.5,405],[13.4,350],[14,310],[15,245],[16,185],[17,115],[18.1,93],[18.6,87],[19.2,60],[20,46],[20.8,35]],[[0,35],[0.5,32],[1,20],[1.7,13],[2.4,10],[3,8],[4,5],[5,6],[5.5,8],[6,5],[7,9],[7.5,10],[8,9],[8.5,6],[9.1,18],[9.5,10],[10,12],[10.4,8],[11,12],[11.1,22],[11.6,8],[11.8,8],[12.2,23],[12.5,24],[13,20],[13.7,21],[14,20],[14.3,14],[14.8,21],[15.8,15],[16.3,11],[16.6,3],[17,12],[17.5,18],[18.5,21],[18.7,19],[19,12],[19.5,9],[20,5],[20.5,8],[21,3],[21.3,4]],[[0,4],[0.6,9],[1.4,9],[2,8],[2.8,7],[3.1,12],[3.5,9],[4,7],[4.4,4],[5,4],[5.5,9],[6,7],[6.3,12],[6.6,8],[7.5,5],[9,7],[9.5,6],[10.5,8],[11.5,10],[12,12],[12.5,9],[13.2,9],[13.3,4],[13.7,9],[14.1,17],[14.5,9],[15.1,22],[15.5,9],[16.1,44],[16.7,52],[17,55],[17.4,51],[17.7,55],[18.2,52],[18.7,49],[19.1,46],[19.5,50],[19.9,54],[20.3,68],[20.7,59],[21,63],[21.4,56]],[[0,56],[0.5,36],[1,22],[1.3,26],[1.6,30],[2.1,43],[2.6,30],[3,22],[3.5,20],[4,20],[4.5,18],[5,19],[5.5,21],[6,24],[6.5,30],[7.2,43],[7.7,58],[8.2,42],[8.6,36],[9.4,17],[10,12],[10.5,7],[11.3,8],[11.5,10],[12,5],[13,2],[14.7,2],[15.2,1],[16,4],[16.8,3],[17.3,7],[17.7,6],[18.2,2],[19,2],[20,2],[21,3],[22,1],[22.6,4],[23.1,1]],[[0,1],[1,1],[2,2],[2.5,2],[2.9,4],[3.1,5],[3.3,13],[3.5,4],[3.8,3],[4.3,2],[5,3],[6,3],[7,2],[8,1],[9,2],[10,2],[11,2],[11.8,3],[12,4],[12.3,3],[12.8,3],[13.2,6],[13.5,14],[13.8,7],[14.1,5],[15,4],[15.7,5],[16,4],[17,3],[18,4],[19,3],[19.5,2],[20,2],[21,4],[22,4],[22.5,3],[23,3]]];
const checkpointNames=[[[0,"大手町"],[7.2,"品川駅前"],[7.8,"新八ツ山橋"],[15.3,"京急蒲田"],[17.7,"六郷橋・上り手前"],[18.2,"六郷橋・最高部"],[18.6,"六郷橋・下り後"],[21.3,"鶴見"]],[[0,"鶴見"],[3,"生麦"],[8.4,"横浜駅前"],[14.6,"権太坂"],[15.4,"権太坂付近・最高点"],[21,"終盤の上り"],[22.1,"戸塚の壁・手前"],[23.1,"戸塚"]],[[0,"戸塚"],[1,"最高地点付近"],[5.1,"遊行寺坂・下り始め"],[5.8,"遊行寺坂・下り後"],[6.2,"藤沢付近の橋"],[11.9,"浜須賀"],[18.2,"湘南大橋"],[21.4,"平塚"]],[[0,"平塚"],[1.5,"大磯駅付近"],[7.2,"二宮駅付近"],[9.2,"押切坂"],[15.3,"酒匂橋"],[19.2,"箱根登山鉄道ガード"],[20.9,"小田原"]],[[0,"小田原"],[2.8,"箱根湯本"],[3.5,"函嶺洞門付近"],[7,"大平台"],[9.3,"宮ノ下"],[11.8,"小涌園前"],[16.2,"国道1号最高地点"],[19.1,"元箱根"],[20.8,"芦ノ湖"]],[[0,"芦ノ湖"],[1.8,"元箱根"],[4.6,"国道1号最高地点"],[9.1,"小涌園"],[10.2,"小涌谷踏切"],[11.7,"宮ノ下"],[13.4,"大平台"],[17.8,"箱根湯本駅前"],[20.8,"小田原"]],[[0,"小田原"],[1.7,"箱根登山鉄道ガード"],[5.5,"酒匂橋"],[11.8,"押切坂"],[13.7,"二宮駅付近"],[19.3,"大磯駅付近"],[21.3,"平塚"]],[[0,"平塚"],[3.1,"湘南大橋"],[9.5,"浜須賀"],[14.1,"藤沢跨線橋"],[15.5,"遊行寺坂・上り手前"],[16.7,"遊行寺坂・上り後"],[20.3,"最高地点付近"],[21.4,"戸塚"]],[[0,"戸塚"],[1,"序盤の下り"],[2.1,"序盤の上り"],[7.7,"最高地点付近"],[8.6,"権太坂"],[14.7,"横浜駅前"],[20,"生麦"],[23.1,"鶴見"]],[[0,"鶴見"],[2.9,"六郷橋・上り手前"],[3.3,"六郷橋・最高部"],[3.8,"六郷橋・下り後"],[6,"京急蒲田"],[13.5,"新八ツ山橋"],[14.1,"品川駅前"],[22.1,"日本橋"],[23,"大手町"]]];
legs.forEach((d,i)=>{d[6]=profileSamples[i];d[5]=checkpointNames[i].map(([k,name])=>[k,Math.round(profile(d,k)),name]);});
const photos=[
 ['大手町周辺','START / 1区','Otemachi.jpg','Aporon999','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
 ['鶴見中継所','1区 → 2区','箱根駅伝鶴見中継所.jpg','Quercus acuta','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],
 ['戸塚中継所','2区 → 3区','箱根駅伝戸塚中継所.jpg','Quercus acuta','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],
 ['湘南大橋','3区 / 相模川','(神奈川県) 湘南大橋 - panoramio.jpg','Shift','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
 ['小田原中継所','4区 → 5区','箱根駅伝小田原中継所.jpg','Quercus acuta','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],
 ['箱根町・芦ノ湖周辺','5区 / 往路ゴール周辺','Hakone 20121110.jpg','Batholith','Public domain','https://creativecommons.org/publicdomain/mark/1.0/']
];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const file=p=>encodeURIComponent(p[2].replace(/ /g,'_'));
const photoHosts=['upload','thumb','thumb','upload','thumb','upload'];
const photoDirs=['9/96','3/34','f/fb','f/fb','9/94','9/94'];
const url=p=>{const i=photos.indexOf(p),f=file(p);return 'https://'+photoHosts[i]+'.wikimedia.org/wikipedia/commons/'+(i===3?photoDirs[i]+'/'+f:'thumb/'+photoDirs[i]+'/'+f+'/1280px-'+f);};
const source=p=>'https://commons.wikimedia.org/wiki/File:'+file(p);
const $=id=>document.getElementById(id);
const media=window.matchMedia('(prefers-reduced-motion: reduce)');
let leg=0,km=0,timer=null,slideTimer=null,slide=0,activeImage=0,slidePaused=false,token=0,observer=null,rootObserver=null,fitObserver=null;
const getLeg=()=>legs[leg];
function profile(d,k){const pts=d[6];let i=pts.findIndex(p=>p[0]>=k);if(i<=0)return pts[i<0?pts.length-1:0][1];const a=pts[i-1],b=pts[i];if(k===b[0])return b[1];return a[1]+(b[1]-a[1])*(k-a[0])/(b[0]-a[0]);}
function courseMarkup(inHistory=false){return '<section id="ev4-course" class="ev4-course"><div class="eh-section-title ev4-heading"><h2>箱根駅伝 コースガイド</h2><button class="eh-ghost" type="button" data-route="prediction">区間配置・予想を見る</button></div>'+(inHistory?'':'<div class="ev4-tabs" aria-label="全10区間">'+legs.map((_,i)=>'<button type="button" data-ev4-leg="'+i+'" aria-pressed="'+(i===0)+'"><strong>'+ (i+1) +'</strong>区<small>'+(i<5?'往路':'復路')+'</small></button>').join('')+'</div>')+'<article class="ev4-panel"><div class="ev4-top"><div><div id="ev4-label" class="ev4-tag"></div><h3 id="ev4-title"></h3><p id="ev4-desc"></p></div><div class="ev4-distance" id="ev4-total"></div></div><div class="ev4-readouts"><div><small>走行距離</small><strong id="ev4-km"></strong><small>km</small></div><div><small>残り距離</small><strong id="ev4-remaining"></strong><small>km</small></div><div><small>参考標高</small><strong id="ev4-height"></strong><small>m</small></div><div><small>地点標高差（終点−起点）</small><strong id="ev4-net"></strong><small>m</small></div></div><canvas id="ev4-profile" role="img" aria-label="公式高低図を参考にした区間別の距離・路面標高の概算グラフ"></canvas><div class="ev4-transport"><button id="ev4-play" type="button" aria-pressed="false">▶ コース再生</button><input id="ev4-slider" type="range" min="0" max="21.3" step="0.1" value="0" aria-label="区間内の走行距離"><button id="ev4-reset" type="button">最初へ</button></div><div class="ev4-stations"><h4>主な通過地点</h4><div id="ev4-checkpoints"></div></div><p class="ev4-note">現行コースの参考図です。過去大会では距離や経路が異なる場合があります。公式高低図の曲線を目視で読み取った概算。橋の上り下りを含む道路の起伏を反映し、点間は直線補間しています。表示距離・標高は測量値ではありません。縦軸の範囲は区間に応じて変更しています。<a href="'+official+'" target="_blank" rel="noopener">公式コース紹介</a> ／ <a id="ev4-source" target="_blank" rel="noopener">選択区間の公式高低図</a></p></article></section>';}
function heroMarkup(){return '<div class="ev4-backdrop" aria-hidden="true"><img id="ev4-photo-0" class="ev4-photo visible" src="'+url(photos[0])+'" alt="" fetchpriority="high"><img id="ev4-photo-1" class="ev4-photo" alt=""></div>';}
function heroCaption(){return '<div class="ev4-slideshow"><span id="ev4-photo-status" class="ev4-sr-only" role="status"></span><div class="ev4-slide-buttons"><button type="button" id="ev4-prev" aria-label="前の風景">‹</button><button type="button" id="ev4-slide-pause" aria-label="風景スライドショーを一時停止" aria-pressed="false">Ⅱ</button><button type="button" id="ev4-next" aria-label="次の風景">›</button></div></div>';}
function photoCredits(){return '<details class="ev4-photo-sources"><summary>写真出典・ライセンス</summary><ul>'+photos.map(p=>'<li><a href="'+source(p)+'" target="_blank" rel="noopener">'+esc(p[2])+'</a> — '+esc(p[3])+' / Wikimedia Commons · <a href="'+p[5]+'" target="_blank" rel="noopener">'+esc(p[4])+'</a></li>').join('')+'</ul><p>写真は背景表示に合わせてトリミング・色調調整しています。</p></details>';}
const previous=templates.home;
templates.home=function(){let html=previous();
 html=html.replace(/<img class="eh-hero-photo"[^>]*><video id="ev3-hero-motion"[\s\S]*?<\/video>/,heroMarkup());
 html=html.replace(/<p class="ev3-motion-caption">[^<]*<\/p>/,heroCaption());
 const start=html.indexOf('<section class="ev3-section eh-reveal" id="ev3-course">'),end=html.indexOf('<section class="ev3-section eh-reveal" id="ev3-athletes">');
 if(start>=0&&end>start)html=html.slice(0,start)+courseMarkup()+html.slice(end);
 return html.replace(/<\/section>\s*$/,photoCredits()+"</section>");
};
function draw(){const canvas=$('ev4-profile');if(!canvas)return;const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const d=getLeg(),pts=d[6],w=rect.width,h=rect.height,dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const c=canvas.getContext('2d');if(!c)return;c.scale(dpr,dpr);
 const dark=document.documentElement.dataset.eaTheme!=='light',text=dark?'#d1d5de':'#334155',grid=dark?'#343a45':'#ccd5de',accent=dark?'#fa7790':'#b31c3b';
 const max=Math.max(...pts.map(p=>p[1])),step=max>300?200:max>30?20:5,top=Math.max(20,Math.ceil((max+0.01)/step)*step);
 const left=43,right=15,t=20,b=h-32,X=k=>left+(w-left-right)*k/d[0],Y=z=>b-(b-t)*z/top;
 c.fillStyle=dark?'#0b0d11':'#f4f6f9';c.fillRect(0,0,w,h);c.font='11px system-ui';c.textAlign='right';c.textBaseline='middle';
 for(let z=0;z<=top;z+=step){c.strokeStyle=grid;c.beginPath();c.moveTo(left,Y(z));c.lineTo(w-right,Y(z));c.stroke();c.fillStyle=text;c.fillText(z,left-7,Y(z));}
 c.textAlign='center';c.textBaseline='top';const ticks=[0,5,10,15,...(d[0]>22?[20]:[]),d[0]];
 ticks.forEach(k=>{c.fillStyle=text;c.fillText(k===d[0]?k.toFixed(1):String(k),X(k),b+8);});
 c.textAlign='left';c.fillText('m',7,4);c.textAlign='right';c.fillText('km',w-6,h-14);
 const g=c.createLinearGradient(0,t,0,b);g.addColorStop(0,dark?'#e34b6c88':'#d94a6b66');g.addColorStop(1,dark?'#e34b6c12':'#d94a6b06');
 c.beginPath();c.moveTo(X(0),b);pts.forEach(p=>c.lineTo(X(p[0]),Y(p[1])));c.lineTo(X(d[0]),b);c.closePath();c.fillStyle=g;c.fill();
 c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.strokeStyle=accent;c.lineWidth=2.5;c.stroke();
 d[5].forEach(p=>{c.beginPath();c.arc(X(p[0]),Y(p[1]),3,0,Math.PI*2);c.fillStyle=accent;c.fill();});
 if(leg===0||leg===9){const peaks=leg===0?[[7.8,'新八ツ山橋'],[18.2,'六郷橋']]:[[3.3,'六郷橋'],[13.5,'新八ツ山橋']];c.font='11px system-ui';c.textAlign='center';c.textBaseline='bottom';c.fillStyle=text;peaks.forEach(([d0,name])=>c.fillText(name,Math.min(w-right-28,Math.max(left+26,X(d0))),Math.max(t+12,Y(profile(d,d0))-8),80));}
 const x=X(km),y=Y(profile(d,km));c.strokeStyle=dark?'#fff':'#111827';c.setLineDash([4,4]);c.beginPath();c.moveTo(x,t);c.lineTo(x,b);c.stroke();c.setLineDash([]);c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fillStyle=dark?'#fff':'#111827';c.fill();c.strokeStyle=accent;c.lineWidth=2;c.stroke();
}
function update(){const d=getLeg(),p=d[5];if(!$('ev4-km'))return;$('ev4-km').textContent=km.toFixed(1);$('ev4-remaining').textContent=Math.max(0,d[0]-km).toFixed(1);$('ev4-height').textContent=Math.round(profile(d,km));$('ev4-slider').value=km;const net=p.at(-1)[1]-p[0][1];$('ev4-net').textContent=(net>0?'+':'')+net;draw();}
function choose(i){leg=Math.max(0,Math.min(9,i));km=0;stop();const d=getLeg();$('ev4-label').textContent=(leg<5?'往路':'復路')+' '+(leg+1)+'区 / '+d[3];$('ev4-title').textContent=d[1]+' → '+d[2];$('ev4-desc').textContent=d[4];$('ev4-total').innerHTML=d[0].toFixed(1)+' <small>km</small>';$('ev4-slider').max=d[0];$('ev4-source').href='https://www.hakone-ekiden.jp/_assets/images/img_height_'+String(leg+1).padStart(2,'0')+'.jpg';$('ev4-checkpoints').innerHTML=d[5].map((p,i)=>'<button type="button" data-ev4-km="'+p[0]+'"><strong>'+p[0].toFixed(1)+'<small> km</small></strong><span>'+esc(p[2])+'</span><b>約 '+p[1]+' m</b></button>').join('');$('ev4-course').querySelectorAll('[data-ev4-leg]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ev4Leg)===leg)));update();}
function stop(){if(timer!==null){clearInterval(timer);timer=null;}const b=$('ev4-play');if(b){b.textContent='▶ コース再生';b.setAttribute('aria-pressed','false');}}
function play(){if(timer!==null){stop();return;}if(km>=getLeg()[0])km=0;const b=$('ev4-play');b.textContent='Ⅱ 一時停止';b.setAttribute('aria-pressed','true');timer=setInterval(()=>{if(!$('ev4-course')){stop();return;}km=Math.min(getLeg()[0],km+.1);update();if(km>=getLeg()[0])stop();},120);}
function show(i,direction=1,attempt=0){if(!$('ev4-photo-0'))return;if(attempt>=photos.length){if(!$('ev4-photo-'+activeImage).naturalWidth){$('ev4-photo-status').textContent='風景写真を読み込めませんでした。';}return;}i=(i+photos.length)%photos.length;const currentToken=++token,next=1-activeImage,el=$('ev4-photo-'+next);el.onload=()=>{if(token!==currentToken||!el.isConnected)return;$('ev4-photo-'+activeImage)?.classList.remove('visible');el.classList.add('visible');activeImage=next;slide=i;$('ev4-photo-status').textContent='';};el.onerror=()=>{if(token===currentToken)show(i+direction,direction,attempt+1);};el.src=url(photos[i]);}
function syncSlideshow(){clearInterval(slideTimer);slideTimer=null;const home=$('eh-home');if(!home||slidePaused||media.matches||document.hidden||home.classList.contains('eh-paused')||navigator.connection?.saveData)return;slideTimer=setInterval(()=>show(slide+1),6500);}
const numeric=/^[+±−-]?(?:\d[\d,]*(?:\.\d+)?(?::\d{1,2}(?:\.\d+)?)?)(?::\d{1,2}(?:\.\d+)?)?(?:\s*(?:%|点|位|秒|分|m|km|件|人|校|年|区|回))?$/;
function numberFonts(){const app=$('app');if(!app)return;app.querySelectorAll('td, .ea-rank, .ea-value, .ea-score, .ea-points, .score, .rank, .time, .record-time, .pb-time').forEach(el=>el.classList.toggle('ev4-num',numeric.test(el.textContent.trim())));}
let fontFrame=0;function queueFonts(){if(!fontFrame)fontFrame=requestAnimationFrame(()=>{fontFrame=0;numberFonts();});}
function unmount(){stop();clearInterval(slideTimer);slideTimer=null;token++;rootObserver?.disconnect();fitObserver?.disconnect();}
function mount(route){const app=$('app');if(route==='history'&&!$('ev4-course')&&app){const page=app.querySelector('.page')||app.firstElementChild||app,header=page.querySelector('.page-header');const host=document.createElement('div');host.innerHTML=courseMarkup(true);const section=host.firstElementChild;const digest=$('hakone-digest');if(digest)digest.after(section);else if(header)header.after(section);else page.prepend(section);}
 if($('ev4-course')){choose(route==='history'?(window.hakoneHistorySelection?.current().section??1)-1:0);if(typeof ResizeObserver==='function'){fitObserver=new ResizeObserver(draw);fitObserver.observe($('ev4-profile'));}}
 if($('ev4-photo-0')){slide=0;activeImage=0;slidePaused=false;const first=$('ev4-photo-0');first.onerror=()=>show(1);if(first.complete&&!first.naturalWidth)show(1);rootObserver=new MutationObserver(syncSlideshow);rootObserver.observe($('eh-home'),{attributes:true,attributeFilter:['class']});syncSlideshow();}
 queueFonts();
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ev4Leg!==undefined){choose(Number(b.dataset.ev4Leg));return;}if(b.dataset.ev4Km!==undefined){stop();km=Number(b.dataset.ev4Km);update();return;}switch(b.id){case 'ev4-play':play();break;case 'ev4-reset':stop();km=0;update();break;case 'ev4-prev':show(slide-1,-1);syncSlideshow();break;case 'ev4-next':show(slide+1);syncSlideshow();break;case 'ev4-slide-pause':slidePaused=!slidePaused;b.textContent=slidePaused?'▶':'Ⅱ';b.setAttribute('aria-pressed',String(slidePaused));b.setAttribute('aria-label',slidePaused?'風景スライドショーを再開':'風景スライドショーを一時停止');syncSlideshow();break;}});
document.addEventListener('hakone-history-change',e=>{
 if($('hakone-history')&&$('ev4-course')&&leg!==e.detail.section-1)choose(e.detail.section-1);
});
document.addEventListener('input',e=>{if(e.target.id==='ev4-slider'){stop();km=Number(e.target.value);update();}});
document.addEventListener('visibilitychange',()=>{syncSlideshow();if(document.hidden)stop();});media.addEventListener?.('change',()=>{syncSlideshow();if(media.matches)stop();});
window.addEventListener('resize',draw);
const oldRender=render;render=function(route='home'){unmount();const ret=oldRender(route);mount(route);return ret;};
if($('app')){observer=new MutationObserver(queueFonts);observer.observe($('app'),{childList:true,subtree:true,characterData:true});new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-ea-theme']});}
render(location.hash.slice(1)||'home');
})();
