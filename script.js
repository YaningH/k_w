/* Intro: a see-through Kolosseum logo cut out of a black screen. It opens from the centre out to both sides,
   holds, then flies up into the header while the black fades and the logo turns solid. */
(function () {
  var root = document.documentElement, intro = document.getElementById('intro');
  if (!intro || !root.classList.contains('intro-on')) return;
  var canvas = intro.querySelector('.intro__canvas'), ctx = canvas.getContext('2d');
  var target = document.querySelector('.site-header .nav__logo img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var img = new Image(), finished = false, W, H, dpr;
  var T = reduce
    ? { delay: 0, reveal: 1, hold: 600, move: 300 }
    : { delay: 200, reveal: 1000, hold: 550, move: 1000 };

  function finish() {
    if (finished) return; finished = true;
    root.classList.remove('intro-on');
    intro.remove();
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  var inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var clamp = function (t) { return Math.max(0, Math.min(1, t)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  function startRect() {
    var w = Math.min(560, W * .62), h = w * img.naturalHeight / img.naturalWidth;
    return { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h };
  }

  function draw(open, rect, black, solid) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // black screen
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = black; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    // cut the logo out of it, only inside the opening centre strip
    ctx.save();
    var half = rect.w * open / 2, cx = rect.x + rect.w / 2;
    ctx.beginPath(); ctx.rect(cx - half, rect.y - 2, half * 2, rect.h + 4); ctx.clip();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
    // a faint cream wash keeps the letter shapes readable over dark parts of the video
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .16 * (1 - solid);
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
    // as it flies up, the logo fills in so it hands over to the solid header logo
    if (solid > 0) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = solid; ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h); }
    ctx.restore();
  }

  function run() {
    size();
    window.scrollTo(0, 0);
    var t0 = performance.now(), from = startRect();
    draw(0, from, 1, 0); intro.classList.add('is-drawn');
    function frame(now) {
      if (finished) return;
      var t = now - t0, revealEnd = T.delay + T.reveal, moveStart = revealEnd + T.hold;
      if (t < moveStart) {
        draw(inOut(clamp((t - T.delay) / T.reveal)), startRect(), 1, 0);
      } else {
        var p = clamp((t - moveStart) / T.move), e = inOut(p);
        var b = target.getBoundingClientRect(), a = startRect();
        if (!b.width) { finish(); return; }
        var rect = { x: lerp(a.x, b.left, e), y: lerp(a.y, b.top, e), w: lerp(a.w, b.width, e), h: lerp(a.h, b.height, e) };
        var fade = clamp((p - .15) / .7);          // black starts fading just after the logo starts rising
        draw(1, rect, 1 - fade, fade);
        if (p >= 1) { finish(); return; }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', function () { if (!finished) size(); });
  img.onload = run; img.onerror = finish;
  img.src = 'assets/kolosseum-wordmark-cream.png';
  setTimeout(finish, 6000);  // safety net
})();

// Kolosseum landing page — small, dependency-free interactions.
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hero background video ---------- */
  const video = document.querySelector('.hero__video');
  if (video) {
    video.muted = true;                     // browsers only allow autoplay for muted video
    const tryPlay = () => { const p = video.play(); if (p && p.catch) p.catch(() => {}); };
    tryPlay();
    // If the browser still blocked autoplay, start on the first tap, click, key press or scroll.
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((ev) =>
      window.addEventListener(ev, () => { if (video.paused) tryPlay(); }, { once: true, passive: true }));
    // Only play while the hero is on screen, to save battery.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { e.isIntersecting ? tryPlay() : video.pause(); }).observe(video);
    }
  }

  /* ---------- Header: frosted glass once scrolled ---------- */
  const header = document.querySelector('.site-header');
  // Small gap between the on/off points so the header doesn't flicker while it changes size.
  // It also checks what is underneath it, and switches to dark glass over dark sections.
  const darkZones = [...document.querySelectorAll('[data-tone="dark"]')];
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (y > 40) header.classList.add('is-scrolled');
    else if (y < 8) header.classList.remove('is-scrolled');
    const mid = header.getBoundingClientRect().height / 2;
    const onDark = darkZones.some((el) => {
      if (!el.getClientRects().length) return false;   // hidden at this screen size
      const r = el.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    header.classList.toggle('on-dark', onDark);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('mobile-menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  window.matchMedia('(min-width: 960px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Flip cards: front is what Kolosseum does, back is what other resale platforms do ---------- */
  const grid = document.querySelector('.flip-grid');
  if (grid) {
    const cards = [...grid.querySelectorAll('.flip')];
    const flip = (card, on) => {
      card.classList.toggle('is-flipped', on);
      card.setAttribute('aria-pressed', String(on));
    };
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        card.classList.remove('is-peek');
        flip(card, !card.classList.contains('is-flipped'));
      });
    });
    // Each time the row scrolls into view, the cards flip over and back in a left-to-right wave.
    if (!reduceMotion && 'IntersectionObserver' in window) {
      let timers = [];
      const clearWave = () => { timers.forEach(clearTimeout); timers = []; cards.forEach((c) => c.classList.remove('is-peek')); };
      const playWave = () => {
        clearWave();
        cards.forEach((card, i) => {
          if (card.classList.contains('is-flipped')) return;
          timers.push(setTimeout(() => card.classList.add('is-peek'), 250 + i * 160));
          timers.push(setTimeout(() => card.classList.remove('is-peek'), 250 + i * 160 + 1300));
        });
      };
      let shown = false;
      new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio >= 0.5 && !shown) { shown = true; playWave(); }
        else if (!entry.isIntersecting) { shown = false; clearWave(); }
      }, { threshold: [0, 0.5] }).observe(grid);
    }
  }

  /* ---------- K.A.I: frames from the 3D video (24 fps). He flies in from the left (frames 0-35 while the canvas
     travels), turns to face you and starts waving (36-90), then the wave loops seamlessly (91-152).
     Frames load when the section gets near; it replays from the start each time the section comes back. ---------- */
  const kaiSection = document.querySelector('.kai');
  const kaiCanvas = kaiSection && kaiSection.querySelector('.kai__canvas');
  if (kaiCanvas) {
    const ctx = kaiCanvas.getContext('2d');
    const N = 153, FPS = 24, FLY_END = 35, LOOP_A = 91, LOOP_B = 152, FLY = 1600;
    const src = (i) => `assets/kai/kai-${String(i).padStart(3, '0')}.webp`;
    let imgs = null, loaded = 0, ready = false, wantPlay = false;
    const load = () => {
      if (imgs) return;
      imgs = Array.from({ length: N }, (_, i) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = im.onerror = () => { if (++loaded === N) { ready = true; if (wantPlay) play(); } };
        im.src = src(i); return im;
      });
    };
    let last = -1;
    const draw = (i) => { if (i === last) return; const im = imgs[i]; if (!im || !im.complete) return; last = i;
      ctx.clearRect(0, 0, kaiCanvas.width, kaiCanvas.height); ctx.drawImage(im, 0, 0, kaiCanvas.width, kaiCanvas.height); };
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const TURN_FPS = 44;                                     // the turn and hand-raise play ~1.8x faster
    const TURN_MS = ((LOOP_A - FLY_END - 1) / TURN_FPS) * 1000;
    const frameAt = (t) => {
      if (t < FLY) return Math.floor((t / FLY) * FLY_END);
      const u = t - FLY;
      if (u < TURN_MS) return FLY_END + 1 + Math.floor((u / 1000) * TURN_FPS);
      const k = LOOP_A + Math.floor(((u - TURN_MS) / 1000) * FPS);
      return LOOP_A + ((k - LOOP_A) % (LOOP_B - LOOP_A + 1));
    };
    let raf = 0, start = 0, playing = false;
    const tick = (now) => {
      const t = now - start;
      if (t < FLY) {
        const p = ease(t / FLY);
        kaiCanvas.style.transform = `translate(${(1 - p) * -62}vw, ${(1 - p) * -24}vh) rotate(${(1 - p) * -6}deg) scale(${.6 + .4 * p})`;
        kaiCanvas.style.opacity = String(Math.min(1, t / 150));
      } else if (kaiCanvas.style.transform) { kaiCanvas.style.transform = ''; kaiCanvas.style.opacity = '1'; }
      draw(frameAt(t));
      raf = requestAnimationFrame(tick);
    };
    function play() {
      wantPlay = true;
      if (!ready) { load(); return; }                  // starts as soon as the frames are in
      cancelAnimationFrame(raf); last = -1; start = performance.now(); playing = true; raf = requestAnimationFrame(tick);
    }
    const stop = () => { wantPlay = false; cancelAnimationFrame(raf); playing = false; kaiCanvas.style.opacity = '0'; };
    if (reduceMotion || !('IntersectionObserver' in window)) {
      const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, kaiCanvas.width, kaiCanvas.height); im.src = src(LOOP_A);
    } else {
      kaiCanvas.style.opacity = '0';
      new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '100% 0px' }).observe(kaiSection);
      new IntersectionObserver(([e]) => {
        if (e.intersectionRatio >= 0.35 && !playing) play();
        else if (!e.isIntersecting) stop();
      }, { threshold: [0, 0.35] }).observe(kaiSection);
    }
  }

  /* ---------- Founding seller form ---------- */
  const form = document.getElementById('apply-form');
  const done = document.querySelector('.form__done');
  const error = form.querySelector('.form__error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    let firstBad = null;
    form.querySelectorAll('[required]').forEach((el) => {
      const ok = el.checkValidity();
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) {
      error.textContent = 'Please fill in your first and last name, a valid email and your city.';
      error.hidden = false;
      firstBad.focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    data.categories = [...form.querySelectorAll('input[name="categories"]:checked')].map((c) => c.value);

    const endpoint = form.dataset.endpoint;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Request failed');
      }
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      error.textContent = 'Something went wrong. Please try again in a moment.';
      error.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) {
      e.target.setAttribute('aria-invalid', 'false');
    }
  });
})();

