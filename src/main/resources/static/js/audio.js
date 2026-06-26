(function () {
  const audio = document.getElementById('lofi-audio');
  const toggleBtn = document.getElementById('audio-toggle-btn');
  const audioBar = document.getElementById('audio-bar');
  if (!audio || !toggleBtn) return;

  let muted = false;

  function tryAutoplay() {
    audio.volume = 0.35;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Браузер заблокировал автоплей без взаимодействия пользователя —
        // запускаем музыку по первому клику в любом месте страницы.
        const resume = () => {
          audio.play().catch(() => {});
          document.removeEventListener('click', resume);
        };
        document.addEventListener('click', resume, { once: true });
      });
    }
  }

  audio.addEventListener('error', () => {
    audioBar.innerHTML = '<span>lofi.mp3 не найден — положи файл в static/audio/</span>';
  });

  toggleBtn.addEventListener('click', () => {
    muted = !muted;
    audio.muted = muted;
    toggleBtn.innerHTML = muted
      ? '<i class="ti ti-volume-off"></i>'
      : '<i class="ti ti-volume" ></i>';
    toggleBtn.textContent = muted ? '🔇' : '🔊';
  });

  tryAutoplay();
})();
