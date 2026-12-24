(() => {
  const origin='https://www.ntv.co.jp';
  const archive=year=>origin+'/hakone/category/'+encodeURIComponent(`第${year-1924}回箱根駅伝区間ダイジェスト`);

  window.hakoneDigestMarkup = (year,section) => {
    const video=window.hakoneDigestVideos?.[year]?.[section];
    const title=`<p class="hakone-digest-label">${year}年 ｜ ${section}区</p><h2 id="hakone-digest-title">区間ダイジェスト</h2>`;
    if(video){
      const image=video.thumbnail?`<img class="hakone-digest-image" src="${origin+video.thumbnail}" alt="" loading="lazy" decoding="async" width="640" height="360">`:'';
      const duration=video.duration?`<span class="hakone-digest-duration">${video.duration}</span>`:'';
      return title+`<a class="hakone-digest-link" href="${origin+video.path}" target="_blank" rel="noopener noreferrer">
        <span class="hakone-digest-poster">${image}<span aria-hidden="true" class="hakone-digest-play">▶</span>${duration}</span>
        <span class="hakone-digest-caption">${section}区のダイジェストを見る <small>日テレ公式・別タブ</small></span>
      </a>`;
    }
    if(year>=1987){
      return title+`<p>この区間の動画は確認できていません。</p><a href="${archive(year)}" target="_blank" rel="noopener noreferrer">日テレ公式で大会の動画一覧を開く</a>`;
    }
    return title+'<p>日テレの全区間ダイジェストは1987年大会以降が対象です。</p>';
  };
  document.addEventListener('error',event=>{
    if(event.target instanceof HTMLImageElement&&event.target.matches('.hakone-digest-image'))event.target.hidden=true;
  },true);
})();
