// 1. Theme & Mobile Nav
const root = document.documentElement;
const savedTheme = localStorage.getItem('ssky_theme') || 'dark';
root.setAttribute('data-theme', savedTheme);

const themeBtn = document.getElementById('themeToggle');
if (themeBtn) {
  themeBtn.textContent = savedTheme === 'dark' ? '☀' : '☾';
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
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

// 2. Three.js 3D Spiral Particle Galaxy (Particles Studio Style)
const canvas = document.getElementById('galaxy-canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.6, 5.8);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

const isMobile = window.innerWidth < 768;
const COUNT = isMobile ? 4200 : 8500;
const BRANCHES = 4;
const RADIUS = 6.2;

const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);

const colorInside = new THREE.Color('#ff5e1a');
const colorOutside = new THREE.Color('#5b7cfa');

function updateGalaxyColors(theme) {
  colorInside.set(theme === 'dark' ? '#ff5e1a' : '#e04800');
  colorOutside.set(theme === 'dark' ? '#6e8efb' : '#1e293b');
  for (let i = 0; i < COUNT; i++) {
    const r = Math.hypot(positions[i * 3], positions[i * 3 + 2]);
    const mixed = colorInside.clone().lerp(colorOutside, Math.min(r / RADIUS, 1));
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }
  geometry.attributes.color.needsUpdate = true;
}

for (let i = 0; i < COUNT; i++) {
  const i3 = i * 3;
  const r = Math.pow(Math.random(), 1.6) * RADIUS;
  const spin = r * 1.15;
  const branch = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
  const spread = (Math.random() - 0.5) * 0.55 * (1 - r / (RADIUS * 1.2));

  positions[i3] = Math.cos(branch + spin) * r + spread;
  positions[i3 + 1] = (Math.random() - 0.5) * 0.45 * (1 - r / RADIUS);
  positions[i3 + 2] = Math.sin(branch + spin) * r + spread;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
updateGalaxyColors(savedTheme);

const material = new THREE.PointsMaterial({
  size: isMobile ? 0.038 : 0.032,
  sizeAttenuation: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexColors: true,
  transparent: true,
  opacity: 0.88
});

const galaxy = new THREE.Points(geometry, material);
galaxy.rotation.x = 0.35;
scene.add(galaxy);

// 3. Smooth Pointer & Scroll Momentum
let targetRotX = 0.35, targetRotY = 0;
window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / window.innerWidth) - 0.5;
  const ny = (e.clientY / window.innerHeight) - 0.5;
  targetRotY = nx * 0.65;
  targetRotX = 0.35 + ny * 0.35;
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}, { passive: true });

const clock = new THREE.Clock();
function animate() {
  const elapsed = clock.getElapsedTime();
  const scrollBoost = window.scrollY * 0.0008;
  galaxy.rotation.y += (elapsed * 0.08 + targetRotY + scrollBoost - galaxy.rotation.y) * 0.05;
  galaxy.rotation.x += (targetRotX - galaxy.rotation.x) * 0.05;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
