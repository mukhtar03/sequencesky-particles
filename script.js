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

  const cards = Array.from(document.querySelectorAll('.v-card'));
  const vInd = document.getElementById('vIndicator');
  let vIdx = 0, ty = 0;
  const showCard = (i) => {
    if (!cards.length) return;
    vIdx = (i + cards.length) % cards.length;
    cards.forEach((c, idx) => c.classList.toggle('active', idx === vIdx));
    if (vInd) vInd.textContent = `0${vIdx + 1} / 0${cards.length}`;
  };
  const vPrev = document.getElementById('vPrev'), vNext = document.getElementById('vNext'), vStage = document.getElementById('vStage');
  if (vPrev) vPrev.addEventListener('click', () => showCard(vIdx - 1));
  if (vNext) vNext.addEventListener('click', () => showCard(vIdx + 1));
  if (vStage) {
    vStage.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
    vStage.addEventListener('touchend', e => { const d = ty - e.changedTouches[0].clientY; if (Math.abs(d) > 36) showCard(vIdx + (d > 0 ? 1 : -1)); }, { passive: true });
  }

  const canvas = document.getElementById('webgl-stage') || document.getElementById('particle-canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return;

  const vs = `attribute vec3 aPos; attribute float aKind; uniform float uTime,uScroll,uPointSize,uAspect; uniform vec2 uRot; varying float vLum;
    void main(){
      float ang=uRot.x+uTime*0.24+uScroll*2.4;
      float cy=cos(ang),sy=sin(ang),cx=cos(uRot.y+uScroll*0.7),sx=sin(uRot.y+uScroll*0.7);
      vec3 p=vec3(aPos.x*cy-aPos.z*sy,aPos.y,aPos.x*sy+aPos.z*cy);
      p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
      float zoom=(aKind<0.5)?(0.62+uScroll*0.58):(1.0+uScroll*0.35);
      p*=zoom;
      if(aKind>0.5){ p.x+=sin(uTime*0.35+aPos.z*3.0)*0.06; p.y+=cos(uTime*0.3+aPos.x*3.0)*0.05; }
      float rim=(aKind<0.5)?(0.45+0.85*(1.0-abs(p.z/max(zoom,0.1)))):0.75;
      vLum=clamp(rim,0.35,1.0);
      gl_Position=vec4(p.x,p.y*uAspect,p.z*0.15,1.0);
      gl_PointSize=uPointSize*(aKind<0.5?(0.75+0.65*vLum):(0.55+0.55*vLum));
    }`;
  const fs = `precision highp float; uniform vec3 uColor; uniform float uAlpha; varying float vLum;
    void main(){
      float d=distance(gl_PointCoord,vec2(0.5));
      if(d>0.5)discard;
      float core=smoothstep(0.5,0.08,d);
      gl_FragColor=vec4(uColor,core*uAlpha*vLum);
    }`;
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);

  const sphereN = 2200, bandN = 1800, total = sphereN + bandN;
  const pos = new Float32Array(total * 3), kind = new Float32Array(total);
  for (let i = 0; i < sphereN; i++) {
    const y = 1 - (i / (sphereN - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323;
    pos[i * 3] = Math.cos(th) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(th) * r;
    kind[i] = 0.0;
  }
  for (let i = 0; i < bandN; i++) {
    const idx = sphereN + i, u = ((i * 0.6180339) % 1) * 2.6 - 1.3;
    const spread = (((i * 1.3247179) % 1) - 0.5) * 0.68;
    const z = (((i * 1.220744) % 1) - 0.5) * 1.4;
    pos[idx * 3] = u; pos[idx * 3 + 1] = u * 0.34 + spread; pos[idx * 3 + 2] = z;
    kind[idx] = 1.0;
  }

  const bindAttr = (data, name, size) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  bindAttr(pos, 'aPos', 3); bindAttr(kind, 'aKind', 1);

  const uTime = gl.getUniformLocation(prog, 'uTime'), uScroll = gl.getUniformLocation(prog, 'uScroll');
  const uPointSize = gl.getUniformLocation(prog, 'uPointSize'), uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRot = gl.getUniformLocation(prog, 'uRot'), uColor = gl.getUniformLocation(prog, 'uColor'), uAlpha = gl.getUniformLocation(prog, 'uAlpha');

  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  let rotX = 0, rotY = 0.22, drag = false, lx = 0, ly = 0, scrollSmooth = 0;
  window.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; }, { passive: true });
  window.addEventListener('pointermove', e => { if (!drag) return; rotX += (e.clientX - lx) * 0.005; rotY += (e.clientY - ly) * 0.005; lx = e.clientX; ly = e.clientY; }, { passive: true });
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
    scrollSmooth += (Math.min(window.scrollY / maxS, 1) - scrollSmooth) * 0.08;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, t * 0.001); gl.uniform1f(uScroll, scrollSmooth);
    gl.uniform1f(uPointSize, (light ? 3.8 : 3.4) * dpr); gl.uniform1f(uAspect, canvas.width / Math.max(canvas.height, 1));
    gl.uniform2f(uRot, rotX, rotY);
    gl.uniform3f(uColor, light ? 0.03 : 0.96, light ? 0.03 : 0.97, light ? 0.05 : 1.0);
    gl.uniform1f(uAlpha, light ? 0.96 : 0.94);
    gl.drawArrays(gl.POINTS, 0, total);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();
