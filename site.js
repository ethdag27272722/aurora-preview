import { T, swap, stage, roadCase, filmStrip, letters, rolled, woven, blend, srgb, CASE, WALL, FOV, H, DIST, clamp, part, mix, ease } from './scene.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, step = t => calm ? (t < .5 ? 0 : 1) : ease(t);
const canvas = $('#gl'), show = $('.show'), first = $('.first'), says = $$('.say'), studio = $('.studio'), contact = $('.contact'), end = $('.end'), nav = $('.nav'), book = $('.book'), hint = $('.hint');
const vis = (el, on) => { on = on ? 'visible' : 'hidden'; if (el.vis !== on) el.style.visibility = el.vis = on; };

// clips are fetched whole so they loop on any simple server, and only the ones on screen play
const files = {}, videos = $$('video'), ready = v => v.ready ??= (files[v.dataset.src] ??= fetch(v.dataset.src).then(r => r.blob()).then(b => URL.createObjectURL(b))).then(u => { v.src = u; });
const want = (v, on) => { if (v.on === on) return; v.on = on; if (on) ready(v).then(() => v.on && !calm && v.play().catch(() => {})); else v.pause(); };
for (const tap of ['pointerdown', 'touchend', 'click']) addEventListener(tap, () => videos.forEach(v => v.on && v.paused && !calm && v.play().catch(() => {})), { passive: true });   // phones on low power only play after a touch

const tex = src => srgb(new T.TextureLoader().load(src));
const clip = id => { const v = $('#' + id), still = tex(v.getAttribute('poster')); let t; return { v, still, get map() { if (!t && v.readyState > 1 && v.currentTime > 0) { t = srgb(new T.VideoTexture(v)); t.needsUpdate = true; } return t ?? still; } }; };
const live = { concert: clip('concert'), ads: clip('ads'), film: clip('film'), snow: clip('snow') };
const ORDER = [['gears'], ['robot'], ['golfer', .5], ['porch', .4], ['coaster', .55], ['concert'], ['bmw', .42], ['subway'], ['train', .75], ['gears'], ['ads', .45], ['porch', .4], ['cake', .35], ['film', .74], ['robot', .35], ['golfer', .5], ['snow', .42], ['bmw', .42], ['train', .75], ['coaster', .55]];
const AT = { concert: 5, ads: 10, film: 13, snow: 16 };

const glyphs = await (await fetch('glyphs.json')).json(); await Promise.all([document.fonts.load('900 40px Outfit'), document.fonts.load('700 40px Outfit')]).catch(() => {});
const { gl, scene, cam } = stage(canvas), box = roadCase(live.concert.still), stills = {}; scene.add(box.all);
const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return srgb(new T.CanvasTexture(c)); })() })); scene.add(glow);

let sight, VW, VH, TALL, W, strip, name, wide, thin, cover, home;
function measure() {
  const w = innerWidth, h = canvas.clientHeight; if (w === VW && h === canvas.was) return; VW = w; canvas.was = h; VH = $('.show .stage').offsetHeight; TALL = VW / h <= .8; W = H * VW / h;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(VW, h, false); cam.aspect = VW / h; cam.updateProjectionMatrix();
  for (const o of [strip, name]) if (o) { scene.remove(o.all); o.all.traverse(m => m.geometry?.dispose()); }
  const asp = TALL ? .86 : 16 / 9;
  strip = filmStrip(ORDER.map(([n, focus]) => ({ n, focus, poster: live[n]?.still ?? (stills[n] ??= tex(`f/${n}.jpg`)) })), asp); scene.add(strip.all);
  name = letters(glyphs, TALL ? ['AU', 'RO', 'RA'] : ['AUR', 'ORA'], TALL ? Math.min(W * .92, 5.6) : Math.min(W * .76, 13.4), TALL ? .1 : .34); scene.add(name.all);
  wide = TALL ? W * 1.03 : Math.min(W * .56, 9.6); thin = TALL ? W * .27 : name.size * .44; cover = Math.max(W / .8, H * asp / .8) * 1.03;
  // on phones, fit things between the menu and the words, however tall the browser leaves the screen
  const u = H / h, top = 5 - 62 * u, low = px => 5 - (VH - 60 - px) * u;
  const caseLow = low(VH * .04 + VW * .235), s = Math.min(W * .79 / 4.3, (top - caseLow) / 5.75), wordTop = low(VH * .035 + VW * .185 + 62), roomy = 4.7 - wordTop - .95;
  if (TALL) wide = Math.min(wide, roomy * asp / .8); sight = (4.7 + wordTop + .95) / 2;
  home = TALL ? { s, x: 0, y: (top + caseLow) / 2 - s * .92, shut: (top + caseLow) / 2 } : { s: Math.min(W * .46 / 4.3, 1.42), x: W * .19, y: -1.35, shut: .55 };
}
measure(); addEventListener('resize', measure);
// send every picture and shader to the graphics chip now, so the first dive into the concert does not hitch
await Promise.all([...Object.values(stills), ...Object.values(live).map(c => c.still)].map(async t => { while (!t.image) await new Promise(r => setTimeout(r, 20)); gl.initTexture(t); }).map(p => Promise.race([p, new Promise(r => setTimeout(r, 2500))])));
gl.clippingPlanes = [new T.Plane(new T.Vector3(-1, 0, 0), 99)]; scene.traverse(o => { o.wasCulled = o.frustumCulled; o.frustumCulled = false; }); gl.render(scene, cam);
const warm = strip.list.filter(q => live[q.c.n]); warm.forEach(q => swap(q.c.mat, srgb(new T.VideoTexture(live[q.c.n].v)))); gl.render(scene, cam); warm.forEach(q => swap(q.c.mat, live[q.c.n].still)); gl.render(scene, cam); scene.traverse(o => { o.frustumCulled = o.wasCulled; }); gl.clear();

