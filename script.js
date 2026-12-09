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
    updateGalaxyColors(next);
  });
}

const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
}

// 2. Scroll Reveal & 3D Card Tilt
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, idx) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), idx * 80);
    }
  });
}, { threshold: 0.1 });
document.querySelectorAll('.glass-card').forEach(card => observer.observe(card));

// 3. Three.js Glowing 3D Spiral Particle Galaxy
const canvas = document.getElementById('galaxy-canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.2, 5.2);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Soft radial glow sprite texture so particles shine like stars
const sprite = document.createElement('canvas');
sprite.width = 32; sprite.height = 32;
const ctx = sprite.getContext('2d');
const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
grad.addColorStop(0, 'rgba(255,255,255,1)');
grad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
grad.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = grad; ctx.fillRect(0, 0, 32, 32);
const particleTex = new THREE.CanvasTexture(sprite);

const COUNT = window.innerWidth < 768 ? 5500 : 10000;
const BRANCHES = 5, RADIUS = 6.0;
const geo = new THREE.BufferGeometry();
const pos = new Float32Array(COUNT * 3);
const col = new Float32Array(COUNT * 3);

function updateGalaxyColors(theme) {
  const cIn = new THREE.Color(theme === 'dark' ? '#ff6a2b' : '#ff4500');
  const cOut = new THREE.Color(theme === 'dark' ? '#7b9cff' : '#1d4ed8');
  for (let i = 0; i < COUNT; i++) {
    const r = Math.hypot(pos[i * 3], pos[i * 3 + 2]);
    const mix = cIn.clone().lerp(cOut, Math.min(r / RADIUS, 1));
    col[i * 3] = mix.r; col[i * 3 + 1] = mix.g; col[i * 3 + 2] = mix.b;
  }
  geo.attributes.color.needsUpdate = true;
  mat.blending = theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending;
}

for (let i = 0; i < COUNT; i++) {
  const i3 = i * 3;
  const r = Math.pow(Math.random(), 1.4) * RADIUS;
  const spin = r * 1.25;
  const branch = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
  const spread = (Math.random() - 0.5) * 0.65 * (1 - r / (RADIUS * 1.15));
  pos[i3] = Math.cos(branch + spin) * r + spread;
  pos[i3 + 1] = (Math.random() - 0.5) * 0.55 * (1 - r / RADIUS);
  pos[i3 + 2] = Math.sin(branch + spin) * r + spread;
}

geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

const mat = new THREE.PointsMaterial({
  size: window.innerWidth < 768 ? 0.085 : 0.075,
  map: particleTex,
  sizeAttenuation: true,
  depthWrite: false,
  vertexColors: true,
  transparent: true,
  opacity: 0.95
});
updateGalaxyColors(savedTheme);

const galaxy = new THREE.Points(geo, mat);
galaxy.rotation.x = 0.42;
scene.add(galaxy);

let targetX = 0.42, targetY = 0;
window.addEventListener('pointermove', (e) => {
  targetY = ((e.clientX / window.innerWidth) - 0.5) * 0.85;
  targetX = 0.42 + ((e.clientY / window.innerHeight) - 0.5) * 0.45;
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}, { passive: true });

const clock = new THREE.Clock();
(function animate() {
  const t = clock.getElapsedTime();
  galaxy.rotation.y += (t * 0.14 + targetY + window.scrollY * 0.0012 - galaxy.rotation.y) * 0.06;
  galaxy.rotation.x += (targetX - galaxy.rotation.x) * 0.06;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
})();
