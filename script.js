(function () {
  const root = document.documentElement;
  if (localStorage.getItem('ss_theme') === 'light') root.setAttribute('data-theme', 'light');
  requestAnimationFrame(() => document.body.classList.add('ready'));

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
    document.body.classList.remove('leaving');
    document.body.classList.add('ready');
  };
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.textContent = open ? '✕' : '☰';
    });
  }
  window.addEventListener('pageshow', closeMenu);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('whatsapp:') || a.target === '_blank') return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { window.location.href = href; }, 220);
  });

  const clockEl = document.getElementById('studioClock');
  const updateClock = () => {
    if (!clockEl) return;
    const t = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockEl.textContent = `IST ${t}`;
  };
  updateClock(); setInterval(updateClock, 1000);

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

  const canvas = document.getElementById('webgl-stage');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const scene = document.body.getAttribute('data-scene') || 'galaxy';
  const vs = `attribute vec3 aPos; attribute vec3 aCol; attribute float aSize;
    uniform float uTime, uScroll, uDpr, uAspect, uMode; uniform vec2 uRot;
    varying vec3 vCol; varying float vAlpha;
    void main() {
      float spin = uTime * (uMode > 0.5 ? 0.2 : 0.14) + uScroll * 2.3;
      float cs = cos(spin), sn = sin(spin);
      vec3 p = vec3(aPos.x * cs - aPos.z * sn, aPos.y, aPos.x * sn + aPos.z * cs);
      float tiltX = (uMode > 0.5 ? 0.32 : 0.88) + uRot.y - uScroll * 0.34;
      float tiltZ = (uMode > 0.5 ? -0.18 : -0.38) + uRot.x * 0.45 + uScroll * 0.2;
      float cx = cos(tiltX), sx = sin(tiltX);
      p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
      float cz = cos(tiltZ), sz = sin(tiltZ);
      p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);
      float zoom = (uMode > 0.5 ? 0.92 + uScroll * 0.48 : 1.32 - uScroll * 0.56);
      float zDepth = p.z * zoom + 2.6;
      float persp = 1.62 / max(zDepth, 0.45);
      float fitX = uAspect >= 1.0 ? (1.0 / uAspect) : 0.92;
      float fitY = uAspect >= 1.0 ? 1.0 : (uAspect * 0.92);
      gl_Position = vec4(p.x * zoom * persp * fitX, p.y * zoom * persp * fitY, clamp(p.z * 0.1, -0.9, 0.9), 1.0);
      gl_PointSize = clamp(aSize * uDpr * persp, 1.5, 22.0);
      vCol = aCol;
      vAlpha = clamp(1.18 - zDepth * 0.17, 0.3, 1.0);
    }`;
  const fs = `precision highp float; uniform float uLight; varying vec3 vCol; varying float vAlpha;
    void main() {
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      float glow = clamp(exp(-d * d * 16.0) + smoothstep(0.5, 0.0, d) * 0.5, 0.0, 1.0);
      vec3 dayBase = vec3(0.05, 0.07, 0.16) + (vCol - vec3(0.5)) * 0.45;
      gl_FragColor = uLight > 0.5 ? vec4(clamp(dayBase, 0.02, 0.4), glow * vAlpha * 0.95) : vec4(vCol * glow * vAlpha, glow * vAlpha);
    }`;

  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);

  const N = 10000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 0.9;

  for (let i = 0; i < N; i++) {
    if (scene === 'sphere') {
      if (i < N * 0.65) {
        const y = 1 - (i / (N * 0.65 - 1)) * 2, r = Math.sqrt(1 - y * y) * 0.78, th = i * 2.39996323;
        pos[i * 3] = Math.cos(th) * r; pos[i * 3 + 1] = y * 0.78; pos[i * 3 + 2] = Math.sin(th) * r;
        col[i * 3] = 0.92; col[i * 3 + 1] = 0.95; col[i * 3 + 2] = 1.0; siz[i] = 2.6;
      } else {
        const u = (rnd() - 0.5) * 3.2;
        pos[i * 3] = u; pos[i * 3 + 1] = u * 0.35 + gauss() * 0.25; pos[i * 3 + 2] = (rnd() - 0.5) * 2.2;
        col[i * 3] = 0.65; col[i * 3 + 1] = 0.82; col[i * 3 + 2] = 1.0; siz[i] = 1.8;
      }
    } else if (scene === 'helix') {
      const strand = i % 2 === 0 ? 0 : Math.PI, t = (i / N) * 14 - 7;
      pos[i * 3] = Math.cos(t * 1.4 + strand) * 0.58 + gauss() * 0.06;
      pos[i * 3 + 1] = t * 0.22;
      pos[i * 3 + 2] = Math.sin(t * 1.4 + strand) * 0.58 + gauss() * 0.06;
      col[i * 3] = strand === 0 ? 0.38 : 0.96; col[i * 3 + 1] = strand === 0 ? 0.78 : 0.45; col[i * 3 + 2] = 1.0; siz[i] = 2.2;
    } else if (scene === 'torus') {
      const u = rnd() * Math.PI * 2, v = rnd() * Math.PI * 2, R = 0.82, r = 0.24;
      pos[i * 3] = (R + r * Math.cos(v)) * Math.cos(u);
      pos[i * 3 + 1] = r * Math.sin(v) * 1.3;
      pos[i * 3 + 2] = (R + r * Math.cos(v)) * Math.sin(u);
      col[i * 3] = 1.0; col[i * 3 + 1] = 0.84; col[i * 3 + 2] = 0.58; siz[i] = 2.1;
    } else if (scene === 'vortex') {
      const r = 0.12 + Math.pow(rnd(), 0.75) * 1.45, th = r * 5.2 + rnd() * 6.28;
      pos[i * 3] = Math.cos(th) * r; pos[i * 3 + 1] = (0.5 - r * 0.45) + gauss() * 0.08; pos[i * 3 + 2] = Math.sin(th) * r;
      col[i * 3] = 0.45; col[i * 3 + 1] = 0.86; col[i * 3 + 2] = 1.0; siz[i] = 2.2;
    } else {
      const arm = i % 2 === 0 ? 0 : Math.PI, dist = 0.08 + Math.pow(rnd(), 0.9) * 1.48;
      const twist = dist * 3.6 + arm + gauss() * (0.28 + dist * 0.14);
      pos[i * 3] = Math.cos(twist) * dist + gauss() * 0.07;
      pos[i * 3 + 1] = gauss() * 0.045;
      pos[i * 3 + 2] = Math.sin(twist) * dist + gauss() * 0.07;
      const knot = rnd();
      col[i * 3] = dist < 0.45 ? 1.0 : (knot < 0.18 ? 1.0 : 0.36);
      col[i * 3 + 1] = dist < 0.45 ? 0.86 : (knot < 0.18 ? 0.38 : 0.72);
      col[i * 3 + 2] = dist < 0.45 ? 0.68 : (knot < 0.18 ? 0.66 : 1.0);
      siz[i] = dist < 0.35 ? 2.8 : 1.8 + rnd() * 1.6;
    }
  }

  const bind = (data, name, n) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0);
  };
  bind(pos, 'aPos', 3); bind(col, 'aCol', 3); bind(siz, 'aSize', 1);

  const uTime = gl.getUniformLocation(prog, 'uTime'), uScroll = gl.getUniformLocation(prog, 'uScroll');
  const uDpr = gl.getUniformLocation(prog, 'uDpr'), uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uRot = gl.getUniformLocation(prog, 'uRot'), uLight = gl.getUniformLocation(prog, 'uLight'), uMode = gl.getUniformLocation(prog, 'uMode');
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
    sSmooth += (Math.min(window.scrollY / maxS, 1) - sSmooth) * 0.07;
    if (scrollHud) scrollHud.textContent = `DEPTH ${String(Math.round(sSmooth * 100)).padStart(3, '0')}%`;
    gl.enable(gl.BLEND);
    gl.blendFunc(light ? gl.SRC_ALPHA : gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, t * 0.001); gl.uniform1f(uScroll, sSmooth); gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uAspect, canvas.width / Math.max(canvas.height, 1)); gl.uniform2f(uRot, rotX, rotY);
    gl.uniform1f(uLight, light ? 1.0 : 0.0); gl.uniform1f(uMode, scene === 'galaxy' ? 0.0 : 1.0);
    gl.drawArrays(gl.POINTS, 0, N);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();

