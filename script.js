(function () {
  const root = document.documentElement;
  if (localStorage.getItem('ss_theme') === 'light') root.setAttribute('data-theme', 'light');
  const themeBtn = document.getElementById('themeToggle');
  const syncIcon = () => { if (themeBtn) themeBtn.textContent = root.getAttribute('data-theme') === 'light' ? '☾' : '☀'; };
  syncIcon();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      next === 'light' ? root.setAttribute('data-theme', 'light') : root.removeAttribute('data-theme');
      localStorage.setItem('ss_theme', next);
      syncIcon();
    });
  }

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const closeMenu = () => {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (menuToggle) menuToggle.textContent = '☰';
  };
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.textContent = open ? '✕' : '☰';
    });
  }
  window.addEventListener('pageshow', closeMenu);

  const clockEl = document.getElementById('studioClock');
  const updateClock = () => {
    if (!clockEl) return;
    const t = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockEl.textContent = `IST ${t}`;
  };
  updateClock();
  setInterval(updateClock, 1000);

  const ringCards = Array.from(document.querySelectorAll('.ring-card'));
  const ringInd = document.getElementById('ringIndicator');
  let ringIdx = 0;
  const setRing = (i) => {
    if (!ringCards.length) return;
    ringIdx = (i + ringCards.length) % ringCards.length;
    ringCards.forEach((c, idx) => c.classList.toggle('active', idx === ringIdx));
    if (ringInd) ringInd.textContent = `0${ringIdx + 1} / 0${ringCards.length}`;
  };
  const rPrev = document.getElementById('ringPrev'), rNext = document.getElementById('ringNext');
  if (rPrev) rPrev.addEventListener('click', () => setRing(ringIdx - 1));
  if (rNext) rNext.addEventListener('click', () => setRing(ringIdx + 1));

  const canvas = document.getElementById('webgl-stage') || document.getElementById('particle-canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const vs = `attribute vec3 aPos; attribute vec3 aCol; attribute float aSize;
    uniform float uTime, uScroll, uDpr, uAspect; uniform vec2 uRot;
    varying vec3 vCol; varying float vAlpha;
    void main() {
      float spin = uTime * 0.14 + uScroll * 2.2;
      float cs = cos(spin), sn = sin(spin);
      vec3 p = vec3(aPos.x * cs - aPos.z * sn, aPos.y, aPos.x * sn + aPos.z * cs);
      float tiltX = 0.88 + uRot.y - uScroll * 0.36;
      float tiltZ = -0.38 + uRot.x * 0.45 + uScroll * 0.22;
      float cx = cos(tiltX), sx = sin(tiltX);
      p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
      float cz = cos(tiltZ), sz = sin(tiltZ);
      p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);
      float zoom = 1.32 - uScroll * 0.56;
      float zDepth = p.z * zoom + 2.6;
      float persp = 1.62 / max(zDepth, 0.45);
      float fitX = uAspect >= 1.0 ? (1.0 / uAspect) : 0.92;
      float fitY = uAspect >= 1.0 ? 1.0 : (uAspect * 0.92);
      gl_Position = vec4(p.x * zoom * persp * fitX, p.y * zoom * persp * fitY, clamp(p.z * 0.1, -0.9, 0.9), 1.0);
      gl_PointSize = clamp(aSize * uDpr * persp * (1.12 - uScroll * 0.2), 1.4, 22.0);
      vCol = aCol;
      vAlpha = clamp(1.18 - zDepth * 0.17, 0.28, 1.0);
    }`;
  const fs = `precision highp float; uniform float uLight; varying vec3 vCol; varying float vAlpha;
    void main() {
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      float core = exp(-d * d * 16.0);
      float halo = smoothstep(0.5, 0.0, d) * 0.5;
      float glow = clamp(core + halo, 0.0, 1.0);
      vec3 darkCol = vCol * glow * vAlpha;
      vec3 dayBase = vec3(0.06, 0.08, 0.18) + (vCol - vec3(0.5)) * 0.45;
      vec3 dayCol = clamp(dayBase, 0.02, 0.42);
      gl_FragColor = uLight > 0.5 ? vec4(dayCol, glow * vAlpha * 0.95) : vec4(darkCol, glow * vAlpha);
    }`;

  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);

  const N = 12000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 0.9;

  for (let i = 0; i < N; i++) {
    const tier = rnd();
    if (tier < 0.18) {
      const r = Math.pow(rnd(), 1.8) * 0.34, th = rnd() * Math.PI * 2, ph = (rnd() - 0.5) * Math.PI;
      pos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
      pos[i * 3 + 1] = Math.sin(ph) * r * 0.42;
      pos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
      col[i * 3] = 1.0; col[i * 3 + 1] = 0.92 - r * 0.5; col[i * 3 + 2] = 0.78 - r * 0.9;
      siz[i] = 2.8 + rnd() * 3.2;
    } else if (tier < 0.84) {
      const arm = i % 2 === 0 ? 0 : Math.PI;
      const dist = 0.14 + Math.pow(rnd(), 0.85) * 1.45;
      const twist = dist * 3.6 + arm + gauss() * (0.28 + dist * 0.14);
      const spread = gauss() * (0.045 + dist * 0.055);
      pos[i * 3] = Math.cos(twist) * dist + spread;
      pos[i * 3 + 1] = gauss() * (0.038 * (1.2 - dist * 0.45));
      pos[i * 3 + 2] = Math.sin(twist) * dist + spread;
      const knot = rnd();
      if (knot < 0.16 && dist > 0.35) {
        col[i * 3] = 1.0; col[i * 3 + 1] = 0.36; col[i * 3 + 2] = 0.62;
        siz[i] = 2.5 + rnd() * 2.6;
      } else if (dist < 0.65) {
        col[i * 3] = 1.0; col[i * 3 + 1] = 0.82; col[i * 3 + 2] = 0.64;
        siz[i] = 1.7 + rnd() * 2.0;
      } else {
        col[i * 3] = 0.34 + rnd() * 0.25; col[i * 3 + 1] = 0.68 + rnd() * 0.25; col[i * 3 + 2] = 1.0;
        siz[i] = 1.5 + rnd() * 2.1;
      }
    } else {
      pos[i * 3] = (rnd() - 0.5) * 4.2; pos[i * 3 + 1] = (rnd() - 0.5) * 2.4; pos[i * 3 + 2] = (rnd() - 0.5) * 4.2;
      const warm = rnd() > 0.45;
      col[i * 3] = warm ? 1.0 : 0.65; col[i * 3 + 1] = warm ? 0.92 : 0.82; col[i * 3 + 2] = warm ? 0.78 : 1.0;
      siz[i] = 1.2 + rnd() * 2.2;
    }
  }

  const bind = (data, name, n) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0);
  };
  bind(pos, 'aPos', 3); bind(col, 'aCol', 3); bind(siz, 'aSize', 1);

  const uTime = gl.getUniformLocation(prog, 'uTime'), uScroll = gl.getUniformLocation(prog, 'uScroll');
  const uDpr = gl.getUniformLocation(prog, 'uDpr'), uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRot = gl.getUniformLocation(prog, 'uRot'), uLight = gl.getUniformLocation(prog, 'uLight');
  const scrollHud = document.getElementById('scrollHud');

  let rotX = 0, rotY = 0, drag = false, lx = 0, ly = 0, sSmooth = 0;
  window.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; }, { passive: true });
  window.addEventListener('pointermove', e => { if (!drag) return; rotX += (e.clientX - lx) * 0.004; rotY = Math.max(-0.6, Math.min(0.6, rotY + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; }, { passive: true });
  window.addEventListener('pointerup', () => { drag = false; }, { passive: true });

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr); canvas.height = Math.floor(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize(); window.addEventListener('resize', resize, { passive: true });

  const render = (t) => {
    const light = root.getAttribute('data-theme') === 'light', dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxS = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const rawS = Math.min(window.scrollY / maxS, 1);
    sSmooth += (rawS - sSmooth) * 0.07;
    if (scrollHud) scrollHud.textContent = `DEPTH ${String(Math.round(sSmooth * 100)).padStart(3, '0')}%`;

    gl.enable(gl.BLEND);
    gl.blendFunc(light ? gl.SRC_ALPHA : gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, t * 0.001); gl.uniform1f(uScroll, sSmooth);
    gl.uniform1f(uDpr, dpr); gl.uniform1f(uAspect, canvas.width / Math.max(canvas.height, 1));
    gl.uniform2f(uRot, rotX, rotY); gl.uniform1f(uLight, light ? 1.0 : 0.0);
    gl.drawArrays(gl.POINTS, 0, N);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();
