const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------- Портрет: осколки и трекинг ---------- */
// Точки найдены на самой фотографии детектором углов: x, y, сила
const PTS = [[.505,.425,1],[.438,.557,1],[.522,.59,.98],[.522,.545,.97],[.428,.49,.88],[.552,.64,.8],[.515,.675,.78],[.467,.417,.74],[.548,.72,.72],[.482,.393,.72],[.585,.522,.69],[.395,.458,.66],[.38,.282,.66],[.513,.072,.65],[.587,.14,.64],[.43,.388,.61],[.412,.547,.59],[.627,.225,.59],[.575,.45,.59],[.56,.203,.58],[.617,.16,.57],[.352,.335,.57],[.527,.177,.56],[.383,.185,.55],[.655,.365,.54],[.47,.128,.54],[.417,.145,.53],[.358,.273,.53],[.625,.417,.52],[.495,.188,.51],[.543,.268,.48],[.37,.215,.48],[.697,.315,.47],[.663,.098,.46],[.517,.295,.45],[.365,.4,.44],[.657,.427,.44],[.478,.215,.44],[.697,.237,.44]];
const cv = $('#face'), cx = cv.getContext('2d'), img = new Image();
const pre = document.createElement('canvas');
let W, H, D, X, Y, IW, IH, shards = [], t0 = 0, seen = true;
const ptr = { x: 0, y: 0, tx: 0, ty: 0, live: 0 };
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

function setup() {
  D = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D;
  const wide = W > 820;
  if (wide) { IH = Math.max(H * 1.06, W * .56); IW = IH * 1.5; X = W * .7 - IW * .53; if (X + IW < W) X = W - IW; Y = -IH * .025; }
  else { IH = H * .72; IW = IH * 1.5; X = W * .5 - IW * .53; Y = 26; }
  pre.width = IW * D; pre.height = IH * D; const p = pre.getContext('2d'); p.drawImage(img, 0, 0, pre.width, pre.height);
  p.globalCompositeOperation = 'destination-out';
  const fade = (a, b, c, d) => { const g = p.createLinearGradient(a, b, c, d); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); p.fillStyle = g; p.fillRect(0, 0, pre.width, pre.height); };
  fade(0, pre.height, 0, pre.height * (wide ? .8 : .62)); if (wide) fade(0, 0, pre.width * .2, 0);
  // неровная сетка, каждая ячейка режется на два треугольника
  seed = 5; shards = []; const nx = wide ? 9 : 8, ny = 6, G = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) G.push([(i + (i && i < nx ? (rnd() - .5) * .8 : 0)) / nx * IW, (j + (j && j < ny ? (rnd() - .5) * .8 : 0)) / ny * IH]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = G[j * (nx + 1) + i], b = G[j * (nx + 1) + i + 1], c = G[(j + 1) * (nx + 1) + i + 1], d = G[(j + 1) * (nx + 1) + i];
    for (const t of rnd() > .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
      const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3;
      if (X + mx < -150 || X + mx > W + 150) continue;
      const fx = mx / IW - .53, fy = my / IH - .45, r = Math.hypot(fx, fy);
      const e = t.map(p => { const l = Math.hypot(p[0] - mx, p[1] - my) || 1; return [p[0] - mx + (p[0] - mx) / l * 1.2, p[1] - my + (p[1] - my) / l * 1.2]; });
      shards.push({ e, mx, my, dx: fx * W * (.9 + rnd() * 1.4) + (rnd() - .5) * 260, dy: fy * H * (.8 + rnd() * 1.3) + (rnd() - .5) * 260, a: (rnd() - .5) * 2.6, z: .3 + rnd() * 1.1, w: clamp(.55 - r * .5 + rnd() * .4), x0: Math.min(...e.map(p => p[0])), y0: Math.min(...e.map(p => p[1])), x1: Math.max(...e.map(p => p[0])), y1: Math.max(...e.map(p => p[1])) });
    }
  }
}
function render(now) {
  const intro = still ? 1 : clamp((now - t0) / 2600), out = still ? 0 : clamp(scrollY / (innerHeight * 1.1));
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
  let apart = 0;
  if (intro >= 1 && out < .002) cx.drawImage(pre, X, Y, IW, IH);
  else for (const s of shards) {
    const q = 1 - Math.pow(1 - clamp((intro - (1 - s.w) * .45) / .55), 4), o = Math.pow(clamp(out * 1.35 - s.w * .12), 1.6), k = (1 - q) + o * 1.1;
    apart = Math.max(apart, k);
    const px = X + s.mx + s.dx * k, py = Y + s.my + s.dy * k - o * 140, sc = 1 + s.z * k;
    cx.save(); cx.translate(px, py); cx.rotate(s.a * k); cx.scale(sc, sc); cx.globalAlpha = clamp(1.6 - k * 1.3);
    cx.beginPath(); s.e.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath();
    cx.clip();
    const sx = clamp(s.mx + s.x0, 0, IW), sy = clamp(s.my + s.y0, 0, IH), sw = Math.min(IW, s.mx + s.x1) - sx, sh = Math.min(IH, s.my + s.y1) - sy;
    if (sw > 1 && sh > 1) cx.drawImage(pre, sx * D, sy * D, sw * D, sh * D, sx - s.mx, sy - s.my, sw, sh);
    cx.restore();
  }
  // трекер включается, когда кадр собран
  const on = clamp((intro - .8) / .2) * clamp(1 - out * 7); if (on <= 0) return;
  const t = still ? 0 : now / 1000;
  if (now - ptr.live > 2500) { ptr.tx = X + IW * (.53 + .13 * Math.cos(t * .45)); ptr.ty = Y + IH * (.4 + .2 * Math.sin(t * .62)); }
  ptr.x += (ptr.tx - ptr.x) * .12; ptr.y += (ptr.ty - ptr.y) * .12;
  const P = PTS.map((p, i) => { const x = X + p[0] * IW + Math.sin(t * 2 + i * 7) * 1.6, y = Y + p[1] * IH + Math.cos(t * 1.7 + i * 3) * 1.6; return { i, x, y, s: p[2], d: Math.hypot(x - ptr.x, y - ptr.y) }; });
  const near = [...P].sort((a, b) => a.d - b.d).slice(0, 5).filter(p => p.d < IH * .34);
  cx.globalAlpha = on; cx.lineWidth = 1.2; cx.font = '500 13px "Golos Text",sans-serif';
  if (near.length > 2) { // красная плоскость между точками, как между ладонями
    const mx = near.reduce((a, p) => a + p.x, 0) / near.length, my = near.reduce((a, p) => a + p.y, 0) / near.length;
    const r = [...near].sort((a, b) => Math.atan2(a.y - my, a.x - mx) - Math.atan2(b.y - my, b.x - mx));
    cx.beginPath(); r.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.closePath(); cx.fillStyle = 'rgba(227,23,47,.38)'; cx.fill();
    cx.strokeStyle = '#e3172f'; cx.stroke();
  }
  for (const p of P) {
    const hot = near.includes(p); if (!hot && Math.sin(t * .8 + p.i * 2.4) < .15) continue;
    const w = (7 + p.s * 17) * (hot ? 1.25 : 1), h = w * (.7 + p.i % 4 * .2); cx.strokeStyle = cx.fillStyle = hot ? '#fff' : 'rgba(255,244,220,.72)';
    cx.strokeRect(p.x - w / 2, p.y - h / 2, w, h); if (p.i % 3 === 0 || hot) cx.fillText(p.i + 1, p.x + w / 2 + 5, p.y + 4);
  }
  cx.globalAlpha = 1;
}
$('.stage').addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top; ptr.live = performance.now(); });
new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('.hero'));
img.onload = () => { setup(); ptr.x = X + IW * .5; ptr.y = Y + IH * .4; t0 = performance.now(); requestAnimationFrame(tick); };
img.src = 'media/portrait.jpg';
function tick(n) { if (seen) render(n); if (!still) requestAnimationFrame(tick); }