(() => {
  const drawer = document.getElementById('mobileDrawer');
  const toggle = document.getElementById('menuToggle');
  const canvas = document.getElementById('webgl-stage');

  function setMenu(open) {
    if (!drawer || !toggle) return;
    drawer.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '✕' : '☰';
    document.body.style.overflow = open ? 'hidden' : '';
  }

  setMenu(false);
  window.addEventListener('pageshow', () => setMenu(false));

  if (toggle && drawer) {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenu(drawer.hidden);
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });
  }

  function onScrollZoom() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, window.scrollY / max));
    if (canvas) {
      const zoom = 1 + pct * 0.45;
      canvas.style.transform = `scale(${zoom.toFixed(3)})`;
    }
    const hud = document.getElementById('scrollHud');
    if (hud) hud.textContent = `DEPTH ${String(Math.round(pct * 100)).padStart(3, '0')}%`;
  }
  window.addEventListener('scroll', onScrollZoom, { passive: true });
  onScrollZoom();

  document.querySelectorAll('.v-carousel').forEach((track) => {
    const slides = track.querySelectorAll('.v-slide');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-flipped', entry.intersectionRatio < 0.6);
      });
    }, { root: track, threshold: [0.2, 0.6, 0.9] });
    slides.forEach((s) => io.observe(s));
  });
})();
(() => {
  // Transparent click/tap ripple animation across every page
  document.addEventListener('pointerdown', (e) => {
    const ring = document.createElement('span');
    ring.className = 'tap-pulse';
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    document.body.appendChild(ring);
    ring.addEventListener('animationend', () => ring.remove());
  }, { passive: true });

  // Live IST clock in topbar HUD
  const clockEl = document.getElementById('studioClock');
  if (clockEl) {
    const tick = () => {
      const t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });
      clockEl.textContent = `IST ${t}`;
    };
    tick();
    setInterval(tick, 1000);
  }
})();

