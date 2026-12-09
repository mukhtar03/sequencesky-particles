// 1. Day/Night Theme + bfcache-Safe Mobile Menu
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
function closeDrawer() {
  if (burger) burger.classList.remove('open');
  if (drawer) drawer.classList.remove('open');
}
if (burger && drawer) {
  burger.addEventListener('click', () => {
    burger.classList.toggle('open');
    drawer.classList.toggle('open');
  });
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
}
window.addEventListener('pageshow', closeDrawer);

// 2. 3D Depth Scroll Reveal & Finger-Swipe Vertical Carousel
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { threshold: 0.05 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const vStage = document.getElementById('vStage');
const vItems = Array.from(document.querySelectorAll('.vcar-item'));
const vDots = Array.from(document.querySelectorAll('.vcar-dot'));
let vIdx = 0;

function renderVCar() {
  if (!vItems.length) return;
  vItems.forEach((el, i) => {
    el.classList.remove('active', 'prev', 'next');
    if (i === vIdx) el.classList.add('active');
    else if (i === (vIdx - 1 + vItems.length) % vItems.length) el.classList.add('prev');
    else if (i === (vIdx + 1) % vItems.length) el.classList.add('next');
  });
  vDots.forEach((d, i) => d.classList.toggle('active', i === vIdx));
}
renderVCar();

vDots.forEach((d, i) => d.addEventListener('click', () => { vIdx = i; renderVCar(); }));

if (vStage && vItems.length) {
  let startY = 0;
  vStage.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
  vStage.addEventListener('touchend', e => {
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dy) > 35) {
      vIdx = dy < 0 ? (vIdx + 1) % vItems.length : (vIdx - 1 + vItems.length) % vItems.length;
      renderVCar();
    }
  }, { passive: true });
}

// 3. Hardware-Accelerated GPU WebGL 4K Particle Sphere (High Contrast Day & Night)
const canvas = document.getElementById('webgl-stage');
const gl = canvas ? canvas.getContext('webgl', { alpha: true, antialias: true }) : null;

if (gl) {
  let W = window.innerWidth, H = window.innerHeight;
  const DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  function setGlSize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  setGlSize();
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - W) > 20) setGlSize(); }, { passive: true });

  const vs = `
    attribute vec3 aPos;
    uniform float uTime, uRotY, uRotX, uAspect, uScale, uDpr, uPtBoost;
    varying float vAlpha;
    void main() {
      float wave = 1.0 + sin(uTime * 1.4 + aPos.y * 5.0 + aPos.x * 4.0) * 0.04;
      vec3 p = aPos * uScale * wave;
      float cy = cos(uRotY), sy = sin(uRotY);
      vec3 p1 = vec3(p.x * cy - p.z * sy, p.y, p.z * cy + p.x * sy);
      float cx = cos(uRotX), sx = sin(uRotX);
      vec3 p2 = vec3(p1.x, p1.y * cx - p1.z * sx, p1.z * cx + p1.y * sx);
      float z = p2.z + 2.35;
      gl_Position = vec4(p2.x / (z * uAspect), p2.y / z, p2.z * 0.1, 1.0);
      gl_PointSize = clamp((3.6 * uPtBoost * uDpr) / z, 1.6, 8.0);
      vAlpha = clamp(1.45 - z * 0.34, 0.22, 0.98);
    }`;
  const fs = `
    precision mediump float;
    uniform vec3 uColor;
    varying float vAlpha;
    void main() {
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.08, d);
      gl_FragColor = vec4(uColor, soft * vAlpha);
    }`;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);

  const N = W < 768 ? 1800 : 3400;
  const data = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / N);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 0.88 + Math.random() * 0.22;
    data[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    data[i * 3 + 1] = Math.cos(phi) * r;
    data[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uRotY = gl.getUniformLocation(prog, 'uRotY');
  const uRotX = gl.getUniformLocation(prog, 'uRotX');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uScale = gl.getUniformLocation(prog, 'uScale');
  const uDpr = gl.getUniformLocation(prog, 'uDpr');
  const uPtBoost = gl.getUniformLocation(prog, 'uPtBoost');
  const uColor = gl.getUniformLocation(prog, 'uColor');

  let rotY = 0, rotX = 0.16, dragX = 0, dragY = 0, lastX = 0, lastY = 0, down = false;
  window.addEventListener('pointerdown', e => { down = true; lastX = e.clientX; lastY = e.clientY; }, { passive: true });
  window.addEventListener('pointerup', () => { down = false; }, { passive: true });
  window.addEventListener('pointermove', e => {
    if (!down) return;
    dragY += (e.clientX - lastX) * 0.005;
    dragX += (e.clientY - lastY) * 0.004;
    lastX = e.clientX; lastY = e.clientY;
  }, { passive: true });

  (function render(now) {
    gl.clear(gl.COLOR_BUFFER_BIT);
    const isDark = root.getAttribute('data-theme') === 'dark';
    const sc = 1.0 + Math.min(window.scrollY / 900, 0.42);
    rotY += 0.003;
    gl.uniform1f(uTime, now * 0.001);
    gl.uniform1f(uRotY, rotY + dragY);
    gl.uniform1f(uRotX, rotX + dragX);
    gl.uniform1f(uAspect, W / H);
    gl.uniform1f(uScale, (W < 768 ? 0.72 : 0.85) * sc);
    gl.uniform1f(uDpr, DPR);
    gl.uniform1f(uPtBoost, isDark ? 1.0 : 1.35);
    gl.uniform3f(uColor, isDark ? 0.96 : 0.05, isDark ? 0.96 : 0.05, isDark ? 1.0 : 0.08);
    gl.drawArrays(gl.POINTS, 0, N);
    requestAnimationFrame(render);
  })(0);
}