/* ---------- Лента монтажа ---------- */
const secs = $$('[data-clip]'), track = $('#track'), head = $('#head'), tc = $('#tc');
const clips = secs.map(s => { const a = document.createElement('a'), l = document.createElement('span'); a.href = '#' + s.id; l.textContent = s.dataset.clip; a.append(l); a.dataset.id = s.id; track.append(a); return a; });
const strip = l => l.map(f => `url(media/${f}.jpg)`).join();
const vids = ['shards', 'sleep', 'ground', 'points', 'hands'];
clips[1].style.background = strip(vids); clips[1].style.backgroundSize = '20.2% auto'; clips[1].style.backgroundPosition = vids.map((_, i) => i * 25 + '% 50%').join(); clips[1].style.backgroundRepeat = 'no-repeat';
clips[2].style.background = 'linear-gradient(90deg,#4f7768 25%,#a4622a 0 50%,#6d8498 0 75%,#b35d73 0)';
let max = 1;
function measure() { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); const tops = secs.map(s => clamp(s.getBoundingClientRect().top + scrollY, 0, max)); clips.forEach((c, i) => c.style.flex = `${Math.max((i < clips.length - 1 ? tops[i + 1] : max) - tops[i], max * .03)} 1 0`); }

/* ---------- Прокрутка ---------- */
const cases = $$('.case').map(c => ({ c, i: $('img', c), s: $('.scr', c) })), bio = $('#bio'), floor = $('.floor'), ground = $('#ground'), lines = $$('.lead h1 span'), rest = $$('.lead p,.lead .acts');
bio.innerHTML = bio.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const words = $$('span', bio);
let raf = 0;
function onScroll() {
  raf = 0; const y = scrollY, vh = innerHeight, f = Math.round(y / vh * 100), p = n => String(n).padStart(2, '0');
  tc.textContent = `${p(Math.floor(f / 1500))}:${p(Math.floor(f / 25) % 60)}:${p(f % 25)}`;
  // положение курсора считаем по клипам, чтобы он совпадал с разделами
  let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= 2) i = k; });
  const a = secs[i].getBoundingClientRect().top + y, b = i < secs.length - 1 ? Math.min(max, secs[i + 1].getBoundingClientRect().top + y) : max;
  head.style.left = clips[i].offsetLeft + clips[i].offsetWidth * clamp((y - a) / Math.max(1, b - a)) - 1 + 'px';
  if (!still && y < vh * 1.7) { const o = clamp(y / (vh * .75)); lines[0].style.transform = `translateX(${-o * o * 60}vw)`; lines[1].style.transform = `translateX(${o * o * 60}vw)`; lines.forEach(l => l.style.opacity = 1 - o * o); rest.forEach(r => { r.style.opacity = 1 - o * 1.6; r.style.visibility = o > .62 ? 'hidden' : ''; }); }
  for (const { c, i, s } of cases) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue; const q = still ? 0 : clamp(-r.top / (r.height - vh)); i.style.transform = `translateY(${-q * Math.max(0, i.offsetHeight - s.clientHeight)}px)`; }
  const br = bio.getBoundingClientRect(), bp = clamp((vh * .85 - br.top) / (br.height + vh * .3)); words.forEach((w, k) => w.classList.toggle('on', still || k / words.length < bp));
  const fr = floor.getBoundingClientRect(); if (fr.top < vh && fr.bottom > 0) { const q = still ? .6 : clamp((vh - fr.top) / (vh + fr.height * .4)); ground.style.setProperty('--g', (1 - q) * ground.offsetHeight * 1.1 + 'px'); }
}
const ask = () => raf ||= requestAnimationFrame(onScroll);
addEventListener('scroll', ask, { passive: true });
let lw = innerWidth, lh = innerHeight;
addEventListener('resize', () => { if (IW && (innerWidth !== lw || Math.abs(innerHeight - lh) > 120)) { lw = innerWidth; lh = innerHeight; setup(); if (still) render(0); } measure(); ask(); });
addEventListener('load', () => { measure(); ask(); }); document.fonts?.ready.then(() => { measure(); ask(); }); measure(); onScroll();

