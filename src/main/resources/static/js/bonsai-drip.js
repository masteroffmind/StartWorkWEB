(function () {
  const canvas = document.getElementById('bonsai-drip-canvas');
  const bonsaiEl = document.querySelector('.bonsai-silhouette');
  if (!canvas || !bonsaiEl) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Нижние точки каждого "облака листвы" в координатах viewBox SVG (0..260, 0..340) —
  // именно отсюда будут срываться капли. Координаты взяты из ellipse-кругов в index.html.
  const FOLIAGE_DRIP_POINTS_VB = [
    { x: 58, y: 222 },
    { x: 95, y: 210 },
    { x: 208, y: 160 },
    { x: 168, y: 146 },
    { x: 70, y: 102 },
    { x: 135, y: 74 },
    { x: 100, y: 58 }
  ];

  const VB_WIDTH = 260;
  const VB_HEIGHT = 340;

  function getBonsaiRect() {
    return bonsaiEl.getBoundingClientRect();
  }

  function vbToScreen(point, rect) {
    return {
      x: rect.left + (point.x / VB_WIDTH) * rect.width,
      y: rect.top + (point.y / VB_HEIGHT) * rect.height
    };
  }

  function makeDrip(originIndex) {
    return {
      originIndex,
      progress: Math.random(), // 0..1 вдоль падения, рандомный старт чтобы капли не были синхронны
      speed: 0.006 + Math.random() * 0.006,
      sway: -0.3 + Math.random() * 0.6,
      r: 1.6 + Math.random() * 1.4,
      fallLen: 26 + Math.random() * 30,
      delay: Math.random() * 200 // кадров ожидания перед повторным падением
    };
  }

  // На каждую точку листвы — по 1-2 капли, чтобы не падали слишком часто и хаотично
  const drips = [];
  FOLIAGE_DRIP_POINTS_VB.forEach((_, i) => {
    drips.push(makeDrip(i));
    if (Math.random() > 0.5) drips.push(makeDrip(i));
  });

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const rect = getBonsaiRect();
    // Если бонсай вне экрана (например на узкой мобильной раскладке прокрутили) — не рисуем
    if (rect.width === 0) {
      requestAnimationFrame(tick);
      return;
    }

    for (const d of drips) {
      if (d.delay > 0) {
        d.delay -= 1;
        continue;
      }

      const origin = vbToScreen(FOLIAGE_DRIP_POINTS_VB[d.originIndex], rect);
      const y = origin.y + d.progress * d.fallLen;
      const x = origin.x + d.sway * d.progress * 4;
      const fade = 1 - d.progress; // капля тает к концу падения

      ctx.fillStyle = `rgba(210, 224, 212, ${0.32 * fade})`;
      ctx.beginPath();
      ctx.ellipse(x, y, d.r * 0.6, d.r, 0, 0, Math.PI * 2);
      ctx.fill();

      // тонкий блик на капле
      ctx.fillStyle = `rgba(255, 255, 255, ${0.25 * fade})`;
      ctx.beginPath();
      ctx.arc(x - d.r * 0.2, y - d.r * 0.3, d.r * 0.3, 0, Math.PI * 2);
      ctx.fill();

      d.progress += d.speed;
      if (d.progress >= 1) {
        Object.assign(d, makeDrip(d.originIndex), { delay: 30 + Math.random() * 250 });
      }
    }

    requestAnimationFrame(tick);
  }

  tick();
})();
