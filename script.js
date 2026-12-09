// 1. Mobile Accordion Menu & Scroll Reveal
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
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revObserver.observe(el));

// 2. High-Density 3D Spherical Particle Halo (Particles Studio® Signature)
const canvas = document.getElementById('particle-stage');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}, { passive: true });

const COUNT = W < 768 ? 780 : 1450;
const particles = Array.from({ length: COUNT }, (_, i) => {
  // Fibonacci sphere distribution with organic shell thickness
  const phi = Math.acos(1 - (2 * (i + 0.5)) / COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const shellOffset = 0.84 + Math.random() * 0.28;
  return {
    nx: Math.sin(phi) * Math.cos(theta) * shellOffset,
    ny: Math.cos(phi) * shellOffset,
    nz: Math.sin(phi) * Math.sin(theta) * shellOffset,
    phase: Math.random() * Math.PI * 2,
    size: Math.random() * 1.55 + 0.45,
    alpha: Math.random() * 0.65 + 0.25
  };
});

let rotY = 0, rotX = 0.18, dragX = 0, dragY = 0, pulse = 0;

window.addEventListener('pointermove', (e) => {
  dragY = ((e.clientX / W) - 0.5) * 1.1;
  dragX = ((e.clientY / H) - 0.5) * 0.65;
}, { passive: true });

window.addEventListener('pointerdown', () => { pulse = 1.0; }, { passive: true });

(function animate(time) {
  const t = time * 0.001;
  ctx.clearRect(0, 0, W, H);

  const scrollProgress = Math.min(window.scrollY / (window.innerHeight * 1.2), 1.5);
  const baseRadius = Math.min(W, H) * (W < 768 ? 0.42 : 0.36) * (1 + scrollProgress * 0.48);
  pulse *= 0.94;

  rotY += 0.0032;
  const ry = rotY + dragY;
  const rx = rotX + dragX;
  const cosY = Math.cos(ry), sinY = Math.sin(ry);
  const cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cx = W * 0.5, cy = H * 0.48;

  for (let i = 0; i < COUNT; i++) {
    const p = particles[i];
    const wave = 1 + Math.sin(t * 1.6 + p.phase) * 0.045 + pulse * 0.08 * Math.sin(p.phase * 3);
    const r = baseRadius * wave;

    let x = p.nx * r;
    let y = p.ny * r;
    let z = p.nz * r;

    // Rotate Y & X
    const x1 = x * cosY - z * sinY;
    const z1 = z * cosY + x * sinY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = z1 * cosX + y * sinX;

    const fov = 560 / (560 + z2);
    if (fov <= 0) continue;

    const sx = cx + x1 * fov;
    const sy = cy + y2 * fov;
    const depthAlpha = Math.max(0.08, Math.min(1, (fov - 0.55) * 1.4)) * p.alpha;

    ctx.fillStyle = `rgba(245, 245, 250, ${depthAlpha.toFixed(3)})`;
    ctx.fillRect(sx, sy, p.size * fov, p.size * fov);
  }
  requestAnimationFrame(animate);
})(0);
