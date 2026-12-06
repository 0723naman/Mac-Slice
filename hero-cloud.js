(function () {
  var c = document.getElementById('ax-cloud'); if (!c) return;
  var ctx = c.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), CELL = 8, drift = 0, target = 0, px = -999, py = -999, sx = 0, sy = 0, tx = 0, ty = 0, t = 0, last = 0;
  function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); var a = hash(xi, yi), b = hash(xi + 1, yi), c2 = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c2 - a) * v + (a - b - c2 + d) * u * v; }
  function fbm(x, y) { var s = 0, a = .5; for (var i = 0; i < 4; i++) { s += a * noise(x, y); x *= 2; y *= 2; a *= .5; } return s; }
  function size() { var r = c.getBoundingClientRect(); W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    var cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL), cx = W * (.5 + sx * .1), cy = H * (.46 + sy * .08), rx = W * .66, ry = H * .52;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var x = i * CELL + CELL / 2, y = j * CELL + CELL / 2, dx = (x - cx) / rx, dy = (y - cy) / ry;
      var ex = x - px, ey = y - py, ed = Math.sqrt(ex * ex + ey * ey); if (ed < 120 && ed > .1) { var f = (120 - ed) / 120; f *= f * 22; x += ex / ed * f; y += ey / ed * f; }
      var mask = 1 - (dx * dx + dy * dy);
      var n = fbm(i * .045 + t * .06 + drift + sx * 1.2, j * .06 - t * .02);
      var v = (n + mask * .9 - .72) * 2.1; if (v <= .04) continue; if (v > 1) v = 1;
      ctx.globalAlpha = v * .32; ctx.fillStyle = '#fff'; ctx.fillRect(x - CELL / 2, y - CELL / 2, CELL, CELL);
      ctx.globalAlpha = .55 + v * .45; ctx.beginPath(); ctx.arc(x, y, Math.max(.6, v * CELL * .46), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function loop(ts) { if (ts - last > 33) { t += .05; drift += (target - drift) * .09; sx += (tx - sx) * .08; sy += (ty - sy) * .08; last = ts; draw(); } requestAnimationFrame(loop); }
  var host = c.parentNode;
  host.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; tx = (px / r.width - .5) * 2; ty = (py / r.height - .5) * 2; });
  host.addEventListener('pointerleave', function () { px = py = -999; tx = ty = 0; });
  new ResizeObserver(size).observe(c); size();
  if (!reduce) requestAnimationFrame(loop);

  var slides = document.querySelectorAll('.ax-slide'), texts = document.querySelectorAll('.ax-text'), count = document.querySelector('.ax-count'), glass = document.querySelector('.ax-glass'), right = document.querySelector('.ax-right');
  if (!slides.length) return;
  var k = 0, n = slides.length, busy = false;
  function show(to, dir) {
    to = (to + n) % n; if (to === k) return;
    var d = dir || (to > k ? 1 : -1);
    slides.forEach(function (s, i) { s.classList.remove('active', 'out-l', 'out-r', 'in-l', 'in-r'); if (i === k) s.classList.add(d > 0 ? 'out-l' : 'out-r'); });
    var nx = slides[to]; nx.classList.add(d > 0 ? 'in-r' : 'in-l'); void nx.offsetWidth; nx.classList.remove('in-r', 'in-l'); nx.classList.add('active');
    glass.classList.add('sw');
    setTimeout(function () { texts.forEach(function (t, i) { t.classList.toggle('active', i === to); }); glass.classList.remove('sw'); }, 220);
    target += d * 3; /* dots sweep with the arrows */
    k = to; count.textContent = ('0' + (k + 1)).slice(-2) + ' / 0' + n;
  }
  document.querySelector('.ax-prev').onclick = function () { show(k - 1, -1); };
  document.querySelector('.ax-next').onclick = function () { show(k + 1, 1); };
  right.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(k - 1, -1); if (e.key === 'ArrowRight') show(k + 1, 1); });
  var sx = null; right.addEventListener('pointerdown', function (e) { sx = e.clientX; }); right.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) show(k + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); });
  /* auto-advance every 5s; restarts after any manual change, pauses while hovered or offscreen */
  var AUTO = 5000, timer = null, hov = false, vis = true;
  function tick() { if (!hov && vis && !document.hidden) show(k + 1, 1); }
  function restart() { clearInterval(timer); if (!reduce) timer = setInterval(tick, AUTO); }
  var _show = show; show = function (to, dir) { _show(to, dir); restart(); };
  right.addEventListener('mouseenter', function () { hov = true; }); right.addEventListener('mouseleave', function () { hov = false; restart(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { threshold: .25 }).observe(right);
  restart();
  /* nav: Features opens slide 02 and is highlighted only while the hero is in view after clicking it;
     the logo / a fresh visit shows slide 01 with nothing highlighted */
  var hero = document.getElementById('features'), featLink = document.querySelector('.nav-links a[href$="#features"]'), onHome = /(^|\/)(index\.html)?$/.test(location.pathname), armed = false;
  function mark(on) { if (!featLink) return; if (on) featLink.setAttribute('aria-current', 'page'); else featLink.removeAttribute('aria-current'); }
  mark(false);
  document.querySelectorAll('a[href$="#features"]').forEach(function (a) { a.addEventListener('click', function (ev) {
    if (hero && onHome) { ev.preventDefault(); hero.scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', location.pathname + '#features'); }
    armed = true; mark(true); if (k !== 1) show(1, 1); else restart();
  }); });
  document.querySelectorAll('a.logo, .nav a[href="index.html"], header a[href="index.html"]').forEach(function (a) { a.addEventListener('click', function (ev) {
    if (!onHome) return; ev.preventDefault(); armed = false; mark(false); window.scrollTo({ top: 0, behavior: 'smooth' }); history.replaceState(null, '', location.pathname); if (k !== 0) show(0, -1); else restart();
  }); });
  if (location.hash === '#features' && hero) { armed = true; mark(true); show(1, 1); }
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(function (e) { if (!e[0].isIntersecting) { armed = false; mark(false); } else if (armed) mark(true); }, { threshold: .35 }).observe(hero);
})();
(function () {
  var box = document.querySelector('.how-media'); if (!box) return;
  var v = box.querySelector('video'), sb = box.querySelector('.vid-sound'), pp = box.querySelector('.vid-pp'),
      seek = box.querySelector('.vid-seek'), tm = box.querySelector('.vid-time'), dragging = false;
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function paint() {
    var d = v.duration || 0, p = d ? v.currentTime / d : 0;
    if (!dragging) seek.value = Math.round(p * 1000);
    seek.style.setProperty('--p', (seek.value / 10) + '%');
    seek.setAttribute('aria-valuetext', fmt(v.currentTime) + ' of ' + fmt(d));
    tm.textContent = fmt(v.currentTime);
  }
  function syncPP() { var paused = v.paused; pp.classList.toggle('paused', paused); pp.setAttribute('aria-label', paused ? 'Play video' : 'Pause video'); }
  sb.onclick = function () {
    v.muted = !v.muted; if (!v.muted) { v.volume = 1; v.play().catch(function () {}); }
    sb.setAttribute('aria-pressed', String(!v.muted)); sb.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
    sb.classList.toggle('on', !v.muted);
  };
  pp.onclick = function () { if (v.paused) v.play().catch(function () {}); else v.pause(); };
  seek.addEventListener('input', function () { dragging = true; if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; paint(); });
  seek.addEventListener('change', function () { dragging = false; });
  v.addEventListener('timeupdate', paint); v.addEventListener('loadedmetadata', paint);
  v.addEventListener('play', syncPP); v.addEventListener('pause', syncPP);
  paint(); syncPP();
})();

/* GB counter on the computer: 238 -> 91 -> 238, driven by JS so it never shows 0 in any browser */
(function () {
  var el = document.querySelector('.ui-num b'); if (!el) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { el.textContent = '91'; return; }
  function val(p) { // p: 0..1 through the 8s loop, same timing as the bar and rows
    if (p < .24) return 238;
    if (p < .62) { var t = (p - .24) / .38; t = t * t * (3 - 2 * t); return 238 - 147 * t; }
    if (p < .90) return 91;
    var u = (p - .90) / .10; return 91 + 147 * u;
  }
  var start = null, last = '';
  function tick(ts) {
    if (start === null) start = ts;
    var v = Math.max(91, Math.min(238, Math.round(val(((ts - start) % 8000) / 8000))));
    var txt = String(v); if (txt !== last) { el.textContent = txt; last = txt; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
