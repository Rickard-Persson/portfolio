// Project carousel: cards sit on a drum that loops endlessly.
// One step per scroll, key press or swipe; the index on the left jumps straight to a project.
// On small screens the drum is switched off and the cards are a plain list.
(() => {
  const stage = document.querySelector('.stage');
  const drum = document.querySelector('.drum');
  if (!stage || !drum) return;

  const cards = [...drum.querySelectorAll('.card')];
  const n = cards.length;
  const indexList = document.querySelector('.index');
  const dots = document.querySelector('.dots');
  const live = document.querySelector('[data-live]');
  const desktop = window.matchMedia('(min-width: 801px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // target and pos count steps without limit; the card shown is target modulo n
  let target = 0;
  let pos = 0;
  let raf = null;
  const mod = (x) => ((x % n) + n) % n;
  const wrap = (x) => x - n * Math.round(x / n); // shortest signed distance around the drum
  const activeIndex = () => mod(Math.round(target));

  cards.forEach((card, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><span class="tick"></span><span>${card.dataset.title}</span><span class="meta">${card.dataset.meta}</span></button>`;
    li.querySelector('button').addEventListener('click', () => goTo(i));
    indexList && indexList.appendChild(li);
    dots && dots.appendChild(document.createElement('li'));
  });

  function setActive() {
    const i = activeIndex();
    cards.forEach((c, k) => {
      const on = k === i;
      c.classList.toggle('is-active', on);
      const video = c.querySelector('video');
      if (video) {
        if (on && !reduceMotion) video.play().catch(() => {});
        else video.pause();
      }
      if (desktop.matches) c.querySelector('a').tabIndex = on ? 0 : -1;
    });
    indexList && [...indexList.children].forEach((li, k) => li.classList.toggle('is-active', k === i));
    dots && [...dots.children].forEach((li, k) => li.classList.toggle('is-active', k === i));
    if (live) live.textContent = `${cards[i].dataset.title}, ${cards[i].dataset.meta}`;
  }

  function render() {
    cards.forEach((card, i) => {
      const d = n > 2 ? wrap(i - pos) : i - pos;
      const ad = Math.abs(d);
      // A real drum: push back by the radius, rotate, come forward again
      const r = card.offsetHeight * 1.5;
      card.style.transform =
        `translate(-50%, -50%) translateZ(${-r}px) rotateX(${-d * 46}deg) translateZ(${r}px)`;
      card.style.opacity = ad > 1.9 ? 0 : Math.max(0, 1 - ad * 0.5);
      card.style.zIndex = String(100 - Math.round(ad * 10));
      card.style.pointerEvents = ad > 1.5 ? 'none' : '';
    });
  }

  function tick() {
    pos += (target - pos) * 0.11;
    if (Math.abs(target - pos) < 0.001) pos = target;
    render();
    raf = pos === target ? null : requestAnimationFrame(tick);
  }

  function step(dir) { setTarget(Math.round(target) + dir); }
  function goTo(i) { setTarget(Math.round(target) + wrap(i - activeIndex())); }

  function setTarget(t) {
    target = t;
    setActive();
    window.dispatchEvent(new CustomEvent('drum:turn'));
    if (!desktop.matches) {
      cards[activeIndex()].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (reduceMotion) { pos = target; render(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // Clicking a neighbouring card turns the drum instead of opening it
  cards.forEach((card, i) => {
    card.querySelector('a').addEventListener('click', (e) => {
      if (desktop.matches && i !== activeIndex()) { e.preventDefault(); goTo(i); }
    });
  });

  // Wheel: one step per gesture
  let locked = false;
  let acc = 0;
  stage.addEventListener('wheel', (e) => {
    if (!desktop.matches) return;
    e.preventDefault();
    if (locked) return;
    acc += e.deltaY;
    if (Math.abs(acc) > 25) {
      step(Math.sign(acc));
      acc = 0;
      locked = true;
      setTimeout(() => { locked = false; }, 550);
    }
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!desktop.matches) return;
    if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); step(1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); step(-1); }
  });

  let startY = null;
  stage.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (startY === null || !desktop.matches) return;
    const dy = startY - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 40) step(Math.sign(dy));
    startY = null;
  });

  function setMode() {
    document.documentElement.classList.toggle('js-drum', desktop.matches);
    if (desktop.matches) render();
    else cards.forEach((c) => { c.removeAttribute('style'); c.querySelector('a').tabIndex = 0; });
    setActive();
  }
  desktop.addEventListener('change', setMode);
  setMode();
})();


// Liquid hover: the active card's image behaves like a soft sheet that the cursor drags.
// WebGL draws the card's video (or placeholder) on a subdivided plane; a spring makes it wobble back.
(() => {
  // Tune here
  const STRENGTH = 1.0;   // how far the surface is dragged (0.5 subtle, 1.5 wild)
  const RADIUS = 0.35;    // size of the area around the cursor that moves (in card widths)
  const SPRING = 0.12;    // how hard it pulls back
  const DAMPING = 0.82;   // lower = settles faster, higher = wobbles longer

  const canHover = window.matchMedia('(hover: hover) and (min-width: 801px)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduceMotion) return;

  const PAD = 0.18; // room around the card so the edges can bulge outwards
  const canvas = document.createElement('canvas');
  canvas.className = 'liquid';
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return;

  const vs = `
    attribute vec2 aPos;
    uniform vec2 uMouse;     // cursor in card uv (0..1)
    uniform vec2 uDisp;      // spring displacement
    uniform float uRadius;
    uniform float uAspect;   // width / height of card
    uniform float uTime;
    uniform float uPad;
    varying vec2 vUv;
    void main() {
      vUv = aPos;
      vec2 p = aPos;
      vec2 diff = (p - uMouse) * vec2(uAspect, 1.0);
      float fall = exp(-dot(diff, diff) / (uRadius * uRadius));
      float amt = length(uDisp);
      float ripple = sin(length(diff) * 22.0 - uTime * 7.0) * 0.012 * amt * 4.0;
      p += uDisp * fall + normalize(diff + 1e-5) * ripple * fall / vec2(uAspect, 1.0);
      // map card uv into the padded canvas, flip y for clip space
      vec2 c = (p + uPad) / (1.0 + 2.0 * uPad);
      gl_Position = vec4(c.x * 2.0 - 1.0, 1.0 - c.y * 2.0, 0.0, 1.0);
    }`;
  const fs = `
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uSize;      // card size in px
    uniform float uRadiusPx; // corner radius
    varying vec2 vUv;
    void main() {
      vec2 px = vUv * uSize;
      vec2 q = abs(px - uSize * 0.5) - (uSize * 0.5 - uRadiusPx);
      float d = length(max(q, 0.0)) - uRadiusPx;
      float a = clamp(0.5 - d, 0.0, 1.0);
      vec4 col = texture2D(uTex, vUv);
      gl_FragColor = vec4(col.rgb * a, a);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  // Grid of triangles
  const SEG = 48;
  const verts = [];
  for (let y = 0; y < SEG; y++) {
    for (let x = 0; x < SEG; x++) {
      const x0 = x / SEG, x1 = (x + 1) / SEG, y0 = y / SEG, y1 = (y + 1) / SEG;
      verts.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
    }
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const U = (name) => gl.getUniformLocation(prog, name);
  const u = {
    mouse: U('uMouse'), disp: U('uDisp'), radius: U('uRadius'), aspect: U('uAspect'),
    time: U('uTime'), pad: U('uPad'), size: U('uSize'), radiusPx: U('uRadiusPx'),
  };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // Placeholder cards have no video yet: paint their gradient into a canvas to use as texture
  const PALETTES = {
    'ph-1': ['#FFF8EA', '#E9DCB8', '#B9A57A'], 'ph-2': ['#6A6E73', '#2D3034', '#141516'],
    'ph-3': ['#FAFAF6', '#DCDFD3', '#9DA593'], 'ph-4': ['#F1D3BE', '#C98F6E', '#6E4532'],
    'ph-5': ['#F4F3EF', '#CFCCC4', '#8F8B82'],
  };
  const phCanvas = document.createElement('canvas');
  phCanvas.width = 640; phCanvas.height = 512;
  const pctx = phCanvas.getContext('2d');
  function paintPlaceholder(ph, t) {
    const key = [...ph.classList].find((c) => PALETTES[c]);
    const [a, b, c] = PALETTES[key] || PALETTES['ph-5'];
    const W = phCanvas.width, H = phCanvas.height;
    const cx = W * (0.4 + 0.15 * Math.sin(t * 0.4)), cy = H * (0.45 + 0.1 * Math.cos(t * 0.3));
    const g = pctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.8);
    g.addColorStop(0, a); g.addColorStop(0.45, b); g.addColorStop(1, c);
    pctx.fillStyle = g; pctx.fillRect(0, 0, W, H);
  }

  let card = null, media = null, source = null;
  let mouse = { x: 0.5, y: 0.5 }, last = null;
  let disp = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, push = { x: 0, y: 0 };
  let running = false, hovering = false;
  const t0 = performance.now();

  function attach(c) {
    card = c;
    media = c.querySelector('.card-media');
    source = media.querySelector('video') || media.querySelector('img') || media.querySelector('.ph');
    const rect = media.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = rect.width * (1 + 2 * PAD), h = rect.height * (1 + 2 * PAD);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.style.left = (-rect.width * PAD) + 'px'; canvas.style.top = (-rect.height * PAD) + 'px';
    media.parentNode.insertBefore(canvas, media);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.pad, PAD);
    gl.uniform1f(u.aspect, rect.width / rect.height);
    gl.uniform1f(u.radius, RADIUS);
    gl.uniform2f(u.size, rect.width, rect.height);
    gl.uniform1f(u.radiusPx, parseFloat(getComputedStyle(media).borderTopLeftRadius) || 18);
  }

  function upload(t) {
    try {
      if (source && source.tagName === 'VIDEO') {
        if (source.readyState < 2) return false;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } else if (source && source.tagName === 'IMG') {
        if (!source.complete) return false;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } else {
        paintPlaceholder(source, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, phCanvas);
      }
      return true;
    } catch (e) {
      // Video opened straight from disk (file://) can't be used by WebGL. Works on GitHub Pages or a local server.
      return false;
    }
  }

  function frame() {
    const t = (performance.now() - t0) / 1000;
    // spring: the surface chases the cursor's push, overshoots, settles
    vel.x += (push.x - disp.x) * SPRING; vel.y += (push.y - disp.y) * SPRING;
    vel.x *= DAMPING; vel.y *= DAMPING;
    disp.x += vel.x; disp.y += vel.y;
    push.x *= 0.85; push.y *= 0.85;

    if (!upload(t)) { stop(); return; }
    card.classList.add('is-liquid');
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.uniform2f(u.disp, disp.x, disp.y);
    gl.uniform1f(u.time, t);
    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);

    const still = Math.abs(disp.x) + Math.abs(disp.y) + Math.abs(vel.x) + Math.abs(vel.y) < 0.0005;
    if (!hovering && still) { stop(); return; }
    requestAnimationFrame(frame);
  }

  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function stop() {
    running = false;
    if (card) card.classList.remove('is-liquid');
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    disp = { x: 0, y: 0 }; vel = { x: 0, y: 0 }; push = { x: 0, y: 0 };
  }

  document.querySelectorAll('.card').forEach((c) => {
    const m = c.querySelector('.card-media');
    m.addEventListener('mouseenter', () => {
      if (!c.classList.contains('is-active')) return;
      if (card !== c || !running) { stop(); attach(c); }
      hovering = true; last = null; start();
    });
    m.addEventListener('mousemove', (e) => {
      if (!hovering || card !== c) return;
      const r = m.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
      if (last) {
        push.x += ((e.clientX - last.x) / r.width) * 0.9 * STRENGTH;
        push.y += ((e.clientY - last.y) / r.height) * 0.9 * STRENGTH;
        push.x = Math.max(-0.25, Math.min(0.25, push.x));
        push.y = Math.max(-0.25, Math.min(0.25, push.y));
      }
      last = { x: e.clientX, y: e.clientY };
    });
    m.addEventListener('mouseleave', () => { hovering = false; });
  });
  window.addEventListener('drum:turn', () => { hovering = false; stop(); });
})();
