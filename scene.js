import * as T from 'three';
// The 3D parts of the site: the road case, the film strip and the big letters. site.js decides what happens when.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const Y = 0xffd400, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), srgb = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const FOV = 30, H = 10, DIST = H / 2 / Math.tan(FOV * Math.PI / 360);   // the screen is always 10 units tall at depth 0

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return srgb(new T.CanvasTexture(c)); };
const pic = m => new T.MeshBasicMaterial({ toneMapped: false, side: T.DoubleSide, ...m });

// a photo and a video need different shaders, so a swap has to rebuild the material
export const swap = (m, t) => { if (m.map !== t) { m.map = t; m.needsUpdate = true; } };

export function stage(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; gl.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .1, 200); cam.position.z = DIST;
  // softboxes that only exist as reflections
  const room = new T.Scene(), box = (w, h, x, y, z, p, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  box(3, 9, -8, 3, 5, 9); box(1.2, 10, 9, 1, 3, 11); box(12, 1.6, 0, 9, 3, 8); box(9, 2, 0, 5, 11, .8); box(3, 3, 5, -7, 5, 1.4, Y);
  room.background = new T.Color(0x2c2c30);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .02).texture; pm.dispose();
  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(-5, 7, 9); scene.add(key);
  return { gl, scene, cam };
}

// a box with soft edges, front face towards the viewer
function block(w, h, d, m, r = .03) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, q = Math.min(r, .05);
  s.moveTo(-x, -y - r + q); s.lineTo(x, -y - r + q); s.lineTo(x + r - q, -y); s.lineTo(x + r - q, y); s.lineTo(x, y + r - q); s.lineTo(-x, y + r - q); s.lineTo(-x - r + q, y); s.lineTo(-x - r + q, -y);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - q * 2), bevelThickness: q, bevelSize: q, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2 + q); return new T.Mesh(g, m);
}