/* ---------- Photo strips: two-tone photos that play an effect when they come into view, and reset when they leave the screen.
   data-effect="grain" (both strips now) is the footer logo's effect: the photo waits grainy (black specks through its light shapes,
   light specks sprayed just off their edges); when it comes into view it turns clean grain by grain, left to right, in about 1.1s. Without it, a strip assembles from
   particles that fly in one by one to their spots. ---------- */
document.querySelectorAll('.photo-strip').forEach(function (strip) {
  var canvas = strip.querySelector('.photo-strip__dots');
  if (!canvas) return;
  var posY = parseFloat(strip.dataset.posY || '.5');   // matches the photo's object-position, as a fraction
  var posX = parseFloat(strip.dataset.posX || '.5');
  var img = strip.querySelector('img'), ctx = canvas.getContext('2d');
  var grain = strip.dataset.effect === 'grain';   // 'grain': the footer logo's effect; otherwise particles fly in
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hex = function (h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16); };   // as one RGBA word
  var GROUND0 = hex(strip.dataset.ground || '#080500');
  var W = 0, H = 0, A = null, B = null, GA = null, GN = null, clean = null, PN = 0, PH = null, PO = null, PD = null, PC = null, PG = 2, GR = 0, out = null, raf = 0, shown = false;

  function build() {
    if (!img.complete || !img.naturalWidth) return;
    var r = strip.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    canvas.width = W; canvas.height = H;
    // the photo as object-fit: cover and its object-position show it
    var off = document.createElement('canvas'); off.width = W; off.height = H;
    var o = off.getContext('2d'); o.imageSmoothingQuality = 'high';
    var sc = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    o.drawImage(img, (W - dw) * posX, (H - dh) * posY, dw, dh);
    var px; try { px = o.getImageData(0, 0, W, H).data; } catch (e) { return; }   // the photo stays if pixels can't be read
    var n = W * H, lit = new Uint8Array(n), i, x, y;
    // clean: two colours, with a little fine grain right at the threshold so edges look printed, not cut out
    B = new Uint32Array(n);
    // each photo picks its own light/dark cut-off (Otsu: the split that best separates its two tones)
    var L = new Uint8Array(n), hist = new Float64Array(256);
    for (i = 0; i < n; i++) { L[i] = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11; hist[L[i]]++; }
    var sum = 0, sumB = 0, wB = 0, best = 0, cut = 128;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB || wB === n) continue;
      sumB += i * hist[i];
      var mB = sumB / wB, mF = (sum - sumB) / (n - wB), between = wB * (n - wB) * (mB - mF) * (mB - mF);
      if (between > best) { best = between; cut = i; }
    }
    // clean: the photo exactly as made. The grain version keeps only its light parts, as spray, on its dark colour.
    var P = new Uint32Array(px.buffer.slice(0)), dr = 0, dg = 0, db = 0, dn = 0;
    B = P;
    for (i = 0; i < n; i++) {
      lit[i] = L[i] > cut ? 1 : 0;
      if (!lit[i]) { dr += px[i * 4]; dg += px[i * 4 + 1]; db += px[i * 4 + 2]; dn++; }
    }
    var GROUND = dn ? (255 << 24) | (Math.round(db / dn) << 16) | (Math.round(dg / dn) << 8) | Math.round(dr / dn) : GROUND0;
    // particles: the photo's light parts split into small squares. Each starts flung away from its spot (mostly sideways) and flies
    // back on its own, at its own moment, until together they form the photo; the clean photo then takes over for the finish.
    clean = document.createElement('canvas'); clean.width = W; clean.height = H;
    var cd = clean.getContext('2d').createImageData(W, H); new Uint32Array(cd.data.buffer).set(B); clean.getContext('2d').putImageData(cd, 0, 0);
    var g = Math.max(2, Math.round(2 * dpr)), list = [];
    for (y = 0; y < H; y += g) for (x = 0; x < W; x += g) if (lit[y * W + x]) list.push(y * W + x);
    PN = list.length; PH = new Float32Array(PN * 2); PO = new Float32Array(PN * 2); PD = new Float32Array(PN); PC = new Uint32Array(PN); PG = g; GR = GROUND;
    for (var k = 0; k < PN; k++) {
      var hx = list[k] % W, hy = (list[k] / W) | 0, ang = Math.random() * 6.2832, dist = (24 + Math.pow(Math.random(), 1.6) * 260) * dpr;
      PH[k * 2] = hx; PH[k * 2 + 1] = hy;
      PO[k * 2] = Math.cos(ang) * dist; PO[k * 2 + 1] = Math.sin(ang) * dist * .45;
      PD[k] = Math.random() * .5;                                       // when this particle sets off (fraction of the run)
      PC[k] = P[list[k]];
    }
    if (grain) {
      // a softened copy of the shapes and slow random patches decide where the grain is thick Specks gather more where a shape thins out or nears its edge
      // (a softened copy of the shapes) and in slow random patches, which reads as shading and folds.
      var T = new Float32Array(n), U = new Float32Array(n), rad = Math.max(3, Math.round(7 * dpr));
      for (i = 0; i < n; i++) T[i] = lit[i];
      var blur = function (src, dst, along) {                          // running-sum box blur along rows (along=1) or columns
        var L1 = along ? W : H, L2 = along ? H : W, st = along ? 1 : W, ln = along ? W : 1;
        for (var a2 = 0; a2 < L2; a2++) {
          var base = a2 * ln, acc = 0, k2;
          for (k2 = -rad; k2 <= rad; k2++) acc += src[base + Math.min(L1 - 1, Math.max(0, k2)) * st];
          for (var b2 = 0; b2 < L1; b2++) {
            dst[base + b2 * st] = acc / (2 * rad + 1);
            acc += src[base + Math.min(L1 - 1, b2 + rad + 1) * st] - src[base + Math.max(0, b2 - rad) * st];
          }
        }
      };
      blur(T, U, 1); blur(U, T, 0); blur(T, U, 1); blur(U, T, 0);
      var S = 44 * dpr, cw = Math.ceil(W / S) + 2, cg = new Float32Array(cw * (Math.ceil(H / S) + 2));
      for (i = 0; i < cg.length; i++) cg[i] = Math.random();
      var patch = function (x, y) {                                     // smooth random 0..1 (bilinear over a coarse grid)
        var gx = x / S, gy = y / S, x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = cg[y0 * cw + x0], b = cg[y0 * cw + x0 + 1], c = cg[(y0 + 1) * cw + x0], d = cg[(y0 + 1) * cw + x0 + 1];
        return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
      };
      // the waiting state, like the footer logo's grain: black specks through the light shapes, and a haze of light specks
      // sprayed just off their edges (thicker in some patches). Then, like the footer, each 2px clump of pixels gets its own
      // moment to turn clean, with a soft left-to-right drift.
      var lr = 0, lg = 0, lb = 0, ln = 0;
      for (i = 0; i < n; i += 7) if (lit[i]) { lr += px[i * 4]; lg += px[i * 4 + 1]; lb += px[i * 4 + 2]; ln++; }
      var LIGHT = ln ? (255 << 24) | (Math.round(lb / ln) << 16) | (Math.round(lg / ln) << 8) | Math.round(lr / ln) : GROUND;
      GA = new Uint32Array(n);
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        i = y * W + x;
        var pt = patch(x, y);
        if (lit[i]) GA[i] = Math.random() < Math.min(.7, .06 + (1 - T[i]) * .9 + pt * .26) ? GROUND : B[i];
        else GA[i] = Math.random() < T[i] * (.35 + pt * .45) ? LIGHT : B[i];   // spray just outside the shapes
      }
      GN = new Float32Array(n);
      var c2 = 2 * Math.max(1, Math.round(dpr));
      for (y = 0; y < H; y += c2) for (x = 0; x < W; x += c2) {
        var v = Math.random() * .8 + (x / W) * .2;
        for (var yy = 0; yy < c2 && y + yy < H; yy++) for (var xx = 0; xx < c2 && x + xx < W; xx++) GN[(y + yy) * W + x + xx] = v;
      }
      GR = GROUND;
    }
    A = true;
    out = ctx.createImageData(W, H);
    strip.classList.add('is-live');
    draw(shown || reduce ? 1 : 0);
  }
  function draw(p) {                                                   // p: 0 = waiting (scattered / grainy), 1 = the clean photo
    if (grain) {                                                       // p: 0 = fully grained, 1 = the clean flat photo
      var q = new Uint32Array(out.data.buffer);
      for (var j = 0; j < q.length; j++) q[j] = GN[j] < p ? B[j] : GA[j];   // each clump turns clean at its own moment, and stays clean
      ctx.putImageData(out, 0, 0); return;
    }
    if (p >= 1) { ctx.globalAlpha = 1; ctx.drawImage(clean, 0, 0); return; }
    var o = new Uint32Array(out.data.buffer), g = PG;
    o.fill(GR);
    for (var k = 0; k < PN; k++) {
      var t = (p - PD[k]) / .5; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var e = 1 - Math.pow(1 - t, 3), m = 1 - e;                       // each eases into its spot
      var x = (PH[k * 2] + PO[k * 2] * m) | 0, y = (PH[k * 2 + 1] + PO[k * 2 + 1] * m) | 0;
      if (x < 0 || y < 0 || x > W - g || y > H - g) continue;
      var c = PC[k], i = y * W + x;
      for (var dy = 0; dy < g; dy++, i += W) for (var dx = 0; dx < g; dx++) o[i + dx] = c;
    }
    ctx.putImageData(out, 0, 0);
    if (p > .8) { ctx.globalAlpha = (p - .8) / .2; ctx.drawImage(clean, 0, 0); ctx.globalAlpha = 1; }   // fills the last gaps
  }
  function dissolve() {
    cancelAnimationFrame(raf);
    var t0 = performance.now(), D = grain ? 1100 : 2400;                     // the footer's 1.7s, a bit faster
    var step = function (now) {
      var t = Math.min(1, (now - t0) / D);
      draw(grain ? t * t * (3 - 2 * t) : t);                           // ease in and out, like the footer
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  new IntersectionObserver(function (es) {
    var e = es[0]; if (!A) return;
    if (e.intersectionRatio >= .6 && !shown) { shown = true; if (reduce) draw(1); else dissolve(); }
    else if (e.intersectionRatio < .05 && shown) { shown = false; cancelAnimationFrame(raf); draw(reduce ? 1 : 0); }   // ready to play again
  }, { threshold: [0, .05, .6] }).observe(strip);
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(build, 150); });
  img.addEventListener('load', build);
  if (img.complete) build();
});

