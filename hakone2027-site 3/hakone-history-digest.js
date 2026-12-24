/* Public official watch-page links, confirmed by edition and section. */
(() => {
  const movieIds={
  "2001": {
    "1": "3759i9buadhm7gbfkatr"
  },
  "2022": {
    "1": "3759wrrndvzkiz3o66gb",
    "2": "3759bj4n69xqrqoqysdr",
    "3": "37592q57c02o8zm5c9od",
    "4": "3759mz4zhw4s3m7o9ei1",
    "5": "3759r16ftniju0lwi90i",
    "8": "37590hr3cl6dsbmld759",
    "10": "3759tpc8stvxd0skfl4u"
  },
  "2025": {
    "1": "3759kh1ifb0csf3nuemy",
    "2": "37596r9px9nyci82vdwv",
    "3": "3759qh2bri0xm3n2m078",
    "4": "3759c77ar1r3lhb7a7bc",
    "5": "3759zkf1rnsjpqpitt68",
    "6": "3759w76vrw5eo58xf7uk",
    "7": "37596mt3gb2m2oqx1z0t",
    "8": "3759nzl2x6jgbr649h17",
    "9": "3759phgqxox3yzsqhgla",
    "10": "3759aguima2m1muw3lwz"
  },
  "2026": {
    "1": "37592idpfyojkuzw3edv",
    "2": "3759z00ry0fitt4pw6hp",
    "3": "3759wk3o1hc88nru5w1d",
    "4": "37599pjl6n1nkby2rqc1",
    "5": "3759jef1dncs34mujcmj",
    "6": "3759nkpseve10esfgz7o",
    "7": "37597sr5niszy1hg9hvt",
    "8": "3759awtk74q933pneq0u",
    "9": "37594bc410upe8wkyt2q",
    "10": "37591mi111ovm3tscglp"
  }
};
  const ntv='https://www.ntv.co.jp/hakone/';
  const archive=(year)=>ntv+'category/'+encodeURIComponent(`第${year-1924}回箱根駅伝区間ダイジェスト`);
  window.hakoneDigestMarkup = (year,section) => {
    const id=movieIds[year]?.[section];
    const title=`<p class="hakone-digest-label">${year}年 ｜ ${section}区</p><h2 id="hakone-digest-title">区間ダイジェスト</h2>`;
    if(id){
      return title+`<a class="hakone-digest-link" href="${ntv}movies/${id}.html" target="_blank" rel="noopener noreferrer"><span aria-hidden="true" class="hakone-digest-play">▶</span><span>日テレ公式で${section}区を見る<small>別タブで開きます</small></span></a>`;
    }
    if(year>=1987&&year<=2026){
      return title+`<p>この区間の個別リンクはデモ未登録です。</p><a href="${archive(year)}" target="_blank" rel="noopener noreferrer">日テレ公式で大会の動画一覧を開く</a>`;
    }
    return title+'<p>日テレの全区間ダイジェストは1987年大会以降が対象です。</p>';
  };
})();