(() => {
  const drawer = document.getElementById('mobileDrawer');
  const toggle = document.getElementById('menuToggle');

  function syncMenu(open) {
    if (!drawer || !toggle) return;
    drawer.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '✕' : '☰';
  }

  syncMenu(false);
  window.addEventListener('pageshow', () => syncMenu(false));

  if (toggle && drawer) {
    toggle.addEventListener('click', (e) => {
      e.stopImmediatePropagation();
      syncMenu(drawer.hidden);
    }, true);
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => syncMenu(false));
    });
  }
})();

(() => {
  // 1. Automatic 3D perspective scroll-reveal for every section & card
  const targets = document.querySelectorAll('main section, .v-slide, .ring-card, .glass-card');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
    });
  }, { threshold: 0.12 });

  targets.forEach((el) => {
    el.classList.add('reveal-3d');
    io.observe(el);
  });

  // 2. Interactive 3D gyroscope/touch tilt on obsidian glass cards
  document.querySelectorAll('.v-slide, .ring-card, .glass-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${(x * 10).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`;
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      card.style.transform = 'perspective(800px) rotateY(0deg) rotateX(0deg)';
    }, { passive: true });
  });
})();
(() => {
  // 1. Clean diagonal arrows (↗) into clean studio arrows (→) across menu & buttons
  document.querySelectorAll('#mobileDrawer a, .mobile-drawer a, .cta-pill, .btn-3d').forEach((el) => {
    if (el.textContent.includes('↗') || el.textContent.includes('▽')) {
      el.textContent = el.textContent.replace(/[↗▽]/g, '→');
    }
  });

  // 2. 3D Layered Book-Stack Carousel (Horizontal User Swipe)
  document.querySelectorAll('.v-carousel, .ring-wrap').forEach((deck) => {
    const pages = Array.from(deck.querySelectorAll('.v-slide, .ring-card'));
    if (!pages.length) return;
    let active = 0;
    let startX = 0;

    function layoutBook() {
      pages.forEach((page, i) => {
        const diff = i - active;
        if (diff < 0) {
          // Turned past pages flip open to the left like a book
          page.style.transform = `translateX(-115%) rotateY(-38deg) scale(0.9)`;
          page.style.opacity = '0';
          page.style.pointerEvents = 'none';
          page.style.zIndex = String(i);
        } else {
          // Stacked upcoming pages sit layered behind the active page
          const depth = Math.min(diff, 3);
          page.style.transform = `translate3d(${depth * 10}px, ${depth * 10}px, ${-depth * 45}px) rotateY(${-depth * 3}deg) scale(${1 - depth * 0.04})`;
          page.style.opacity = diff > 2 ? '0' : String(1 - depth * 0.22);
          page.style.pointerEvents = diff === 0 ? 'auto' : 'none';
          page.style.zIndex = String(pages.length - diff);
        }
      });
    }

    deck.addEventListener('pointerdown', (e) => { startX = e.clientX; }, { passive: true });
    deck.addEventListener('pointerup', (e) => {
      const dx = e.clientX - startX;
      if (Math.abs(dx) < 35) return;
      if (dx < 0) active = (active + 1) % pages.length;
      else active = (active - 1 + pages.length) % pages.length;
      layoutBook();
    }, { passive: true });

    layoutBook();
  });
})();