/* ---------- How it works: the section is tall and its panel sticks to the screen, so plain scrolling down moves through the steps
   sideways, strictly one step per scroll gesture going down (scrolling back up is free). Each step turns the number wheel one notch (the current number lands big at its rightmost point), and turns the phone
   carousel: the big phone drops back to the end of the line on the right while the next one grows into its place. Trackpad sideways
   swipes, touch swipes, arrow keys and the timeline stops work too. */
(function () {
  const sec = document.querySelector('.how');
  if (!sec) return;
  const steps = [...sec.querySelectorAll('.how__step')];
  const nodes = [...sec.querySelectorAll('.how__mark')];             // the numbers around the wheel; clicking one jumps to that step
  const copy = sec.querySelector('.how__copy');
  const phones = [...sec.querySelectorAll('.how__phone')];
  const stage = sec.querySelector('.how__stage');
  const N = steps.length;
  let active = -1, layout = null, raf = 0;

  // the phones stand on a ring, like a carousel seen from slightly above, but only the one at the front is shown. Each step turns
  // the ring, so the old phone swings away round the circle and the new one swings in, rather than moving in straight lines. The ring reaches further to the right than the left so it never runs into the text.
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, desk = window.innerWidth >= 960;
    const B = desk ? Math.max(200, Math.min(W * .48, H * .9 / 2.037, 380)) : Math.max(140, Math.min(W * .56, H * .98 / 2.037));
    const fc = desk ? W * .52 : B / 2 + 4;                             // where the front phone's centre sits
    layout = { B, fc, rl: desk ? W * .36 : B * .58, rr: desk ? W - fc - B * .12 : W - fc - B * .08, lift: B * (desk ? .14 : .1) };   // a wide ring with room between phones
    phones.forEach((p) => p.style.setProperty('--w', B + 'px'));
  };
  let rot = 0, rotTo = 0, ringRaf = 0, ringT = 0, spread = 0;
  const drawRing = () => {
    const { B, fc, rl, rr, lift } = layout;
    phones.forEach((p, i) => {
      const th = (rot - i) * 2 * Math.PI / N, sn = Math.sin(th), c = Math.cos(th);
      const near = (1 + c) / 2;                                       // 1 at the front, 0 at the back
      const sc = .22 + .78 * Math.pow(near, 1.9);                    // phones further back shrink a lot
      const x = fc + sn * (sn < 0 ? rl : rr) - B * sc / 2;
      const y = -(1 - near) * lift;
      p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${sc.toFixed(4)})`;
      p.style.zIndex = 100 + Math.round(c * 50);
      // only the current phone shows; while the ring turns, the outgoing one fades as it swings away and the incoming one as it swings in
      let d = ((i - rot) % N + N) % N; if (d > N / 2) d -= N;
      const vis = Math.max(0, 1 - Math.abs(d) * 1.15);
      // normally only the front phone shows; during the intro spin the whole ring shows, then fades away
      const solo = vis * vis * (3 - 2 * vis), ring = spread;        // the ring's phones stay fully visible (the CSS gives them a green tint)
      p.style.opacity = Math.max(solo, ring).toFixed(3);
      if (spread > 0) p.classList.toggle('is-big', Math.abs(d) < .5);   // during the spin, whichever phone passes the front is sharp
      p.style.pointerEvents = vis > .5 ? '' : 'none';
    });
  };
  const ringTick = (t) => {
    const dt = Math.min(64, t - (ringT || t)); ringT = t;
    rot += (rotTo - rot) * (1 - Math.exp(-dt / 170));
    if (Math.abs(rotTo - rot) < .001) rot = rotTo;
    drawRing();
    ringRaf = rot === rotTo ? 0 : requestAnimationFrame(ringTick);
    if (!ringRaf) ringT = 0;
  };
  const place = (prev) => {
    phones.forEach((p, i) => p.classList.toggle('is-big', i === active));
    if (prev >= 0) {
      let d = ((active - prev) % N + N) % N;                          // turn the short way round
      if (d > N / 2) d -= N;
      rotTo += d;
    } else rotTo = rot = active + Math.round((rotTo - active) / N) * N;
    if (prev < 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { rot = rotTo; drawRing(); return; }
    if (!ringRaf) ringRaf = requestAnimationFrame(ringTick);
  };

  const setStep = (n) => {
    if (n === active) return;
    const prev = active; active = n;
    steps.forEach((el, i) => { el.classList.toggle('is-active', i === n); el.classList.toggle('is-past', i < n); });
    nodes.forEach((el, i) => el.classList.toggle('is-active', i === n));
    copy.style.setProperty('--step', n);                              // turns the wheel one notch per step
    place(prev);
  };

  // size the wheel so its ring meets the screen's left edge near the top and bottom of the column (like a wheel peeking in from
  // off-screen), and space the numbers so all five always fit on the visible part of the ring
  // the curve's two ends fade into the colour actually behind them: the section's black
  // and the deep-olive fade along the bottom of the screen (.how__pin::after), so neither end shows a lighter stub
  const pin = sec.querySelector('.how__pin');
  const BG = [[0, 0, 0, 0], [385, 0, 0, 0]];                         // the section's black
  let ends = null, tintRaf = 0, lastTint = '';
  const bgAt = (sy, py, ph) => {
    let c = BG[BG.length - 1];
    for (let k = 1; k < BG.length; k++) if (sy < BG[k][0]) { const a = BG[k - 1], b = BG[k], t = Math.max(0, (sy - a[0]) / (b[0] - a[0])); c = [0, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; break; }
    const f = Math.min(1, Math.max(0, (py - ph * .66) / (ph * .34))), m = f * f * (3 - 2 * f);   // the bottom fade's strength here
    return `rgb(${Math.round(c[1] * (1 - m))}, ${Math.round(c[2] * (1 - m))}, ${Math.round(c[3] * (1 - m))})`;   // no bottom fade on black: stays black
  };
  const tintEnds = () => {
    tintRaf = 0;
    if (!ends || !pin) return;
    const c = copy.getBoundingClientRect().top, s = sec.getBoundingClientRect().top, p = pin.getBoundingClientRect();
    const v = [ends.up, ends.down].map((y) => bgAt(c + y - s, c + y - p.top, p.height));
    const key = v.join('|'); if (key === lastTint) return; lastTint = key;
    copy.style.setProperty('--ring-top', v[0]); copy.style.setProperty('--ring-bot', v[1]);
  };
  window.addEventListener('scroll', () => { if (!tintRaf) tintRaf = requestAnimationFrame(tintEnds); }, { passive: true });

  const sizeWheel = () => {
    const H = copy.clientHeight, left = copy.getBoundingClientRect().left, desk = window.innerWidth >= 960;
    const A = desk ? Math.min(170, window.innerWidth * .12) : 62;     // how far the ring bulges in from the screen edge
    const cy0 = desk ? H * .44 : H / 2;
    const vis = Math.max(40, Math.min(cy0, H - cy0) - 2);              // the ring reaches the screen's left edge inside the column, so both ends visibly meet it
    const R = (vis * vis + A * A) / (2 * A);
    const half = Math.asin(Math.min(1, vis / R)) * 180 / Math.PI;    // visible angle either side of the rightmost point
    // a crescent cut: the line swells to wMax at the current number and thins to wMin exactly where it meets the screen's left edge
    // both edges are circles nudged sideways, so the line stays centred on the dots: wMax wide at the current number, a hairline wMin at the screen edge
    const Rr = Math.round(R), wMax = desk ? 7 : 4, wMin = 1, ce = Math.cos(half * Math.PI / 180);
    const off = (K, D) => { const den = K - D * ce; return den > .5 ? (D * D - K * K) / (2 * den) : 0; };
    const si = off(Rr - wMax / 2, Rr - wMin / 2), so = off(Rr + wMax / 2, Rr + wMin / 2);
    copy.style.setProperty('--in-x', (-si).toFixed(2) + 'px');
    copy.style.setProperty('--in-r', (Rr - wMax / 2 + si).toFixed(2) + 'px');
    copy.style.setProperty('--out-x', (-so).toFixed(2) + 'px');
    copy.style.setProperty('--out-r', (Rr + wMax / 2 + so).toFixed(2) + 'px');
    copy.style.setProperty('--R', Math.round(R) + 'px');
    copy.style.setProperty('--half', half.toFixed(2) + 'deg');     // where the ring meets the screen edge: its colour fades to the background there
    copy.style.setProperty('--arc', Math.round(A - left) + 'px');     // in the column's own coordinates
    // spread the numbers wide; 4 steps away still sits inside the visible arc. The heading sits right of the numbers, so they can pass beside it.
    const cy = desk ? H * .44 : H / 2;                                // desktop: the current number and its text sit a little above centre, level with the phones
    copy.style.setProperty('--cy', Math.round(cy) + 'px');
    ends = { up: cy - vis, down: cy + vis }; tintEnds();           // where the ring meets the screen's left edge
    const reach = (Math.min(cy, H - cy) - (desk ? 36 : 18)) * .86;           // room from the current number to the column's top or bottom
    let deg = Math.asin(Math.min(1, reach / R)) * 180 / Math.PI / (N - 1);
    deg = Math.max(deg, Math.asin(Math.min(1, (desk ? 84 : 40) / R)) * 180 / Math.PI);   // at least this far apart
    copy.style.setProperty('--deg', deg.toFixed(2) + 'deg');
  };

  let navUntil = 0, jumpUntil = 0, passUntil = 0;   // passUntil: an in-page link is gliding past the section, so it doesn't stop on the steps
  let frozen = false;   // true after skipping the section upward: it keeps showing where you left it instead of replaying the steps
  const update = () => {
    raf = 0;
    if (performance.now() < jumpUntil) return;
    const r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight;
    if (frozen) {
      if (r.top >= window.innerHeight || r.bottom <= 0) frozen = false;   // off screen again: reset quietly (step 1 when it's below you)
      else return;
    }
    const p = Math.min(1, Math.max(0, -r.top / span));            // 0 at the first step, 1 at the last
    setStep(Math.min(N - 1, Math.round(p * (N - 1))));             // steps sit at 0, 1/4, 2/4 ... of the section
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };

  // ---- one gesture = one step ----
  // Going DOWN while the section is pinned, a scroll (wheel, trackpad swipe, touch swipe, arrow/space keys) moves exactly one step;
  // after the last step the page scrolls on normally. Going UP skips the section entirely: the scroll jumps to its top (the pinned
  // panel looks the same there, so the jump is invisible) and the screen stays put instead of cycling back through every step.
  const geo = () => { const top = sec.getBoundingClientRect().top + window.scrollY; return { top, span: sec.offsetHeight - window.innerHeight }; };
  const yFor = (i) => { const g = geo(); return g.top + g.span * i / (N - 1); };
  const pinned = () => { const g = geo(), y = window.scrollY; return y >= g.top - 2 && y <= g.top + g.span + 2; };
  let animating = false, lockUntil = 0, lastWheel = 0, lastAbs = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scrollToY = (y, immediate) => {
    animating = !immediate;
    const done = () => { animating = false; };
    if (window.lenis) window.lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: .6, force: true, lock: true, onComplete: done });
    else window.scrollTo({ top: y, behavior: immediate || reduce ? 'auto' : 'smooth' });
    clearTimeout(scrollToY.t); scrollToY.t = setTimeout(done, immediate ? 0 : 750);
  };
  const goTo = (i) => { lockUntil = performance.now() + 500; scrollToY(yFor(i)); };
  // while a clicked number scrolls the page there, hold its step on screen instead of flicking through the ones between
  // clicking a phone waiting in line brings it to the front and jumps to its step
  phones.forEach((p) => p.addEventListener('click', () => {
    const i = +p.dataset.i;
    if (i === active) return;
    frozen = false; navUntil = performance.now() + 1200; jumpUntil = performance.now() + 1000;
    setStep(i); goTo(i);
  }));
  nodes.forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.go;
    frozen = false; navUntil = performance.now() + 1200; jumpUntil = performance.now() + 1000;
    setStep(i); goTo(i);
  }));

  // returns true if this gesture was used for a step (so the page shouldn't scroll)
  const stepBy = (dir) => {
    if (!pinned()) return false;
    const cur = Math.max(0, active);
    if ((dir > 0 && cur >= N - 1) || (dir < 0 && cur <= 0)) return false;   // let the page carry on
    goTo(cur + dir);
    return true;
  };

  // wheel / trackpad: runs before Lenis (capture on window) so the page doesn't glide past steps
  window.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now(), abs = Math.abs(d);
    const quietGap = now - lastWheel > 120;          // a pause means a new gesture
    const harder = abs > lastAbs * 1.6 && abs > 12;   // or a fresh push during trackpad inertia
    lastWheel = now; lastAbs = abs;                   // tracked everywhere, so a flick that carries in from above isn't a "new" gesture
    if (!pinned()) return;
    const cur = Math.max(0, active);
    if (d < 0 && !animating) return;                                // scrolling up: free (the scroll listener skips the section)
    if (frozen && d > 0) {                                           // turned around after skipping up: pick up from the step on screen
      frozen = false; scrollToY(yFor(active), true);
      if (active >= N - 1) return;                                   // it was on the last step: just carry on down the page
      e.preventDefault(); e.stopImmediatePropagation();
      if (!animating) goTo(active + 1);
      return;
    }
    const leaving = d > 0 && cur >= N - 1;
    if (leaving && !animating && now > lockUntil) return;            // past the last step: hand the scroll back to the page
    e.preventDefault(); e.stopImmediatePropagation();
    if (animating || now < lockUntil || abs < 2 || !(quietGap || harder)) return;
    stepBy(d > 0 ? 1 : -1);
  }, { capture: true, passive: false });

  // touch swipes (phones)
  let touchY = null, touchX = null, touchUsed = false;
  window.addEventListener('touchstart', (e) => { if (!pinned()) { touchY = null; return; } touchY = e.touches[0].clientY; touchX = e.touches[0].clientX; touchUsed = false; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (touchY === null) return;
    const dy = touchY - e.touches[0].clientY, dx = touchX - e.touches[0].clientX;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy, cur = Math.max(0, active);
    if (frozen && d > 0) { frozen = false; scrollToY(yFor(active), true); if (active >= N - 1) { touchY = null; return; } }
    const leaving = d < 0 || (d > 0 && cur >= N - 1);                 // swiping back up, or past the last step
    if (leaving && !animating) { touchY = null; return; }            // let the page scroll on
    e.preventDefault();
    if (!touchUsed && !animating && Math.abs(d) > 24) { touchUsed = true; stepBy(d > 0 ? 1 : -1); }
  }, { passive: false });
  window.addEventListener('touchend', () => { touchY = null; }, { passive: true });

  // keyboard
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey ? 1 : 0;   // only going down is stepped
    if (!dir || animating) return;
    if (stepBy(dir)) e.preventDefault();
  });

  // "Skip": straight past the screens to whatever comes after the section, holding the current screen still on the way down
  const skip = sec.querySelector('.how__skip');
  if (skip) skip.addEventListener('click', () => {
    const end = sec.getBoundingClientRect().bottom + window.scrollY;
    frozen = true; jumpUntil = performance.now() + 1300; lockUntil = performance.now() + 1300;
    scrollToY(end);
  });

  // menu links to this section ("How it works") should land on step 1, not skip-and-freeze on the way up
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href="#how"]')) { navUntil = performance.now() + 2500; frozen = false; } }, true);
  // one continuous glide to the link's target that treats the pinned stretch of this section as zero length,
  // so the screen never sits still while the page scrolls underneath the pinned panel
  let glideRaf = 0;
  const glidePast = (t, e) => {
    passUntil = performance.now() + 3000; frozen = true;
    const g = geo(), y0 = window.scrollY;
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y1 = Math.max(0, Math.min(max, t.getBoundingClientRect().top + y0 - pad));
    const toV = (y) => y <= g.top ? y : y >= g.top + g.span ? y - g.span : g.top;
    const toY = (v) => v <= g.top ? v : v + g.span;
    const v0 = toV(y0), v1 = toV(y1);
    e.preventDefault(); e.stopImmediatePropagation();
    const set = (y) => { if (window.lenis && window.lenis.scrollTo) window.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
    cancelAnimationFrame(glideRaf);
    if (reduce) { set(y1); return; }
    const D = Math.min(1300, Math.max(550, Math.abs(v1 - v0) * .45)), t0 = performance.now();
    passUntil = t0 + D + 300;
    let stop = false; const cancel = () => { stop = true; };
    window.addEventListener('wheel', cancel, { once: true, passive: true });
    window.addEventListener('touchstart', cancel, { once: true, passive: true });
    const step = (now) => {
      if (stop) return;
      const p = Math.min(1, (now - t0) / D), k = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      set(toY(v0 + (v1 - v0) * k));
      if (p < 1) glideRaf = requestAnimationFrame(step);
    };
    glideRaf = requestAnimationFrame(step);
  };
  // links to anywhere outside this section (Join Waitlist, Apply, footer links) glide straight past it: no stopping on step 1, steps held still on the way
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t || t === sec || sec.contains(t) || t.contains(sec)) return;
    glidePast(t, e);
  }, true);

  // arriving from above with momentum: stop exactly on the first step.
  // moving up anywhere inside the section: jump to its top and freeze the screen, so you pass straight through.
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, g = geo();
    if (!animating && performance.now() > passUntil) {
      if (lastY < g.top - 2 && y > g.top + 2 && y < g.top + g.span) { frozen = false; scrollToY(g.top, true); lockUntil = performance.now() + 450; }
      else if (y < lastY - .5 && y > g.top + 1 && y <= g.top + g.span + 1 && performance.now() > navUntil) { frozen = true; scrollToY(g.top, true); }
    }
    lastY = window.scrollY;
  }, { passive: true });

  measure(); sizeWheel(); setStep(0); update();
  // when the section scrolls into view on step 1, the whole carousel shows and makes one full turn (every screen passes the front),
  // then slows onto screen 1 while the others fade away.
  // It plays again each time you come back after the section has left the screen.
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let played = false;
    const swingIn = () => {
      if (active !== 0) return;
      cancelAnimationFrame(ringRaf); ringRaf = 0; ringT = 0;
      const from = rotTo - N, to = rotTo, t0 = performance.now(), D = 1900;   // one full turn: every screen passes the front
      const spin = (now) => {
        const t = Math.min(1, (now - t0) / D);
        const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;    // speeds up, then slows to a stop on screen 1
        rot = from + (to - from) * e;
        spread = t < .65 ? 1 : 1 - Math.pow((t - .65) / .35, 1.5);       // the other screens fade out as it slows onto screen 1
        drawRing();
        if (t < 1 && active === 0) ringRaf = requestAnimationFrame(spin);
        else { ringRaf = 0; spread = 0; phones.forEach((p, i) => p.classList.toggle('is-big', i === active)); if (active === 0) { rot = to; drawRing(); } else ringRaf = requestAnimationFrame(ringTick); }
      };
      ringRaf = requestAnimationFrame(spin);
    };
    const hide = () => { if (active === 0 && !played) { spread = 1; rot = rotTo - N; drawRing(); } };   // waits as the full carousel
    new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= .45 && !played) { played = true; swingIn(); }
      else if (e.intersectionRatio === 0 && played) { played = false; hide(); }
    }, { threshold: [0, .45] }).observe(stage);
    hide();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); sizeWheel(); place(-1); update(); });
})();

/* ---------- Smooth, inertial scrolling (Lenis): the page glides and eases to a stop instead of jumping per wheel notch.
   Mouse wheel and trackpad only; touch keeps the phone's own native scrolling. Off when reduced motion is on. ---------- */
(function () {
  if (typeof Lenis === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = new Lenis({
    lerp: 0.1,              // lower = heavier, floatier glide
    wheelMultiplier: 0.9,
    smoothWheel: true,
    anchors: true,            // in-page links glide too (stopping below the header via scroll-padding-top)
  });
  window.lenis = lenis;
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  // pause while the intro or the mobile menu holds the page still
  const root = document.documentElement;
  const sync = () => {
    const hold = root.classList.contains('intro-on') || document.body.classList.contains('menu-open');
    hold ? lenis.stop() : lenis.start();
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  sync();
})();

/* ---------- Footer wordmark: it waits in its grainy, sprayed version and, when you reach the end of the page,
   dissolves grain by grain into the clean original (scattered specks settle into solid letters) ---------- */
(function () {
  const g = document.querySelector('[data-glitch]');
  if (!g) return;
  const img = g.querySelector('img'), cv = g.querySelector('canvas'), ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;          // just the original logo
  const grain = new Image(); grain.src = 'assets/kolosseum-wordmark-grain.png';
  let W = 0, H = 0, A = null, B = null, N = null, out = null, raf = 0, visible = false;
  // the grain file is the logo plus 180px of spray room on every side; the clean logo sits in its middle
  const pixels = (im, inset) => { const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    if (inset) { const ix = W * 180 / 1701, iy = H * 180 / 650; x.drawImage(im, ix, iy, W - 2 * ix, H - 2 * iy); }
    else x.drawImage(im, 0, 0, W, H);
    return new Uint32Array(x.getImageData(0, 0, W, H).data.buffer.slice(0)); };
  const prepare = () => {
    if (!img.complete || !img.naturalWidth || !grain.complete || !grain.naturalWidth) return false;
    const r = g.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * 1701 / 1341 * dpr)), h = Math.max(1, Math.round(r.height * 650 / 290 * dpr));
    if (w === W && h === H && A) return true;
    W = w; H = h; cv.width = W; cv.height = H;
    A = pixels(grain); B = pixels(img, true);
    // each pixel gets its own moment to switch; 2px clumps so it reads as grain, a soft left-to-right drift
    N = new Float32Array(W * H);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const v = Math.random() * .8 + (x / W) * .2;
      N[y * W + x] = v; if (x + 1 < W) N[y * W + x + 1] = v;
      if (y + 1 < H) { N[(y + 1) * W + x] = v; if (x + 1 < W) N[(y + 1) * W + x + 1] = v; }
    }
    out = ctx.createImageData(W, H);
    return true;
  };
  const draw = (p) => {                                                 // p: 0 = all grainy, 1 = all clean
    const o = new Uint32Array(out.data.buffer);
    for (let i = 0; i < o.length; i++) o[i] = N[i] < p ? B[i] : A[i];
    ctx.putImageData(out, 0, 0);
  };
  const showGrain = () => { if (!prepare()) return; cancelAnimationFrame(raf); draw(0); g.classList.add('is-glitching'); };
  const dissolve = () => {
    if (!prepare()) return;
    cancelAnimationFrame(raf); g.classList.add('is-glitching');
    const t0 = performance.now(), D = 1700;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / D), p = t * t * (3 - 2 * t);  // ease in and out
      draw(p);
      if (t < 1) raf = requestAnimationFrame(step); else g.classList.remove('is-glitching');   // hand back to the real logo
    };
    raf = requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.6 && !visible) { visible = true; dissolve(); }
    else if (e.intersectionRatio < 0.1 && visible) { visible = false; showGrain(); }   // resets, ready to play again
  }, { threshold: [0, 0.1, 0.6] }).observe(g);
  const ready = () => { if (!visible) showGrain(); };
  grain.addEventListener('load', ready); img.addEventListener('load', ready); ready();
})();
