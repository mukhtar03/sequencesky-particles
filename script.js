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
  // 1. Clean 3D Menu Toggle (hides backside text over live WebGL)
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
    toggle.addEventListener('click', (e) => { e.stopImmediatePropagation(); syncMenu(drawer.hidden); }, true);
    drawer.querySelectorAll('a').forEach((a) => {
      a.textContent = a.textContent.replace(/[↗▽]/g, '→');
      a.addEventListener('click', () => syncMenu(false));
    });
  }
 
  // 2. 60fps Multi-Layout 3D Gallery Engine (Page-Mapped + Interactive Pill Switcher)
  const sceneModeMap = {
    galaxy: 'curve',
    sphere: 'orbit',
    helix: 'helix',
    torus: 'runway',
    vortex: 'stack'
  };
  const defaultLayout = sceneModeMap[document.body.dataset.scene] || 'curve';

  document.querySelectorAll('.v-carousel, .ring-wrap').forEach((deck) => {
    const orig = Array.from(deck.querySelectorAll('.v-slide, .ring-card'));
    if (!orig.length) return;

    const items = orig.slice(0, 3).map((el, idx) => ({
      eye: (el.querySelector('.eyebrow, .mono-tag, .label')?.textContent || `0${idx + 1} • SYSTEM`).trim(),
      title: (el.querySelector('h3, h2')?.textContent || 'SequenceSky').trim(),
      desc: (el.querySelector('p')?.textContent || '').trim(),
      href: el.querySelector('a')?.getAttribute('href') || 'contact.html',
      cta: (el.querySelector('a')?.textContent || 'Explore →').replace(/[↗▽]/g, '→').trim()
    }));

    const stage = document.createElement('div');
    stage.className = 'stack-stage';
    deck.parentNode.insertBefore(stage, deck);
    stage.appendChild(deck);

    deck.innerHTML = '';
    const total = 9;
    for (let i = 0; i < total; i++) {
      const card = document.createElement('div');
      card.className = 'v-slide';
      if (i < items.length) {
        const d = items[i];
        card.innerHTML = `<span class="eyebrow">${d.eye}</span><h3>${d.title}</h3><p>${d.desc}</p><a class="cta-pill" href="${d.href}">${d.cta}</a>`;
      } else {
        card.classList.add('is-reserved');
      }
      deck.appendChild(card);
    }

    let mode = deck.dataset.layout || defaultLayout;
    const pill = document.createElement('div');
    pill.className = 'engine-pill';
    ['curve', 'helix', 'tunnel', 'runway', 'orbit', 'stack'].forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = m;
      if (m === mode) b.classList.add('active');
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        mode = m;
        pill.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
        layoutCards();
      });
      pill.appendChild(b);
    });
    stage.appendChild(pill);

    const cards = Array.from(deck.children);
    let active = 0;
    let startX = 0;

        function layoutCards() {
      const mob = window.innerWidth < 640;
      const sx = mob ? 225 : 275;

      cards.forEach((c, i) => {
        let d = i - active;
        if (d > total / 2) d -= total;
        if (d < -total / 2) d += total;
        const abs = Math.abs(d);

        c.classList.toggle('is-side', d !== 0);

        if (abs > 3) {
          c.style.opacity = '0';
          c.style.pointerEvents = 'none';
          c.style.transform = 'translate3d(0, 0, -520px) scale(0.6)';
          return;
        }

        let tf = '';
        let op = d === 0 ? 1 : Math.max(0.22, 0.75 - abs * 0.22);

        if (mode === 'curve') {
          tf = `translate3d(${d * sx}px, 0px, ${-abs * abs * 85}px) rotateY(${d * -24}deg) scale(${1 - abs * 0.1})`;
        } else if (mode === 'helix') {
          tf = `translate3d(${d * (sx * 0.92)}px, ${d * -36}px, ${-abs * 105}px) rotateY(${d * -26}deg) scale(${1 - abs * 0.1})`;
        } else if (mode === 'tunnel') {
          const step = (i - active + total) % total;
          op = step > 3 ? 0 : (step === 0 ? 1 : 0.65 - step * 0.18);
          tf = `translate3d(${(step % 2 === 0 ? 1 : -1) * step * 24}px, ${-step * 14}px, ${-step * 160}px) scale(${1 - step * 0.11})`;
        } else if (mode === 'runway') {
          tf = `translate3d(${d * (mob ? 68 : 110)}px, ${abs * 16}px, ${-abs * 150}px) rotateY(${d * -14}deg) scale(${1 - abs * 0.12})`;
        } else if (mode === 'orbit') {
          const a = d * 0.62;
          const r = mob ? 235 : 320;
          tf = `translate3d(${Math.sin(a) * r}px, ${Math.abs(Math.sin(a)) * -18}px, ${(Math.cos(a) - 1) * r}px) rotateY(${-d * 28}deg) scale(${1 - abs * 0.11})`;
        } else {
          tf = `translate3d(${d * (mob ? 38 : 56)}px, ${abs * 12}px, ${-abs * 85}px) rotateZ(${d * 7}deg) scale(${1 - abs * 0.09})`;
        }

        c.style.transform = tf;
        c.style.opacity = String(Math.max(0, op));
        c.style.zIndex = String(20 - abs);
        c.style.pointerEvents = d === 0 ? 'auto' : 'none';
      });
    }


    ['pointerdown', 'pointermove', 'touchstart', 'touchmove'].forEach((ev) => {
      stage.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      startX = e.clientX;
    }, { passive: true });

    stage.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      const dx = e.clientX - startX;
      if (Math.abs(dx) < 24) return;
      active = dx < 0 ? (active + 1) % total : (active - 1 + total) % total;
      layoutCards();
    }, { passive: true });

    layoutCards();
    window.addEventListener('resize', layoutCards, { passive: true });
  });
})();