(() => {
  const techPhotos = [
    'https://unsplash.com',
    'https://unsplash.com',
    'https://unsplash.com',
    'https://unsplash.com',
    'https://unsplash.com',
    'https://unsplash.com'
  ];

  document.querySelectorAll('.v-carousel, .ring-wrap').forEach((ring, rIdx) => {
    const orig = Array.from(ring.querySelectorAll('.v-slide, .ring-card'));
    if (!orig.length) return;

    // Wrap ring in 3D orbit stage + live active caption below (like video reference)
    const stage = document.createElement('div');
    stage.className = 'orbit-stage';
    ring.parentNode.insertBefore(stage, ring);
    stage.appendChild(ring);

    const caption = document.createElement('div');
    caption.className = 'orbit-caption';
    caption.innerHTML = `<span class="eyebrow">01 / SYSTEM</span><strong class="silver"></strong>`;
    stage.appendChild(caption);

    // Clone slides so ring always has 10 cards forming a full 360° 3D cylinder
    while (ring.children.length < 10) {
      orig.forEach((node) => {
        if (ring.children.length < 10) ring.appendChild(node.cloneNode(true));
      });
    }

    const cards = Array.from(ring.children);
    const total = cards.length;
    const radius = window.innerWidth < 520 ? 255 : 340;
    let angle = 0;
    let dragging = false;
    let lastX = 0;
    let velocity = 0.16;

    cards.forEach((c, i) => {
      const img = c.dataset.img || techPhotos[(i + rIdx * 2) % techPhotos.length];
      c.style.setProperty('--bg-img', `url("${img}")`);
    });

    stage.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      velocity = 0;
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      angle += dx * 0.42;
      velocity = dx * 0.15;
    }, { passive: true });

    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      if (Math.abs(velocity) < 0.08) velocity = 0.16;
    }, { passive: true });

    function spin() {
      if (!dragging) {
        angle -= velocity;
        velocity *= 0.96;
        if (Math.abs(velocity) < 0.14) velocity = velocity < 0 ? -0.14 : 0.14;
      }

      let frontCard = cards[0];
      let maxZ = -9999;

      cards.forEach((c, i) => {
        const theta = ((360 / total) * i + angle) * (Math.PI / 180);
        const x = Math.sin(theta) * radius;
        const z = Math.cos(theta) * radius;
        const norm = (z + radius) / (2 * radius); // 1 at front, 0 at back
        const scale = 0.68 + norm * 0.34;
        const bright = 0.32 + norm * 0.72;

        c.style.transform = `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        c.style.filter = `brightness(${bright.toFixed(2)})`;
        c.style.zIndex = String(Math.round(norm * 100));
        c.style.pointerEvents = norm > 0.85 ? 'auto' : 'none';

        if (z > maxZ) { maxZ = z; frontCard = c; }
      });

      const titleEl = frontCard.querySelector('h3, h2');
      const eyeEl = frontCard.querySelector('.eyebrow');
      if (titleEl) caption.querySelector('strong').textContent = titleEl.textContent;
      if (eyeEl) caption.querySelector('.eyebrow').textContent = eyeEl.textContent;

      requestAnimationFrame(spin);
    }
    requestAnimationFrame(spin);
  });
})();

