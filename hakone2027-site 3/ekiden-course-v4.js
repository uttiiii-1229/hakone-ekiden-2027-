/* Course distances: official Hakone Ekiden. Checkpoint elevations: RUN CLIP's
   GSI elevation-tile calculations, rounded, not official distance markers or bridge deck heights.
   Each line between samples is interpolation, not a measured continuous profile. */
(() => {
'use strict';
if(typeof render!=='function'||typeof templates==='undefined')return;
const official='https://www.hakone-ekiden.jp/course/index.php';
const legs=[
 [21.3,'大手町','鶴見','集団走・終盤の仕掛け','新八ツ山橋と六郷橋がアクセント。17km過ぎの動きに注目。',[[0,4,'大手町'],[7.2,5,'品川駅前'],[7.8,13,'新八ツ山橋'],[15.3,3,'京急蒲田'],[17.4,3,'六郷橋'],[21.3,1,'鶴見']]],
 [23.1,'鶴見','戸塚','花の2区・エース対決','横浜駅を過ぎて権太坂へ。最後の約3kmも起伏が続き、余力が問われる。',[[0,1,'鶴見'],[8.4,2,'横浜駅前'],[14.6,36,'権太坂'],[15.4,58,'最高地点付近'],[23.1,48,'戸塚']]],
 [21.4,'戸塚','平塚','湘南・スピード勝負','序盤の高低差から海岸線へ。下りでペースを作り、海風に対応できるか。',[[0,52,'戸塚'],[1.1,68,'最高地点付近'],[5.8,11,'遊行寺坂'],[6,10,'藤沢橋'],[11.9,6,'浜須賀'],[17.9,8,'湘南大橋'],[21.4,4,'平塚']]],
 [20.9,'平塚','小田原','山へのつなぎ・終盤の上り','大磯・二宮を通過。小田原市街から中継所にかけて緩い上りが待つ。',[[0,4,'平塚'],[1.5,10,'大磯駅付近'],[7.2,21,'二宮駅付近'],[17.9,7,'小田原市内'],[20.9,34,'小田原']]],
 [20.8,'小田原','芦ノ湖','山上り・往路の決戦','湯本から大平台・宮ノ下を経て標高約874mの国道1号最高点へ。そこから芦ノ湖へ下る。',[[0,35,'小田原'],[2.8,93,'箱根湯本'],[7.5,351,'大平台'],[9.3,424,'宮ノ下'],[11.8,614,'小涌園'],[16.3,872,'国道1号最高地点'],[19.1,730,'元箱根'],[20.8,728,'芦ノ湖']]],
 [20.8,'芦ノ湖','小田原','山下り・復路の起点','序盤は最高地点まで上り、その後は急な下り。最後の平地への切り替えが重要。',[[0,727,'芦ノ湖'],[1.8,729,'元箱根'],[4.6,873,'国道1号最高地点'],[9.1,615,'小涌園'],[11.7,419,'宮ノ下'],[13.4,346,'大平台'],[18.1,93,'箱根湯本'],[20.8,36,'小田原']]],
 [21.3,'小田原','平塚','単独走・リズム維持','小田原から海沿いへ向かう。中盤以降の細かな起伏でペースを乱さないことが重要。',[[0,34,'小田原'],[2.9,7,'小田原市内'],[13.7,21,'二宮駅付近'],[19.3,10,'大磯駅付近'],[21.3,4,'平塚']]],
 [21.4,'平塚','戸塚','後半の遊行寺坂','湘南の海沿いから藤沢へ。後半の坂に備え、ペースを維持する力が必要。',[[0,4,'平塚'],[3.5,9,'湘南大橋'],[9.5,6,'浜須賀'],[15.4,9,'藤沢橋'],[15.7,14,'遊行寺坂'],[20.3,69,'最高地点付近'],[21.4,56,'戸塚']]],
 [23.1,'戸塚','鶴見','長距離の持続力・追い上げ','戸塚を出て権太坂を下り、横浜の市街地へ。シード争いや逆転に注目。',[[0,51,'戸塚'],[7.7,58,'最高地点付近'],[8.6,36,'権太坂'],[14.7,3,'横浜駅前'],[23.1,1,'鶴見']]],
 [23,'鶴見','大手町','最終区間・フィニッシュ','多摩川を越え、品川・日本橋を経由して大手町へ。最後まで安定したペースが鍵。',[[0,1,'鶴見'],[3.9,3,'六郷橋'],[6,3,'京急蒲田'],[13.5,15,'最高地点付近'],[13.6,13,'新八ツ山橋'],[14.1,5,'品川駅前'],[22.1,4,'日本橋'],[23,3,'大手町']]]
];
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
function profile(d,k){const pts=d[5];let i=pts.findIndex(p=>p[0]>=k);if(i<=0)return pts[i<0?pts.length-1:0][1];const a=pts[i-1],b=pts[i];if(k===b[0])return b[1];return a[1]+(b[1]-a[1])*(k-a[0])/(b[0]-a[0]);}
function courseMarkup(){return '<section id="ev4-course" class="ev4-course"><div class="eh-section-title ev4-heading"><h2>箱根駅伝 コースガイド</h2><button class="eh-ghost" type="button" data-route="prediction">区間配置・予想を見る</button></div><div class="ev4-tabs" aria-label="全10区間">'+legs.map((_,i)=>'<button type="button" data-ev4-leg="'+i+'" aria-pressed="'+(i===0)+'"><strong>'+ (i+1) +'</strong>区<small>'+(i<5?'往路':'復路')+'</small></button>').join('')+'</div><article class="ev4-panel"><div class="ev4-top"><div><div id="ev4-label" class="ev4-tag"></div><h3 id="ev4-title"></h3><p id="ev4-desc"></p></div><div class="ev4-distance" id="ev4-total"></div></div><div class="ev4-readouts"><div><small>走行距離</small><strong id="ev4-km"></strong><small>km</small></div><div><small>残り距離</small><strong id="ev4-remaining"></strong><small>km</small></div><div><small>参考標高</small><strong id="ev4-height"></strong><small>m</small></div><div><small>地点標高差（終点−起点）</small><strong id="ev4-net"></strong><small>m</small></div></div><canvas id="ev4-profile" role="img" aria-label="選択した区間の主要地点標高をつないだ参考グラフ"></canvas><div class="ev4-transport"><button id="ev4-play" type="button" aria-pressed="false">▶ コース再生</button><input id="ev4-slider" type="range" min="0" max="21.3" step="0.1" value="0" aria-label="区間内の走行距離"><button id="ev4-reset" type="button">最初へ</button></div><div class="ev4-stations"><h4>主な通過地点</h4><div id="ev4-checkpoints"></div></div><p class="ev4-note">地点間を直線補間した参考グラフ。標高は地形データに基づく概算で、橋の路面高・細かな起伏は反映していません。中継所の終点距離は公式距離に合わせています。<a href="'+official+'" target="_blank" rel="noopener">公式コース・高低図</a> ／ <a id="ev4-source" target="_blank" rel="noopener">地点データ出典（RUN CLIP・国土地理院）</a></p></article></section>';}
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
 const d=getLeg(),pts=d[5],w=rect.width,h=rect.height,dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const c=canvas.getContext('2d');if(!c)return;c.scale(dpr,dpr);
 const dark=document.documentElement.dataset.eaTheme!=='light',text=dark?'#d1d5de':'#334155',grid=dark?'#343a45':'#ccd5de',accent=dark?'#fa7790':'#b31c3b';
 const max=Math.max(...pts.map(p=>p[1])),step=max>300?300:max>30?20:5,top=Math.ceil(max/step)*step||step;
 const left=43,right=15,t=20,b=h-32,X=k=>left+(w-left-right)*k/d[0],Y=z=>b-(b-t)*z/top;
 c.fillStyle=dark?'#0b0d11':'#f4f6f9';c.fillRect(0,0,w,h);c.font='11px system-ui';c.textAlign='right';c.textBaseline='middle';
 for(let z=0;z<=top;z+=step){c.strokeStyle=grid;c.beginPath();c.moveTo(left,Y(z));c.lineTo(w-right,Y(z));c.stroke();c.fillStyle=text;c.fillText(z,left-7,Y(z));}
 c.textAlign='center';c.textBaseline='top';const ticks=[0,5,10,15,...(d[0]>22?[20]:[]),d[0]];
 ticks.forEach(k=>{c.fillStyle=text;c.fillText(k===d[0]?k.toFixed(1):String(k),X(k),b+8);});
 c.textAlign='left';c.fillText('m',7,4);c.textAlign='right';c.fillText('km',w-6,h-14);
 const g=c.createLinearGradient(0,t,0,b);g.addColorStop(0,dark?'#e34b6c88':'#d94a6b66');g.addColorStop(1,dark?'#e34b6c12':'#d94a6b06');
 c.beginPath();c.moveTo(X(0),b);pts.forEach(p=>c.lineTo(X(p[0]),Y(p[1])));c.lineTo(X(d[0]),b);c.closePath();c.fillStyle=g;c.fill();
 c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.strokeStyle=accent;c.lineWidth=2.5;c.stroke();
 pts.forEach((p,i)=>{c.beginPath();c.arc(X(p[0]),Y(p[1]),3,0,Math.PI*2);c.fillStyle=accent;c.fill();});
 const x=X(km),y=Y(profile(d,km));c.strokeStyle=dark?'#fff':'#111827';c.setLineDash([4,4]);c.beginPath();c.moveTo(x,t);c.lineTo(x,b);c.stroke();c.setLineDash([]);c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fillStyle=dark?'#fff':'#111827';c.fill();c.strokeStyle=accent;c.lineWidth=2;c.stroke();
}
function update(){const d=getLeg(),p=d[5];if(!$('ev4-km'))return;$('ev4-km').textContent=km.toFixed(1);$('ev4-remaining').textContent=Math.max(0,d[0]-km).toFixed(1);$('ev4-height').textContent=Math.round(profile(d,km));$('ev4-slider').value=km;const net=p.at(-1)[1]-p[0][1];$('ev4-net').textContent=(net>0?'+':'')+net;draw();}
function choose(i){leg=Math.max(0,Math.min(9,i));km=0;stop();const d=getLeg();$('ev4-label').textContent=(leg<5?'往路':'復路')+' '+(leg+1)+'区 / '+d[3];$('ev4-title').textContent=d[1]+' → '+d[2];$('ev4-desc').textContent=d[4];$('ev4-total').innerHTML=d[0].toFixed(1)+' <small>km</small>';$('ev4-slider').max=d[0];$('ev4-source').href='https://runclip.jp/competitions/hakone/legs/'+(leg+1);$('ev4-checkpoints').innerHTML=d[5].map((p,i)=>'<button type="button" data-ev4-km="'+p[0]+'"><strong>'+p[0].toFixed(1)+'<small> km</small></strong><span>'+esc(p[2])+'</span><b>約 '+p[1]+' m</b></button>').join('');$('ev4-course').querySelectorAll('[data-ev4-leg]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ev4Leg)===leg)));update();}
function stop(){if(timer!==null){clearInterval(timer);timer=null;}const b=$('ev4-play');if(b){b.textContent='▶ コース再生';b.setAttribute('aria-pressed','false');}}
function play(){if(timer!==null){stop();return;}if(km>=getLeg()[0])km=0;const b=$('ev4-play');b.textContent='Ⅱ 一時停止';b.setAttribute('aria-pressed','true');timer=setInterval(()=>{if(!$('ev4-course')){stop();return;}km=Math.min(getLeg()[0],km+.1);update();if(km>=getLeg()[0])stop();},120);}
function show(i,direction=1,attempt=0){if(!$('ev4-photo-0'))return;if(attempt>=photos.length){if(!$('ev4-photo-'+activeImage).naturalWidth){$('ev4-photo-status').textContent='風景写真を読み込めませんでした。';}return;}i=(i+photos.length)%photos.length;const currentToken=++token,next=1-activeImage,el=$('ev4-photo-'+next);el.onload=()=>{if(token!==currentToken||!el.isConnected)return;$('ev4-photo-'+activeImage)?.classList.remove('visible');el.classList.add('visible');activeImage=next;slide=i;$('ev4-photo-status').textContent='';};el.onerror=()=>{if(token===currentToken)show(i+direction,direction,attempt+1);};el.src=url(photos[i]);}
function syncSlideshow(){clearInterval(slideTimer);slideTimer=null;const home=$('eh-home');if(!home||slidePaused||media.matches||document.hidden||home.classList.contains('eh-paused')||navigator.connection?.saveData)return;slideTimer=setInterval(()=>show(slide+1),6500);}
const numeric=/^[+±−-]?(?:\d[\d,]*(?:\.\d+)?(?::\d{1,2}(?:\.\d+)?)?)(?::\d{1,2}(?:\.\d+)?)?(?:\s*(?:%|点|位|秒|分|m|km|件|人|校|年|区|回))?$/;
function numberFonts(){const app=$('app');if(!app)return;app.querySelectorAll('td, .ea-rank, .ea-value, .ea-score, .ea-points, .score, .rank, .time, .record-time, .pb-time').forEach(el=>el.classList.toggle('ev4-num',numeric.test(el.textContent.trim())));}
let fontFrame=0;function queueFonts(){if(!fontFrame)fontFrame=requestAnimationFrame(()=>{fontFrame=0;numberFonts();});}
function unmount(){stop();clearInterval(slideTimer);slideTimer=null;token++;rootObserver?.disconnect();fitObserver?.disconnect();}
function mount(route){const app=$('app');if(route==='history'&&!$('ev4-course')&&app){const page=app.querySelector('.page')||app.firstElementChild||app,header=page.querySelector('.page-header');const host=document.createElement('div');host.innerHTML=courseMarkup();const section=host.firstElementChild;if(header)header.after(section);else page.prepend(section);}
 if($('ev4-course')){choose(0);if(typeof ResizeObserver==='function'){fitObserver=new ResizeObserver(draw);fitObserver.observe($('ev4-profile'));}}
 if($('ev4-photo-0')){slide=0;activeImage=0;slidePaused=false;const first=$('ev4-photo-0');first.onerror=()=>show(1);if(first.complete&&!first.naturalWidth)show(1);rootObserver=new MutationObserver(syncSlideshow);rootObserver.observe($('eh-home'),{attributes:true,attributeFilter:['class']});syncSlideshow();}
 queueFonts();
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ev4Leg!==undefined){choose(Number(b.dataset.ev4Leg));return;}if(b.dataset.ev4Km!==undefined){stop();km=Number(b.dataset.ev4Km);update();return;}switch(b.id){case 'ev4-play':play();break;case 'ev4-reset':stop();km=0;update();break;case 'ev4-prev':show(slide-1,-1);syncSlideshow();break;case 'ev4-next':show(slide+1);syncSlideshow();break;case 'ev4-slide-pause':slidePaused=!slidePaused;b.textContent=slidePaused?'▶':'Ⅱ';b.setAttribute('aria-pressed',String(slidePaused));b.setAttribute('aria-label',slidePaused?'風景スライドショーを再開':'風景スライドショーを一時停止');syncSlideshow();break;}});
document.addEventListener('input',e=>{if(e.target.id==='ev4-slider'){stop();km=Number(e.target.value);update();}});
document.addEventListener('visibilitychange',()=>{syncSlideshow();if(document.hidden)stop();});media.addEventListener?.('change',()=>{syncSlideshow();if(media.matches)stop();});
window.addEventListener('resize',draw);
const oldRender=render;render=function(route='home'){unmount();const ret=oldRender(route);mount(route);return ret;};
if($('app')){observer=new MutationObserver(queueFonts);observer.observe($('app'),{childList:true,subtree:true,characterData:true});new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-ea-theme']});}
render(location.hash.slice(1)||'home');
})();
