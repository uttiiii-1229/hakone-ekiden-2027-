// 2026-08-28: ホームの総合戦力ランキングを全校アイコン＋単色ゲージに統一。
(() => {
  function patchHomeRankingVisuals(){
    document.querySelectorAll('.home-rank-row').forEach((row) => {
      const nameEl = row.querySelector('.home-rank-team strong');
      const teamName = nameEl ? nameEl.textContent.trim() : '';
      if (!teamName) return;

      const [mark,gaugeColor,ink,badge=gaugeColor] = forecastTeamVisual20261012(teamName);

      const teamWrap = row.querySelector('.home-rank-team');
      let icon = teamWrap && teamWrap.querySelector('.home-rank-mark');
      if (teamWrap && !icon) {
        icon = document.createElement('span');
        icon.className = 'home-rank-mark';
        teamWrap.insertBefore(icon, nameEl);
      }
      if (icon) {
        icon.textContent = mark;
        icon.style.background = badge;
        icon.style.color = ink;
        icon.style.borderColor = gaugeColor;
      }

      const gauge = row.querySelector('.home-rank-meter > span');
      if (gauge) {
        gauge.style.background = gaugeColor;
        gauge.style.backgroundColor = gaugeColor;
        gauge.style.backgroundImage = 'none';
      }
    });
  }

  const root = document.getElementById('app');
  if (root) {
    new MutationObserver(() => requestAnimationFrame(patchHomeRankingVisuals))
      .observe(root, {childList:true, subtree:true});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', patchHomeRankingVisuals, {once:true});
  } else {
    patchHomeRankingVisuals();
  }
})();
