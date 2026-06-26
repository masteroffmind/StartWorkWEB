(function () {
  const canvas = document.getElementById('glass-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // --- Боке-огоньки на фоне: размытые светящиеся пятна, медленно дрейфующие ---
  const BOKEH_COUNT = 9;
  const bokehColors = [
    'rgba(212, 166, 160, OPACITY)', // тёплый розовый закат
    'rgba(125, 157, 143, OPACITY)', // мягкий зелёный сада
    'rgba(58, 90, 110, OPACITY)'    // приглушённый синий дождя
  ];

  function makeBokeh() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 60 + Math.random() * 90,
      color: bokehColors[Math.floor(Math.random() * bokehColors.length)],
      baseOpacity: 0.05 + Math.random() * 0.06,
      phase: Math.random() * Math.PI * 2,
      vx: -0.05 + Math.random() * 0.1,
      vy: -0.03 + Math.random() * 0.06
    };
  }

  const bokehLights = Array.from({ length: BOKEH_COUNT }, makeBokeh);

  function drawBokeh(time) {
    for (const b of bokehLights) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 0.0006 + b.phase);
      const opacity = b.baseOpacity * pulse;
      const gradient = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      gradient.addColorStop(0, b.color.replace('OPACITY', opacity.toFixed(3)));
      gradient.addColorStop(1, b.color.replace('OPACITY', '0'));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      b.x += b.vx;
      b.y += b.vy;
      if (b.x < -b.r) b.x = canvas.width + b.r;
      if (b.x > canvas.width + b.r) b.x = -b.r;
      if (b.y < -b.r) b.y = canvas.height + b.r;
      if (b.y > canvas.height + b.r) b.y = -b.r;
    }
  }

  // --- Капли на стекле: стекают вниз, оставляя короткий смазанный след ---
  const DROPLET_COUNT = 22;

  function makeDroplet() {
    return {
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height,
      r: 2 + Math.random() * 4,
      speed: 0.6 + Math.random() * 1.4,
      trail: [],
      wobble: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 400 + Math.random() * 500
    };
  }

  const droplets = Array.from({ length: DROPLET_COUNT }, makeDroplet);

  function drawDroplets() {
    for (const d of droplets) {
      d.wobble += 0.02;
      const sway = Math.sin(d.wobble) * 0.3;
      d.x += sway;
      d.y += d.speed;
      d.life += 1;

      d.trail.push({ x: d.x, y: d.y });
      if (d.trail.length > 14) d.trail.shift();

      // след капли — тонкая затухающая линия
      for (let i = 0; i < d.trail.length - 1; i++) {
        const t = i / d.trail.length;
        ctx.strokeStyle = `rgba(220, 230, 220, ${0.06 * t})`;
        ctx.lineWidth = d.r * 0.4;
        ctx.beginPath();
        ctx.moveTo(d.trail[i].x, d.trail[i].y);
        ctx.lineTo(d.trail[i + 1].x, d.trail[i + 1].y);
        ctx.stroke();
      }

      // сама капля — мягкий блик
      const grad = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
      grad.addColorStop(0.5, 'rgba(220, 230, 220, 0.15)');
      grad.addColorStop(1, 'rgba(220, 230, 220, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();

      if (d.y > canvas.height + 20 || d.life > d.maxLife) {
        Object.assign(d, makeDroplet(), { y: -10 });
      }
    }
  }

  function tick(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBokeh(time);
    drawDroplets();
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