/* ---------- Видео ---------- */
const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on) { if (!v.src) v.src = v.dataset.loop; if (!still) v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '120px' });
$$('.fr video').forEach(v => io.observe(v));
const dlg = $('#player'), big = $('video', dlg);
$$('.v').forEach(b => b.onclick = () => { big.src = b.dataset.src; dlg.setAttribute('aria-label', $('b', b).textContent); dlg.showModal(); big.play().catch(() => {}); });
$('#close').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onclose = () => { big.pause(); big.removeAttribute('src'); big.load(); };

/* ---------- Контакты и заявка ---------- */
const me = window.ME || {}, tg = (me.telegram || '').replace(/^@/, ''), ig = (me.instagram || '').replace(/^@/, '');
$('#name').textContent = me.name || 'Video og nettsider'; if (me.name) document.title = me.name + ', video og nettsider';
const link = (h, t) => { const a = document.createElement('a'); a.className = 'plain'; a.href = h; a.textContent = t; $('#links').append(a); };
if (tg) link('https://t.me/' + tg, 'Telegram'); if (ig) link('https://instagram.com/' + ig, 'Instagram'); if (me.facebook) link(me.facebook, 'Facebook'); if (me.email) link('mailto:' + me.email, me.email);
const pick = k => $(`[data-k=${k}] [aria-pressed=true]`).textContent;
const text = () => `Hei! Jeg trenger: ${pick('what').toLowerCase()}. Tidsramme: ${pick('when').toLowerCase()}.` + ($('#about-p').value.trim() ? `\n${$('#about-p').value.trim()}` : '');
const refresh = () => { $('#msg').textContent = text(); };
$$('.chips').forEach(c => c.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', c).forEach(x => x.setAttribute('aria-pressed', x === b)); refresh(); });
$('#about-p').oninput = refresh; refresh();
const act = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.onclick = () => fn(b); $('#send').append(b); };
if (tg) act('Send på Telegram', 'btn', () => open(`https://t.me/${tg}?text=${encodeURIComponent(text())}`, '_blank', 'noopener'));
if (me.email) act('Send på e-post', tg ? 'plain' : 'btn', () => location.href = `mailto:${me.email}?subject=${encodeURIComponent('Forespørsel fra nettsiden')}&body=${encodeURIComponent(text())}`);
act('Kopier teksten', tg || me.email ? 'plain' : 'btn', async b => { try { await navigator.clipboard.writeText(text()); b.textContent = 'Kopiert'; } catch { getSelection().selectAllChildren($('#msg')); b.textContent = 'Teksten er merket, trykk Ctrl+C'; } setTimeout(() => b.textContent = 'Kopier teksten', 2500); });
$('#form').onsubmit = e => e.preventDefault();