(() => {
  const logoSVG = `
    <span class="seq-logo-3d" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <defs>
          <linearGradient id="seqMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="50%" stop-color="#9aa3b2"/>
            <stop offset="100%" stop-color="#ffffff"/>
          </linearGradient>
        </defs>
        <ellipse class="seq-ring-1" cx="32" cy="32" rx="27" ry="11" fill="none" stroke="url(#seqMetal)" stroke-width="2.2"/>
        <ellipse class="seq-ring-2" cx="32" cy="32" rx="11" ry="27" fill="none" stroke="url(#seqMetal)" stroke-width="2.2"/>
        <circle class="seq-core" cx="32" cy="32" r="5.5" fill="url(#seqMetal)"/>
      </svg>
    </span>`;

  // 1. Inject 3D Orbital Logo into Topbar Brand & Hero Opening Stage
  document.querySelectorAll('.brand').forEach((b) => {
    if (!b.querySelector('.seq-logo-3d')) {
      b.insertAdjacentHTML('afterbegin', logoSVG);
    }
  });
  document.querySelectorAll('.opening-stage').forEach((stage) => {
    if (!stage.querySelector('.hero-emblem')) {
      const heroLogo = document.createElement('div');
      heroLogo.className = 'hero-emblem';
      heroLogo.innerHTML = logoSVG;
      heroLogo.querySelector('.seq-logo-3d').style.cssText = 'width:68px;height:68px;margin-bottom:6px;';
      stage.insertBefore(heroLogo, stage.firstChild);
    }
  });

  // 2. Upgrade Footer Social Links into 3D Glass Medallion Icons
  const icons = {
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>',
    instagram: '<svg viewBox="0 0 24 24"><rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="4"/><polygon points="10 9 15 12 10 15 10 9"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M4 4l11.7 16h4.3L8.3 4H4z"/><path d="M4 20l6.8-6.8M20 4l-6.8 6.8"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="M8 11v5M8 8v.01M12 16v-5c0-1.5 4-1.5 4 0v5"/></svg>'
  };

  document.querySelectorAll('.socials a').forEach((link) => {
    const label = link.textContent.trim().toLowerCase();
    const key = Object.keys(icons).find((k) => label.includes(k));
    if (key) {
      link.setAttribute('aria-label', link.textContent.trim());
      link.innerHTML = icons[key];
    }
  });
})();

(() => {
  // v=54 Spatial Scroll-Focus Animation for Headings & Paragraphs
  const textBlocks = document.querySelectorAll('main section > h1, main section > h2, main section > p, main section > .eyebrow');
  textBlocks.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translate3d(0, 22px, 0) scale(0.97)';
    el.style.transition = 'opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1), transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)';
  });

  const textIO = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translate3d(0, 0, 0) scale(1)';
        }, idx * 70);
        textIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  textBlocks.forEach((el) => textIO.observe(el));
})();

document.querySelectorAll('a, button').forEach((el) => {
  if (el.childNodes.length === 1 && el.textContent.includes('↗')) {
    el.textContent = el.textContent.replace(/↗/g, '→');
  }
});


