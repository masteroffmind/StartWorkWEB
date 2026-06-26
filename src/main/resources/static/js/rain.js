(function () {
  const canvas = document.getElementById('rain-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Три слоя дождя: дальний (мелкий, медленный, тусклый),
  // средний и ближний (крупный, быстрый, ярче) — даёт ощущение глубины.
  const LAYERS = [
    { count: 70, lenMin: 6, lenMax: 12, speedMin: 2, speedMax: 3.5, opacityMin: 0.05, opacityMax: 0.1, width: 1 },
    { count: 90, lenMin: 12, lenMax: 20, speedMin: 4, speedMax: 6, opacityMin: 0.1, opacityMax: 0.18, width: 1 },
    { count: 60, lenMin: 20, lenMax: 32, speedMin: 7, speedMax: 10, opacityMin: 0.16, opacityMax: 0.26, width: 1.4 }
  ];

  function makeDrop(layer) {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: layer.lenMin + Math.random() * (layer.lenMax - layer.lenMin),
      speed: layer.speedMin + Math.random() * (layer.speedMax - layer.speedMin),
      opacity: layer.opacityMin + Math.random() * (layer.opacityMax - layer.opacityMin),
      drift: -0.4 + Math.random() * 0.8,
      width: layer.width
    };
  }

  const drops = [];
  LAYERS.forEach((layer) => {
    for (let i = 0; i < layer.count; i++) drops.push(makeDrop(layer));
  });

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(201, 216, 200, 1)';
    ctx.lineCap = 'round';

    for (const d of drops) {
      ctx.globalAlpha = d.opacity;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.drift * 2, d.y + d.len);
      ctx.stroke();

      d.y += d.speed;
      d.x += d.drift;

      if (d.y > canvas.height) {
        d.y = -d.len;
        d.x = Math.random() * canvas.width;
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }

  tick();
})();
