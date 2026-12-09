// 1. Theme & Mobile Nav
const htmlEl = document.documentElement;
const savedTheme = localStorage.getItem('ssky_theme') || 'dark';
htmlEl.setAttribute('data-theme', savedTheme);

const themeBtn = document.getElementById('themeToggle');
if (themeBtn) {
  themeBtn.textContent = savedTheme === 'dark' ? '☀' : '☾';
  themeBtn.addEventListener('click', () => {
    const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    htmlEl.setAttribute('data-theme', next);
    localStorage.setItem('ssky_theme', next);
    themeBtn.textContent = next === 'dark' ? '☀' : '☾';
  });
}

const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
}

// 2. Smooth Card Entrance & Magnetic Hover
document.querySelectorAll('.glass-card').forEach((card, i) => {
  setTimeout(() => card.classList.add('visible'), 120 + i * 110);
});

// 3. Native 60fps 3D Spiral Particle Galaxy (No CDN Required)
const canvas = document.getElementById('galaxy-canvas');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}, { passive: true });

const NUM = W < 768 ? 420 : 750;
const ARMS = 4;
const particles = Array.from({ length: NUM }, (_, i) => {
  const frac = Math.pow(Math.random(), 1.2);
  const r = frac * Math.min(W, H) * 0.68;
  const arm = ((i % ARMS) / ARMS) * Math.PI * 2;
  const spin = frac * 4.4;
  return {
    r,
    baseAngle: arm + spin + (Math.random() - 0.5) * 0.48,
    yOff: (Math.random() - 0.5) * 90 * (1 - frac),
    size: (1 - frac * 0.5) * (W < 768 ? 2.6 : 3.1) + 0.8,
    mix: frac
  };
});

let rotY = 0, tiltX = 0.52, pointerX = 0, pointerY = 0;
window.addEventListener('pointermove', (e) => {
  pointerX = ((e.clientX / W) - 0.5) * 0.6;
  pointerY = ((e.clientY / H) - 0.5) * 0.35;
}, { passive: true });

(function render() {
  ctx.clearRect(0, 0, W, H);
  const isDark = htmlEl.getAttribute('data-theme') === 'dark';
  rotY += 0.0045 + window.scrollY * 0.00001;
  const curTilt = tiltX + pointerY;
  const cx = W * 0.5, cy = H * 0.46;

  for (let i = 0; i < NUM; i++) {
    const p = particles[i];
    const a = p.baseAngle + rotY + pointerX;
    const x3d = Math.cos(a) * p.r;
    const z3d = Math.sin(a) * p.r;
    const y3d = p.yOff * Math.cos(curTilt) - z3d * Math.sin(curTilt);
    const zDepth = z3d * Math.cos(curTilt) + p.yOff * Math.sin(curTilt);

    const fov = 520 / (520 + zDepth);
    if (fov <= 0) continue;
    const sx = cx + x3d * fov;
    const sy = cy + y3d * fov;
    const rad = p.size * fov;

    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    if (isDark) {
      ctx.fillStyle = p.mix < 0.45
        ? `rgba(255, 102, 36, ${0.85 * fov})`
        : `rgba(120, 156, 255, ${0.78 * fov})`;
    } else {
      ctx.fillStyle = p.mix < 0.45
        ? `rgba(235, 78, 12, ${0.72 * fov})`
        : `rgba(37, 99, 235, ${0.62 * fov})`;
    }
    ctx.fill();
  }
  requestAnimationFrame(render);
})();
