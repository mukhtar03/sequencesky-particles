// 1. Day/Night Theme, Mobile Drawer & Smooth Reveal
const root = document.documentElement;
const saved = localStorage.getItem('ssky_ps_theme') || 'dark';
root.setAttribute('data-theme', saved);

function syncThemeIcons(mode) {
  const icon = mode === 'dark' ? '☀' : '☾';
  ['themeBtn', 'themeBtnMob'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = icon;
  });
}
syncThemeIcons(saved);

['themeBtn', 'themeBtnMob'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('ssky_ps_theme', next);
    syncThemeIcons(next);
  });
});

const burgerBtn = document.getElementById('burgerBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
if (burgerBtn && mobileDrawer) {
  burgerBtn.addEventListener('click', () => {
    burgerBtn.classList.toggle('open');
    mobileDrawer.classList.toggle('open');
  });
}

const revObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach((el) => revObserver.observe(el));

// 2. Retina-HD Crisp Circular 3D Particle Sphere + Scroll Wave Morph
const canvas = document.getElementById('particle-stage');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;

function resizeCanvas() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas, { passive: true });

const COUNT = W < 768 ? 820 : 1500;
const pts = Array.from({ length: COUNT }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const shell = 0.86 + Math.random() * 0.24;
  return {
    nx: Math.sin(phi) * Math.cos(theta) * shell,
    ny: Math.cos(phi) * shell,
    nz: Math.sin(phi) * Math.sin(theta) * shell,
    phase: Math.random() * Math.PI * 2,
    rad: Math.random() * 1.15 + 0.45,
    alpha: Math.random() * 0.65 + 0.3
  };
});

let rotY = 0, rotX = 0.16, targetDragX = 0, targetDragY = 0, curDragX = 0, curDragY = 0, smoothScroll = 0;
window.addEventListener('pointermove', (e) => {
  targetDragY = ((e.clientX / W) - 0.5) * 1.1;
  targetDragX = ((e.clientY / H) - 0.5) * 0.65;
}, { passive: true });

(function loop(now) {
  const t = now * 0.001;
  ctx.clearRect(0, 0, W, H);

  curDragX += (targetDragX - curDragX) * 0.06;
  curDragY += (targetDragY - curDragY) * 0.06;
  smoothScroll += (window.scrollY - smoothScroll) * 0.08;

  const scrollNorm = Math.min(smoothScroll / (H * 1.1), 1.6);
  const baseR = Math.min(W, H) * (W < 768 ? 0.41 : 0.36) * (1 + scrollNorm * 0.45);
  const isDark = root.getAttribute('data-theme') === 'dark';

  rotY += 0.0028;
  const ry = rotY + curDragY;
  const rx = rotX + curDragX;
  const cosY = Math.cos(ry), sinY = Math.sin(ry);
  const cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cx = W * 0.5, cy = H * 0.48;

  for (let i = 0; i < COUNT; i++) {
    const p = pts[i];
    const morph = 1 + Math.sin(t * 1.5 + p.phase) * 0.04 + Math.sin(p.ny * 4 + t + scrollNorm * 2) * (0.04 * scrollNorm);
    const r = baseR * morph;

    const x = p.nx * r, y = p.ny * r, z = p.nz * r;
    const x1 = x * cosY - z * sinY;
    const z1 = z * cosY + x * sinY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = z1 * cosX + y * sinX;

    const fov = 580 / (580 + z2);
    if (fov <= 0) continue;

    const sx = cx + x1 * fov;
    const sy = cy + y2 * fov;
    const circleR = Math.max(0.35, p.rad * fov);
    const a = Math.max(0.08, Math.min(1, (fov - 0.52) * 1.45)) * p.alpha;

    ctx.beginPath();
    ctx.arc(sx, sy, circleR, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? `rgba(248, 248, 252, ${a.toFixed(3)})` : `rgba(14, 14, 18, ${(a * 0.78).toFixed(3)})`;
    ctx.fill();
  }
  requestAnimationFrame(loop);
})(0);
