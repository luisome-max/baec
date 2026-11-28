const ParticleSystem = (() => {
  const canvas = document.getElementById('particles-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let frame = null;
  let mouseX = -9999;
  let mouseY = -9999;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function build() {
    const count = Math.min(70, Math.max(20, Math.floor(window.innerWidth / 18)));
    particles = [];
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.45 + 0.12
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    const rgb = light ? '26,35,126' : '0,188,212';

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
      const dx = mouseX - p.x;
      const dy = mouseY - p.y;
      if (Math.abs(dx) < 150 && Math.abs(dy) < 150) {
        p.x -= dx * 0.004;
        p.y -= dy * 0.004;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + rgb + ',' + p.alpha + ')';
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 115) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.1 * (1 - dist / 115)) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function init() {
    resize();
    build();
    draw();
    window.addEventListener('resize', () => { resize(); build(); });
    document.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
  }

  function destroy() { if (frame) cancelAnimationFrame(frame); frame = null; }

  return { init, destroy };
})();