// touch: drag sideways to turn things, tap the case to open or shut it
let mouse = 0, aim = 0, pull = 0, held = null, lidT = calm ? 1 : 0, lidV = 0, wantOpen = calm;
addEventListener('pointermove', e => { if (held) pull = clamp(held.from + (e.clientX - held.x) / VW * 2.6, -1.3, 1.3); else if (e.pointerType === 'mouse') mouse = (e.clientX / VW - .5) * 2; }, { passive: true });
$$('.show .stage,.end .stage').forEach(s => s.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) held = { x: e.clientX, y: e.clientY, from: pull, t: e.timeStamp }; }));
const drop = e => { if (held && e.type === 'pointerup' && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 8 && scrollY < VH * .3) wantOpen = !wantOpen; held = null; }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
hint.onclick = () => { wantOpen = !wantOpen; };

const seat = (y, turn, tilt) => { const a = box.all, s = home.s; a.scale.setScalar(s); a.position.set(home.x, y, 0); a.rotation.set(tilt, turn, 0); glow.position.set(home.x, y - s * 1.75, .5); glow.scale.set(s * 6.4, s * 1.3, 1); };
// yellow floods out of the case when it opens. grow 0 to 1, from a point in 3D units
const burst = $('.burst'), flood = (grow, x, y) => { const h = canvas.was, on = grow > .001, px = VW / 2 + x * h / H, py = h / 2 - y * h / H; vis(burst, on); if (on) burst.style.clipPath = grow > .999 ? 'none' : `circle(${grow * Math.hypot(VW, h)}px at ${px}px ${py}px)`; document.documentElement.classList.toggle('sun', grow > .42); };
const spot = new T.Vector3(), film = { concert: 0, ads: 0, film: 0, snow: 0 };
function drawShow(now) {
  const v = (scrollY - show.offsetTop) / VH, dive = step(part(v, .3, 1.25)), inside = v > 1.25;
  if (v > .3) wantOpen = true;
  const dt = Math.min(.05, (now - (drawShow.last ?? now)) / 1000); drawShow.last = now; lidV += (((wantOpen ? 1 : 0) - lidT) * 17 - lidV * 6) * dt; if (calm) lidT = +wantOpen; else lidT += lidV * dt; if (lidT < 0) { lidT = 0; lidV *= -.3; }
  const f = 1 - part(v, .04, .24); first.style.opacity = f; vis(first, f > 0); vis(hint, f > .5);
  box.all.visible = !inside; glow.visible = !inside; strip.all.visible = inside; name.all.visible = false; cam.rotation.set(0, 0, 0);
  if (!inside) {
    says.forEach(s => vis(s, false));
    const o = clamp(lidT, 0, 1.06), y = mix(home.shut, home.y, clamp(o)), idle = calm ? 0 : Math.sin(now / 1500) * .07, still = 1 - dive;
    box.open(o); box.live(now, true, 1 - part(dive, .35, .8)); swap(box.wall.material, live.concert.map); swap(box.shine.material, live.concert.map); seat(y, (mix(-.42, -.2, clamp(o)) + idle + aim * .3 + pull) * still * still, .13 * still); glow.material.opacity = 1 - dive; flood(ease(part(o, .3, 1)), home.x, y);
    box.all.updateMatrixWorld(); box.wall.getWorldPosition(spot); const need = Math.min(WALL.h, WALL.w / cam.aspect) * home.s * .985 / 2 / Math.tan(FOV * Math.PI / 360);
    cam.position.set(mix(0, spot.x, ease(part(dive, 0, .75))), mix(0, spot.y, ease(part(dive, 0, .75))), mix(DIST, spot.z + need, dive));
    return [live.concert];
  }
  // one film from here on: full screen, then woven through the name, then rolling past
  const back = step(part(v, 2.15, 2.95)), roll = step(part(v, 4.05, 4.75)), flow = part(v, 2.3, 4.4);
  let at = mix(AT.concert, AT.ads - .9, calm ? Math.round(flow) : flow); at = mix(at, AT.ads, step(part(v, 4.05, 4.8))); at += (AT.film - AT.ads) * step(part(v, 5.5, 6.2)) + (AT.snow - AT.film) * step(part(v, 6.9, 7.6));
  const w = mix(mix(cover, thin, back), wide, roll), imgH = .8 * wide / (TALL ? .86 : 16 / 9), wheel = rolled(imgH * .5 + .12, TALL ? .85 : 1.5), weave = woven(name.pitch, TALL ? W * .1 : name.size * .62, .95, TALL ? 0 : Math.PI);
  flood(1 - ease(part(v, 4.05, 4.6)), 0, 0); document.documentElement.classList.toggle('sun', back > .5 && roll < .4);
  const path = back < 1 ? blend((s, p, x, n) => { p.set(0, s, 0); x.set(1, 0, 0); n.set(0, 0, 1); }, weave, back) : blend(weave, wheel, roll);
  strip.lay(at, w, path, 8); strip.list.forEach((q, i) => { const c = live[q.c.n]; if (c && q.on) swap(q.c.mat, c.map); });
  const lift = part(v, 8.1, 9.1) * H, side = (aim * .16 + pull * .45);
  strip.all.position.set(TALL ? 0 : mix(0, W * .19, roll), mix(TALL ? .55 * back : 0, TALL ? sight : 0, roll) + lift, 0); strip.all.rotation.y = side * back + (TALL ? 0 : -.22 * roll);
  cam.position.set(0, 0, DIST);
  const come = step(part(v, 2.45, 3.15)), leave = ease(part(v, 3.95, 4.6)); name.all.visible = come > 0 && leave < 1; name.all.position.y = TALL ? .55 : 0; name.all.rotation.y = side;
  name.list.forEach((l, i) => { const d = l.home.x < 0 ? -1 : 1; l.position.x = l.home.x + d * ((1 - come) * W * 1.1 + leave * W * 1.2); l.position.z = leave * 3; });
  const T4 = [[1.35, 1.6, 2.1, 2.3], [4.6, 4.85, 5.4, 5.6], [6.05, 6.3, 6.8, 7.0], [7.45, 7.7, 8.7, 9]];
  says.forEach((s, i) => { const [a, b, c, d] = T4[i], inn = step(part(v, a, b)), out = step(part(v, c, d)), on = inn > 0 && out < 1; vis(s, on); if (on) { s.style.opacity = Math.min(1, inn * 2) * (1 - out); s.style.transform = `translateY(${(1 - inn) * 12 - (i === 3 ? 0 : out * 8)}vh)`; } });
  const near = Object.keys(AT).filter(k => Math.abs(at - AT[k]) < (roll < 1 ? 2.2 : 1.1) && (k !== 'ads' || roll > .6)); return near.map(k => live[k]);
}

