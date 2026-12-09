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

// 2. 3D Scroll Entrance & Interactive 3D Card Tilt
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

document.querySelectorAll('.ps-card, .car-slide').forEach(card => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const rx = (((e.clientY - r.top) / r.height) - 0.5) * -10;
    const ry = (((e.clientX - r.left) / r.width) - 0.5) * 10;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
  }, { passive: true });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; }, { passive: true });
});

// 3. 3D Carousel Controls
const track = document.getElementById('carTrack');
const prevBtn = document.getElementById('carPrev');
const nextBtn = document.getElementById('carNext');
if (track && prevBtn && nextBtn) {
  prevBtn.addEventListener('click', () => track.scrollBy({ left: -340, behavior: 'smooth' }));
  nextBtn.addEventListener('click', () => track.scrollBy({ left: 340, behavior: 'smooth' }));
}

// 4. Zero-Lag 4K Sprite-Cached 3D Particle Sphere + Direct Touch Momentum
const canvas = document.getElementById('particle-stage');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
resize();
window.addEventListener('resize', resize, { passive: true });

// Pre-render 4K crisp glowing star sprites (Dark & Light) for zero-lag 60fps blitting
function makeStarSprite(rgb) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 15);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.75)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  return c;
}
const darkSprite = makeStarSprite('245, 245, 255');
const lightSprite = makeStarSprite('15, 15, 22');

const COUNT = W < 768 ? 900 : 1650;
const pts = Array.from({ length: COUNT }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const shell = 0.85 + Math.random() * 0.26;
  return {
    nx: Math.sin(phi) * Math.cos(theta) * shell,
    ny: Math.cos(phi) * shell,
    nz: Math.sin(phi) * Math.sin(theta) * shell,
    phase: Math.random() * Math.PI * 2,
    size: Math.random() * 3.2 + 1.4
  };
});

let rotY = 0, rotX = 0.16, dragX = 0, dragY = 0, lastX = 0, lastY = 0, dragging = false;
window.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; }, { passive: true });
window.addEventListener('pointerup', () => { dragging = false; }, { passive: true });
window.addEventListener('pointermove', e => {
  if (dragging) {
    dragY += (e.clientX - lastX) * 0.006;
    dragX += (e.clientY - lastY) * 0.005;
    lastX = e.clientX; lastY = e.clientY;
  } else {
    dragY += (((e.clientX / W) - 0.5) * 0.8 - dragY) * 0.04;
    dragX += (((e.clientY / H) - 0.5) * 0.45 - dragX) * 0.04;
  }
}, { passive: true });

(function frame(now) {
  const t = now * 0.001;
  ctx.clearRect(0, 0, W, H);
  const scrollNorm = Math.min(window.scrollY / (H * 1.1), 1.5);
  const baseR = Math.min(W, H) * (W < 768 ? 0.42 : 0.36) * (1 + scrollNorm * 0.42);
  const sprite = root.getAttribute('data-theme') === 'dark' ? darkSprite : lightSprite;

  rotY += 0.003;
  const ry = rotY + dragY, rx = rotX + dragX;
  const cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cx = W * 0.5, cy = H * 0.48;

  for (let i = 0; i < COUNT; i++) {
    const p = pts[i];
    const r = baseR * (1 + Math.sin(t * 1.5 + p.phase) * 0.045);
    const x = p.nx * r, y = p.ny * r, z = p.nz * r;
    const x1 = x * cosY - z * sinY, z1 = z * cosY + x * sinY;
    const y2 = y * cosX - z1 * sinX, z2 = z1 * cosX + y * sinX;
    const fov = 580 / (580 + z2);
    if (fov <= 0) continue;
    const sz = p.size * fov;
    ctx.globalAlpha = Math.max(0.12, Math.min(1, (fov - 0.5) * 1.5));
    ctx.drawImage(sprite, cx + x1 * fov - sz * 0.5, cy + y2 * fov - sz * 0.5, sz, sz);
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
})(0);
