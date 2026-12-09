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
  let vIdx = 0;
  const showCard = (i) => {
    if (!cards.length) return;
    vIdx = (i + cards.length) % cards.length;
    cards.forEach((c, idx) => c.classList.toggle('active', idx === vIdx));
    if (vInd) vInd.textContent = `0${vIdx + 1} / 0${cards.length}`;
  };
  const vPrev = document.getElementById('vPrev');
  const vNext = document.getElementById('vNext');
  if (vPrev) vPrev.addEventListener('click', () => showCard(vIdx - 1));
  if (vNext) vNext.addEventListener('click', () => showCard(vIdx + 1));

  const canvas = document.getElementById('webgl-stage') || document.getElementById('particle-canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const vs = `attribute vec3 aPos; uniform float uTime,uScale,uPointSize,uAspect; uniform vec2 uRot; varying float vD;
    void main(){
      float cy=cos(uRot.x+uTime*0.22),sy=sin(uRot.x+uTime*0.22);
      float cx=cos(uRot.y),sx=sin(uRot.y);
      vec3 p=vec3(aPos.x*cy-aPos.z*sy,aPos.y,aPos.x*sy+aPos.z*cy);
      p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx)*uScale;
      vD=clamp((p.z+1.2)/2.4,0.3,1.0);
      gl_Position=vec4(p.x/max(uAspect,0.45),p.y*min(uAspect,1.2),p.z*0.2,1.0);
      gl_PointSize=uPointSize*(0.7+vD*0.7);
    }`;
  const fs = `precision mediump float; uniform vec3 uColor; uniform float uAlpha; varying float vD;
    void main(){
      float d=distance(gl_PointCoord,vec2(0.5));
      if(d>0.5)discard;
      gl_FragColor=vec4(uColor,smoothstep(0.5,0.15,d)*uAlpha*vD);
    }`;
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const count = 1500, pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323;
    pts[i * 3] = Math.cos(th) * r; pts[i * 3 + 1] = y; pts[i * 3 + 2] = Math.sin(th) * r;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'uTime'), uScale = gl.getUniformLocation(prog, 'uScale');
  const uPointSize = gl.getUniformLocation(prog, 'uPointSize'), uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRot = gl.getUniformLocation(prog, 'uRot'), uColor = gl.getUniformLocation(prog, 'uColor');
  const uAlpha = gl.getUniformLocation(prog, 'uAlpha');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  let rotX = 0, rotY = 0.25;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const render = (t) => {
    const light = root.getAttribute('data-theme') === 'light';
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, t * 0.001);
    gl.uniform1f(uScale, 0.72);
    gl.uniform1f(uPointSize, (light ? 4.8 : 4.0) * dpr);
    gl.uniform1f(uAspect, canvas.width / Math.max(canvas.height, 1));
    gl.uniform2f(uRot, rotX, rotY);
    gl.uniform3f(uColor, light ? 0.03 : 0.94, light ? 0.03 : 0.95, light ? 0.05 : 0.98);
    gl.uniform1f(uAlpha, light ? 0.95 : 0.9);
    gl.drawArrays(gl.POINTS, 0, count);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();
