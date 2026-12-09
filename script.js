
// 1. Day/Night Theme & 3D Animated Mobile Drawer
const root = document.documentElement;
const saved = localStorage.getItem('ssky_ps_theme') || 'dark';
root.setAttribute('data-theme', saved);

function syncTheme(mode) {
  const icon = mode === 'dark' ? '☀' : '☾';
  ['themeBtn', 'themeBtnMob'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.textContent = icon;
  });
}
syncTheme(saved);

['themeBtn', 'themeBtnMob'].forEach(id => {
  const b = document.getElementById(id);
  if (b) b.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('ssky_ps_theme', next);
    syncTheme(next);
  });
});

const burger = document.getElementById('burgerBtn');
const drawer = document.getElementById('mobileDrawer');
if (burger && drawer) {
  burger.addEventListener('click', () => {
    burger.classList.toggle('open');
    drawer.classList.toggle('open');
  });
}

// 2. Smooth Scroll Reveal & Carousel Controls
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.06 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const track = document.getElementById('carTrack');
const prevBtn = document.getElementById('carPrev');
const nextBtn = document.getElementById('carNext');
if (track && prevBtn && nextBtn) {
  prevBtn.addEventListener('click', () => track.scrollBy({ left: -320, behavior: 'smooth' }));
  nextBtn.addEventListener('click', () => track.scrollBy({ left: 320, behavior: 'smooth' }));
}

// 3. Zero-Lag 60fps 3D Particle Sphere (Ignores Mobile Address-Bar Jitter)
const canvas = document.getElementById('particle-stage');
const ctx = canvas.getContext('2d', { alpha: true });
let W = window.innerWidth;
let H = window.screen.height || window.innerHeight;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

function initSize() {
  W = window.innerWidth;
  H = Math.max(window.innerHeight, window.screen.height * 0.92);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
initSize();
window.addEventListener('resize', () => {
  if (Math.abs(window.innerWidth - W) > 20) initSize();
}, { passive: true });

const COUNT = W < 768 ? 650 : 1250;
const pts = Array.from({ length: COUNT }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const shell = 0.88 + Math.random() * 0.22;
  return {
    nx: Math.sin(phi) * Math.cos(theta) * shell,
    ny: Math.cos(phi) * shell,
    nz: Math.sin(phi) * Math.sin(theta) * shell,
    phase: Math.random() * Math.PI * 2,
    r: Math.random() * 1.1 + 0.5
  };
});

let rotY = 0, rotX = 0.16, dragX = 0, dragY = 0, lastX = 0, lastY = 0, dragging = false;
window.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; }, { passive: true });
window.addEventListener('pointerup', () => { dragging = false; }, { passive: true });
window.addEventListener('pointermove', e => {
  if (!dragging) return;
  dragY += (e.clientX - lastX) * 0.005;
  dragX += (e.clientY - lastY) * 0.004;
  lastX = e.clientX; lastY = e.clientY;
}, { passive: true });

(function loop(now) {
  const t = now * 0.001;
  ctx.clearRect(0, 0, W, H);
  const isDark = root.getAttribute('data-theme') === 'dark';
  ctx.fillStyle = isDark ? '#f4f4fa' : '#121218';

  const scrollShift = Math.min(window.scrollY / (H * 1.5), 1);
  const baseR = Math.min(W, H) * (W < 768 ? 0.39 : 0.34) * (1 + scrollShift * 0.25);

  rotY += 0.0026;
  const ry = rotY + dragY, rx = rotX + dragX;
  const cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cx = W * 0.5, cy = H * 0.45;

  for (let i = 0; i < COUNT; i++) {
    const p = pts[i];
    const rad = baseR * (1 + Math.sin(t * 1.4 + p.phase) * 0.035);
    const x = p.nx * rad, y = p.ny * rad, z = p.nz * rad;
    const x1 = x * cosY - z * sinY, z1 = z * cosY + x * sinY;
    const y2 = y * cosX - z1 * sinX, z2 = z1 * cosX + y * sinX;
    const fov = 560 / (560 + z2);
    if (fov <= 0) continue;

    ctx.globalAlpha = Math.max(0.12, Math.min(0.95, (fov - 0.52) * 1.45));
    ctx.beginPath();
    ctx.arc(cx + x1 * fov, cy + y2 * fov, p.r * fov, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(loop);
})(0);
