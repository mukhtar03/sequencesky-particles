(function () {
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('ss_theme') || 'dark';
  if (savedTheme === 'light') root.setAttribute('data-theme', 'light');

  const themeBtn = document.getElementById('themeToggle');
  function syncThemeIcon() {
    if (!themeBtn) return;
    themeBtn.textContent = root.getAttribute('data-theme') === 'light' ? '☾' : '☀';
  }
  syncThemeIcon();

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isLight = root.getAttribute('data-theme') === 'light';
      if (isLight) {
        root.removeAttribute('data-theme');
        localStorage.setItem('ss_theme', 'dark');
      } else {
        root.setAttribute('data-theme', 'light');
        localStorage.setItem('ss_theme', 'light');
      }
      syncThemeIcon();
    });
  }

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  function closeMenu() {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (menuToggle) menuToggle.textContent = '☰';
  }
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.textContent = open ? '✕' : '☰';
    });
  }
  window.addEventListener('pageshow', closeMenu);

  const canvas = document.getElementById('webgl-stage') || document.getElementById('particle-canvas');
  if (canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' });
    if (gl) {
      const vs = `attribute vec3 aPos; uniform float uTime,uScale,uPointSize; uniform vec2 uRot; varying float vDepth;
        void main(){
          float cy=cos(uRot.x+uTime*0.18),sy=sin(uRot.x+uTime*0.18);
          float cx=cos(uRot.y),sx=sin(uRot.y);
          vec3 p=vec3(aPos.x*cy-aPos.z*sy,aPos.y,aPos.x*sy+aPos.z*cy);
          p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx)*uScale;
          vDepth=clamp((p.z+1.4)/2.8,0.25,1.0);
          gl_Position=vec4(p.xy,p.z*0.2,1.0);
          gl_PointSize=uPointSize*(0.65+vDepth*0.85);
        }`;
      const fs = `precision highp float; uniform vec3 uColor; uniform float uAlpha; varying float vDepth;
        void main(){
          float d=distance(gl_PointCoord,vec2(0.5));
          if(d>0.5)discard;
          float edge=smoothstep(0.5,0.18,d);
          gl_FragColor=vec4(uColor,edge*uAlpha*(0.45+vDepth*0.55));
        }`;
      const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const count = 2400;
      const pts = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = i * 2.399963229728653;
        pts[i * 3] = Math.cos(theta) * r;
        pts[i * 3 + 1] = y;
        pts[i * 3 + 2] = Math.sin(theta) * r;
      }
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

      const uTime = gl.getUniformLocation(prog, 'uTime');
      const uScale = gl.getUniformLocation(prog, 'uScale');
      const uPointSize = gl.getUniformLocation(prog, 'uPointSize');
      const uRot = gl.getUniformLocation(prog, 'uRot');
      const uColor = gl.getUniformLocation(prog, 'uColor');
      const uAlpha = gl.getUniformLocation(prog, 'uAlpha');

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      let rotX = 0, rotY = 0.25, dragging = false, lx = 0, ly = 0;
      window.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; }, { passive: true });
      window.addEventListener('pointermove', e => { if (!dragging) return; rotX += (e.clientX - lx) * 0.005; rotY += (e.clientY - ly) * 0.005; lx = e.clientX; ly = e.clientY; }, { passive: true });
      window.addEventListener('pointerup', () => { dragging = false; }, { passive: true });

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

      const render = (t) => {
        const isLight = root.getAttribute('data-theme') === 'light';
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const aspect = canvas.width / Math.max(canvas.height, 1);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uTime, t * 0.001);
        gl.uniform1f(uScale, aspect < 1 ? 0.72 : 0.62);
        gl.uniform1f(uPointSize, (isLight ? 4.4 : 3.8) * dpr);
        gl.uniform2f(uRot, rotX, rotY);
        gl.uniform3f(uColor, isLight ? 0.04 : 0.92, isLight ? 0.04 : 0.94, isLight ? 0.06 : 0.98);
        gl.uniform1f(uAlpha, isLight ? 0.92 : 0.88);
        gl.drawArrays(gl.POINTS, 0, count);
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
    }
  }
})();