function drawEnd(now) {
  const r = end.getBoundingClientRect(), t = calm ? 1 : clamp((VH * .5 - r.top) / (end.offsetHeight - VH * .5)), s = home.s, close = ease(part(t, .62, .88)), y = mix(home.y, home.shut, close);
  box.all.visible = glow.visible = true; name.all.visible = false; cam.position.set(0, clamp(r.top / VH, 0, 1) * H, DIST); cam.rotation.set(0, 0, 0);
  box.open(1 - close); box.live(now, true); swap(box.wall.material, live.concert.map); swap(box.shine.material, live.concert.map); seat(y, -.2 + aim * .3 + pull + (calm ? 0 : Math.sin(now / 1500) * .05), .13); glow.material.opacity = 1; flood(1 - ease(part(t, .7, .9)), home.x, y);
  // the film runs down from the top and into the case
  const w = 2.1 * s, R = .9 * s, z0 = 1.85 * s, eat = part(t, 0, .6), gone = eat * 24 - 5; strip.all.visible = t < .62; strip.all.position.set(home.x, y - s * .25, 0); strip.all.rotation.y = box.all.rotation.y;
  if (strip.all.visible) strip.lay(gone, w, (q, p, x, n) => { x.set(1, 0, 0); if (q < 0) { p.set(0, 0, z0 - R + Math.max(q, -2 * s)); n.set(0, 1, 0); } else if (q < R * Math.PI / 2) { const a = q / R; p.set(0, R * (1 - Math.cos(a)), z0 - R + R * Math.sin(a)); n.set(0, Math.cos(a), Math.sin(a)); } else { p.set(0, R + q - R * Math.PI / 2, z0); n.set(0, 0, 1); } }, 13);
  return [live.concert];
}