export const CASE = { w: 4, h: 2.36, d: 1.7 }, WALL = { w: 3.72, h: 3.72 * 9 / 16 };
export function roadCase(screen) {
  const { w, h, d } = CASE, all = new T.Group(), std = o => new T.MeshPhysicalMaterial(o);
  const grain = canvasTex(256, 256, (c, a) => { const im = c.createImageData(a, a); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 90 + Math.random() * 165; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(1.6, 1.6);
  const skin = std({ color: 0x070708, roughness: .62, bumpMap: grain, bumpScale: .5, envMapIntensity: .55 }), metal = std({ color: 0xc9ccd0, metalness: 1, roughness: .24 }), dark = std({ color: 0x050505, roughness: .4 }), yellow = std({ color: Y, roughness: .5 }), chrome = std({ color: 0xffffff, metalness: 1, roughness: .1 });
  const put = (m, x, y, z, g = all) => { m.position.set(x, y, z); g.add(m); return m; };
  const shell = new T.Group(); all.add(shell);
  put(block(w, .07, d, skin), 0, h / 2, 0, shell); put(block(w, .07, d, skin), 0, -h / 2, 0, shell); put(block(w, h, .07, skin), 0, 0, -d / 2, shell);
  for (const s of [-1, 1]) {
    put(block(.07, h, d, skin), s * w / 2, 0, 0, shell); put(block(.02, h - .1, d - .1, yellow, .005), s * (w / 2 - .05), 0, 0, shell);
    for (const y of [-1, 1]) { put(block(w + .06, .11, .11, metal), 0, y * h / 2, d / 2, shell); put(block(w + .06, .11, .11, metal), 0, y * h / 2, -d / 2, shell); put(block(.11, .11, d, metal), s * w / 2, y * h / 2, 0, shell); for (const z of [-1, 1]) put(new T.Mesh(new T.SphereGeometry(.125, 24, 16), chrome), s * w / 2, y * h / 2, z * d / 2, shell); }
    for (const z of [-1, 1]) put(block(.11, h, .11, metal), s * w / 2, 0, z * d / 2, shell);
    const hold = put(block(.05, .5, .8, metal), s * (w / 2 + .05), .1, 0, shell); hold.add(block(.06, .3, .6, dark)); const bar = new T.Mesh(new T.CapsuleGeometry(.05, .5, 6, 12), chrome); bar.rotation.x = Math.PI / 2; bar.position.x = s * .09; hold.add(bar);
    for (const z of [-1, 1]) { const x = s * (w / 2 - .5); put(block(.36, .07, .36, metal), x, -h / 2 - .09, z * .5, shell); put(block(.24, .2, .12, dark), x, -h / 2 - .2, z * .5, shell); const wheel = put(new T.Mesh(new T.CylinderGeometry(.19, .19, .13, 32), yellow), x, -h / 2 - .34, z * .5, shell); wheel.rotation.z = Math.PI / 2; const hub = new T.Mesh(new T.CylinderGeometry(.08, .08, .15, 20), chrome); wheel.add(hub); }
  }
  put(block(w - .12, .02, d - .1, yellow, .005), 0, h / 2 - .05, 0, shell);
  // the little concert
  const wall = put(new T.Mesh(new T.PlaneGeometry(WALL.w, WALL.h), pic({ map: screen, side: T.FrontSide })), 0, .02, -d / 2 + .06, shell);
  const floorUv = new T.PlaneGeometry(WALL.w, d - .1); { const u = floorUv.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, (1 - u.getY(i)) * .55); const fade = []; for (let i = 0; i < u.count; i++) { const k = u.getY(i) > .3 ? .04 : .55; fade.push(k, k, k); } floorUv.setAttribute('color', new T.Float32BufferAttribute(fade, 3)); }
  const shine = put(new T.Mesh(floorUv, pic({ map: screen, vertexColors: true, side: T.FrontSide })), 0, -h / 2 + .06, 0, shell); shine.rotation.x = -Math.PI / 2;
  const pipe = put(new T.Mesh(new T.CylinderGeometry(.03, .03, w - .15, 12), chrome), 0, h / 2 - .19, .25, shell); pipe.rotation.z = Math.PI / 2;
  const cone = new T.ConeGeometry(.3, 1.5, 28, 1, true); cone.translate(0, -.75, 0); const beamTex = canvasTex(4, 128, (c, a, b) => { const g = c.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, a, b); });
  const beams = [-1.35, -.45, .45, 1.35].map((x, i) => { const can = put(new T.Mesh(new T.CylinderGeometry(.075, .095, .2, 20), dark), x, h / 2 - .29, .25, shell); const b = new T.Mesh(cone, pic({ map: beamTex, color: i % 2 ? 0xffb35c : Y, transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false })); b.position.y = -.08; can.add(b); return can; });
  for (const s of [-1, 1]) for (const y of [0, .37]) { const amp = put(block(.5, .35, .3, dark), s * 1.5, -h / 2 + .24 + y, .1, shell); const mesh = new T.Mesh(new T.CircleGeometry(.125, 24), std({ color: 0x1c1c1e, metalness: .6, roughness: .5 })); mesh.position.z = .152; amp.add(mesh); }
  const fire = put(new T.PointLight(0xff7a2a, 9, 6, 1.6), 0, -.1, .1, shell);
  // lid, hinged along the top front edge
  const lid = put(new T.Group(), 0, h / 2 + .02, d / 2 + .07, all), L = .2; put(block(w, h, L, skin), 0, -h / 2, L / 2, lid);
  for (const y of [0, 1]) put(block(w + .06, .11, L + .05, metal), 0, -h * y, L / 2, lid); for (const s of [-1, 1]) { put(block(.11, h, L + .05, metal), s * w / 2, -h / 2, L / 2, lid); for (const y of [0, 1]) put(new T.Mesh(new T.SphereGeometry(.135, 24, 16), chrome), s * w / 2, -h * y, L + .02, lid); }
  const type = (c, s, x, y, size, w9 = 900) => { c.font = `${w9} ${size}px Outfit`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const front = canvasTex(1600, 944, (c, a, b) => {
    c.fillStyle = '#fff'; type(c, 'AURORA', a / 2, b * .47, 356); c.globalCompositeOperation = 'destination-out'; for (const x of [.17, .335, .5, .66, .825]) c.fillRect(a * x - 6, 0, 12, 0);
    for (let i = 0; i < 900; i++) { c.globalAlpha = Math.random() * .8; c.fillRect(Math.random() * a, Math.random() * b, 1 + Math.random() * 7, 1 + Math.random() * 1.6); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(a * .5, b * .83); c.rotate(-.03); c.fillStyle = '#ffd400'; c.fillRect(-190, -46, 380, 92); c.fillStyle = '#000'; type(c, 'LITITZ, PA', 0, 5, 62, 800); c.restore();
    c.save(); c.translate(a * .9, b * .16); c.scale(.8, .8); c.rotate(.12); c.fillStyle = '#e01020'; c.beginPath(); c.moveTo(0, 82); c.bezierCurveTo(-135, -8, -88, -96, 0, -40); c.bezierCurveTo(88, -96, 135, -8, 0, 82); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); c.restore(); });
  put(new T.Mesh(new T.PlaneGeometry(w - .16, h - .16), new T.MeshStandardMaterial({ map: front, transparent: true, roughness: .6 })), 0, -h / 2, L + .008, lid);
  const inside = canvasTex(1600, 944, (c, a, b) => { c.fillStyle = '#fff'; c.fillRect(0, 0, a, b); c.fillStyle = '#000'; type(c, 'AURORA', a / 2, b * .5, 362); });
  const inner = put(new T.Mesh(new T.PlaneGeometry(w - .14, h - .14), pic({ map: inside, side: T.FrontSide })), 0, -h / 2, -.012, lid); inner.rotation.set(0, Math.PI, Math.PI);
  const latches = [-1.15, 1.15].map(x => { const g = put(new T.Group(), x, -h + .1, L + .03, lid); g.add(block(.44, .34, .05, metal)); const k = block(.3, .09, .06, chrome); k.position.z = .06; g.add(k); return k; });
  return { all, wall, shine,
    open(t) { lid.rotation.x = -t * 2.95; latches.forEach((k, i) => { k.rotation.z = clamp(t * 14) * (i ? 1 : -1) * Math.PI / 2; }); fire.intensity = 9 * clamp(t * 3); },
    live(now, on, dim = 1) { beams.forEach(b => { b.visible = dim > .3; b.children[0].material.opacity = .3 * dim; }); fire.intensity *= .8 + Math.sin(now / 47) * .12 + Math.sin(now / 131) * .14; beams.forEach((b, i) => { b.rotation.x = -.15; b.rotation.z = on ? Math.sin(now / 900 + i * 1.7) * .38 : 0; }); } };
}

// one long strip of film. Each frame is bent along whatever path it is given, every frame of animation
const ALONG = 20;
export function filmStrip(cells, aspect) {
  const all = new T.Group(), n = cells.length, IMG = .8, imgH = IMG / aspect, LEN = imgH + .055;   // sizes for a strip that is 1 wide
  const holes = Math.max(4, Math.round(LEN / .115));
  const base = canvasTex(512, Math.round(512 * LEN), (c, a, b) => {
    c.fillStyle = '#2b2b30'; c.fillRect(0, 0, a, b); c.globalCompositeOperation = 'destination-out'; const k = b / holes;
    for (const x of [.026, .92]) for (let i = 0; i < holes; i++) { c.beginPath(); c.roundRect(a * x, i * k + k * .24, a * .054, k * .52, 6); c.fill(); }
    c.fillRect(a * .1 + 2, (b - a * imgH) / 2 + 2, a * IMG - 4, a * imgH - 4); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#c98a1c'; c.save(); c.translate(a * .0145, b * .5); c.rotate(-Math.PI / 2); c.font = '700 9px Outfit'; c.textAlign = 'center'; c.fillText('AURORA FILMS   LITITZ PA   2001', 0, 3); c.restore(); });
  const edge = new T.MeshPhysicalMaterial({ map: base, alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide, roughness: .3, clearcoat: .7, clearcoatRoughness: .15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 });
  // the film and its picture bend at exactly the same points, or they would cut into each other
  const strip = (us, vs, m) => {
    const g = new T.BufferGeometry(), uv = [], id = [], C = us.length, size = C * vs.length * 3; for (const v of vs) for (const u of us) uv.push(u, v);
    for (let i = 0; i < vs.length - 1; i++) for (let e = 0; e < C - 1; e++) { const a = i * C + e; id.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(size), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id); const q = new T.Mesh(g, m); q.frustumCulled = false; all.add(q); return q; };
  const inner = Array.from({ length: ALONG + 1 }, (_, i) => (i / ALONG - .5) * imgH), outer = [-LEN / 2, ...inner, LEN / 2], across = [-.5, -IMG / 2, IMG / 2, .5];
  const list = cells.map(c => { const show = Math.min(1, aspect / (16 / 9)), a = clamp((c.focus ?? .5) - show / 2, 0, 1 - show); return { edge: strip(across.map(k => k + .5), outer.map(q => q / LEN + .5), edge), pic: strip([a, a + show], inner.map(q => q / imgH + .5), c.mat = pic({ map: c.poster, vertexColors: true })), c }; });
  const p = V3(), x = V3(), nn = V3();
  const lay = (m, path, mid, wide, ss, ks) => { const a = m.geometry.attributes.position, b = m.geometry.attributes.normal, col = m.geometry.attributes.color; let j = 0; for (const s of ss) { path(mid + s * wide, p, x, nn); const l = Math.pow(clamp(Math.abs(nn.z)), 1.6); for (const k of ks) { a.setXYZ(j, p.x + x.x * k * wide, p.y + x.y * k * wide, p.z + x.z * k * wide); b.setXYZ(j, nn.x, nn.y, nn.z); col.setXYZ(j++, l, l, l); } } a.needsUpdate = b.needsUpdate = col.needsUpdate = true; };
  // at = which picture is in the middle, wide = width of the strip. path(s) runs upwards, with 0 in the middle
  return { all, LEN, list, lay(at, wide, path, reach) { list.forEach((q, i) => { const mid = (at - i) * LEN * wide, half = LEN * wide / 2, on = Math.abs(mid) - half < reach; q.on = on; q.edge.visible = q.pic.visible = on; if (!on) return; lay(q.edge, path, mid, wide, outer, across); lay(q.pic, path, mid, wide, inner, [-IMG / 2, IMG / 2]); }); } };
}
// straight in the middle, rolling away over the top and bottom like it runs on wheels
export const rolled = (flat, R) => (s, p, x, n) => { const l = Math.abs(s), d = Math.sign(s) || 1; if (l < flat) { p.set(0, s, 0); n.set(0, 0, 1); } else { const a = Math.min((l - flat) / R, 2.4); p.set(0, d * (flat + R * Math.sin(a)), -R * (1 - Math.cos(a))); n.set(0, d * Math.sin(a), Math.cos(a)); } x.set(1, 0, 0); };
// in front of one row of letters, behind the next
export const woven = (pitch, sway, deep, ph = 0) => (s, p, x, n) => { const y = s * .9, k = y / pitch * Math.PI; p.set(Math.sin(k * .5) * sway, y, Math.cos(k + ph) * deep); const t = V3(Math.cos(k * .5) * sway * .5 * Math.PI / pitch, 1, -Math.sin(k + ph) * deep * Math.PI / pitch).normalize(), w = Math.sin(k * .5 + 1.2) * .5; x.set(Math.cos(w), 0, Math.sin(w)); x.addScaledVector(t, -x.dot(t)).normalize(); n.crossVectors(x, t); };
export const blend = (a, b, t) => { const p = V3(), x = V3(), n = V3(); return (s, P, X, N) => { a(s, P, X, N); if (!t) return; b(s, p, x, n); P.lerp(p, t); X.lerp(x, t).normalize(); N.lerp(n, t).normalize(); }; };

export function letters(glyphs, rows, width, gap = 0) {
  const all = new T.Group(), m = new T.MeshPhysicalMaterial({ color: 0x060606, roughness: .35, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: .7 });
  const shapes = ch => { const out = [], holes = []; let s; const xy = []; for (const [k, ...a] of glyphs[ch].d) { if (k === 'moveTo') { s = new T.Shape(); s.moveTo(a[0], a[1]); xy[0] = a[0]; xy[1] = a[1]; } else if (k === 'lineTo') s.lineTo(a[0], a[1]); else if (k === 'qCurveTo') { for (let i = 0; i < a.length - 2; i += 2) { const last = i + 4 >= a.length, ex = last ? a[a.length - 2] : (a[i] + a[i + 2]) / 2, ey = last ? a[a.length - 1] : (a[i + 1] + a[i + 3]) / 2; s.quadraticCurveTo(a[i], a[i + 1], ex, ey); } } else { const area = T.ShapeUtils.area(s.getPoints(8)); (area < 0 ? out : holes).push(s); } }
    for (const h of holes) { const c = h.getPoints(4)[0]; (out.find(o => { const b = new T.Box2().setFromPoints(o.getPoints(6)); return b.containsPoint(c); }) ?? out[0]).holes.push(h); } return out; };
  const list = []; const size = width / Math.max(...rows.map(r => [...r].reduce((t, c) => t + glyphs[c].w + gap, -gap))), pitch = size * .8;
  rows.forEach((r, j) => { let x = -[...r].reduce((t, c) => t + glyphs[c].w + gap, -gap) / 2; for (const ch of r) { const g = new T.ExtrudeGeometry(shapes(ch), { depth: .12, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 14 }); g.translate(0, -.356, -.06); const q = new T.Mesh(g, m); q.scale.setScalar(size); q.position.set(x * size, ((rows.length - 1) / 2 - j) * pitch, 0); q.home = q.position.clone(); q.row = j; all.add(q); list.push(q); x += glyphs[ch].w + gap; } });
  return { all, list, pitch, size };
}
export { T, srgb, V3 };