const backs = $$('.back'), btns = $$('.pick button'); let at = -1, picked = calm, turnAt = 0;
const go = i => { if (i === at) return; const was = at; at = i; backs.forEach((b, k) => { b.classList.toggle('under', k === was); b.classList.toggle('on', k === i); }); btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
btns.forEach((b, i) => b.onclick = () => { picked = true; go(i); const v = $('video', backs[i]); if (v?.src && !calm) v.play().catch(() => {}); }); go(0);

// first second: the case is a wireframe, and a line sweeps across and makes it real
const wire = new T.MeshBasicMaterial({ color: 0x8f8f94, wireframe: true, toneMapped: false }), left = new T.Plane(new T.Vector3(-1, 0, 0)), right = new T.Plane(new T.Vector3(1, 0, 0)); let born = calm ? -9e9 : 0;
function draw(top, now) {
  born ||= now; const t = part(now - born, 500, 1700); if (t === 1 && now - born > 1800 && !draw.done) draw.done = wantOpen = true;
  if (!top || t === 1 || scrollY > VH * .25) { left.constant = 99; gl.clippingPlanes = [left]; gl.autoClear = true;   // always one plane: changing the count rebuilds every shader and stutters
    gl.render(scene, cam); return; }
  const x = home.x + mix(-2.9, 2.9, ease(t)) * home.s; left.constant = x; right.constant = -x; gl.autoClear = false; gl.clear();
  gl.clippingPlanes = [left]; gl.render(scene, cam); glow.visible = false; scene.overrideMaterial = wire; gl.clippingPlanes = [right]; gl.render(scene, cam); scene.overrideMaterial = null;
}
const near = el => { const r = el.getBoundingClientRect(); return r.top < VH && r.bottom > 0; }; let lastY = 0;
function tick(now) {
  requestAnimationFrame(tick); aim += (mouse - aim) * .07; if (!held) pull *= .94;
  let on = []; const a = near(show), b = near(end); if (a) on = drawShow(now); else if (b) on = drawEnd(now); canvas.style.visibility = a || b ? 'visible' : 'hidden'; if (!a && !b) document.documentElement.classList.remove('sun'); if (a || b) draw(a, now);
  const play = new Set(on.map(c => c.v)); if (near(studio)) { studio.classList.add('in'); if (!picked && now > turnAt) { if (turnAt) go((at + 1) % backs.length); turnAt = now + [3600, 6400, 4000, 3000][at]; } const v = $('video', backs[at]); if (v) play.add(v); } videos.forEach(v => want(v, play.has(v)));
  const y = scrollY; if (Math.abs(y - lastY) > 5) { nav.classList.toggle('up', y > lastY && y > VH * .3); lastY = y; } const sr = $('.story').getBoundingClientRect(); book.classList.toggle('dark', (sr.top < VH * .92 && sr.bottom > VH * .92) || (contact.getBoundingClientRect().top < VH * .95 && contact.getBoundingClientRect().bottom > VH * .95) || ((a || b) && document.documentElement.classList.contains('sun'))); book.classList.toggle('away', !TALL && contact.getBoundingClientRect().top < VH * .6);
}
$$('dd[data-n]').forEach(d => { if (calm) return; const t = d.dataset.n; d.innerHTML = `<span class="sr">${t} ft</span><span aria-hidden="true">${t.replace(/\d/g, n => `<i class="roll"${n === '1' ? ' style="width:.4em"' : ''}><b style="--n:${n}">${'0123456789'.split('').join('<br>')}</b></i>`)} ft</span>`; });
if (!calm && window.Lenis) new Lenis({ autoRaf: true, lerp: .1, anchors: true });
requestAnimationFrame(tick); document.documentElement.classList.add('up'); videos.forEach(ready);
