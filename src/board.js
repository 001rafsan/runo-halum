// The Halum board on the table: a 5 x 5 grid of points with diagonals, tigers and goats standing on the points,
// the goats still to come in a pen on the right, the eaten ones on the left. Tap a piece, then a glowing point.
import { THREE, PI, V, INK, ink, lights, slab, piece, clock, hop, pulse, boardRoot, ground, inkText, canvas } from './kit3d.js';
import { toTexture } from './cards.js';
import { N, PTS, ADJ } from './engine.js';
import { L } from './scene.js';

export const SIDE = { tiger: '#f28a1c', goat: '#f5f1e6' };
const SP = 1.02, W = 6.9, D = 5.3, X0 = -.35; // the grid sits left of centre: the goat pen is on the right
const pt = i => V(X0 + (i % N - 2) * SP, .13, (Math.floor(i / N) - 2) * SP);
function paint(g, w, h) {
  const k = w / W, P = (x, z) => [(x + W / 2) * k, (z + D / 2) * k];
  const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, '#d9b071'); grad.addColorStop(1, '#c4934f'); g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(90,50,15,.14)'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(0, i * h / 30); g.bezierCurveTo(w * .3, i * h / 30 + 9, w * .6, i * h / 30 - 9, w, i * h / 30); g.stroke(); }
  const [ax, az] = P(X0 - 2 * SP - .35, -2 * SP - .35); g.fillStyle = 'rgba(255,240,205,.35)'; g.fillRect(ax, az, (4 * SP + .7) * k, (4 * SP + .7) * k);
  g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round';
  for (let i = 0; i < PTS; i++) for (const j of ADJ[i]) if (j > i) { const a = pt(i), b = pt(j); g.beginPath(); g.moveTo(...P(a.x, a.z)); g.lineTo(...P(b.x, b.z)); g.stroke(); }
  for (let i = 0; i < PTS; i++) { const a = pt(i), [x, y] = P(a.x, a.z); g.beginPath(); g.arc(x, y, 16, 0, 7); g.fillStyle = '#fff4dc'; g.fill(); g.lineWidth = 6; g.stroke(); }
  const pen = P(2.75, 0); g.fillStyle = 'rgba(60,140,60,.35)'; g.beginPath(); g.roundRect(pen[0] - .62 * k, pen[1] - 2.3 * k, 1.24 * k, 4.6 * k, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(...P(X0 - 2 * SP - .62, 0)); g.rotate(-PI / 2); inkText(g, 'HALUM', 0, 0, 58, '#ffcf6a'); g.restore();
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
}
function tigerFace() {
  const [k, g] = canvas(256); g.fillStyle = '#f28a1c'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = INK; for (const [x, y, r] of [[40, 128, 0], [216, 128, PI], [128, 30, PI / 2]]) { g.save(); g.translate(x, y); g.rotate(r); for (const d of [-34, 0, 34]) { g.beginPath(); g.moveTo(-18, d - 9); g.lineTo(40, d); g.lineTo(-18, d + 9); g.fill(); } g.restore(); }
  g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(128, 168, 60, 42, 0, 0, 7); g.fill();
  for (const x of [92, 164]) { g.fillStyle = '#ffe14a'; g.beginPath(); g.ellipse(x, 112, 19, 15, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(x, 112, 6, 13, 0, 0, 7); g.fill(); }
  g.fillStyle = '#d4142f'; g.beginPath(); g.moveTo(112, 150); g.lineTo(144, 150); g.lineTo(128, 168); g.fill();
  return toTexture(k);
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock(); slab(root, W, D, paint, { edge: '#4a2c12' });
  const face = tigerFace(), tigers = [], goats = [];
  for (let i = 0; i < 4; i++) { const o = piece(SIDE.tiger, 'cyl', { scale: 1.25 }), top = new THREE.Mesh(new THREE.CircleGeometry(.13, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: face })); top.position.y = .362; top.rotation.y = PI; o.add(top); root.add(o); tigers.push(o); }
  for (let i = 0; i < 20; i++) { const o = piece(SIDE.goat, 'pawn', { scale: .78 }); root.add(o); goats.push(o); }
  const marks = [...Array(PTS).keys()].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(.12, .2, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff36a', transparent: true, opacity: .9, depthWrite: false })); m.position.copy(pt(i)).setY(.15); m.visible = false; root.add(m); return m; });
  const penAt = k => V(2.48 + (k % 2) * .52, .13, -1.85 + Math.floor(k / 2) * .41), deadAt = k => V(X0 - 2 * SP - 1.05 + (k % 2) * -.0, .13, -1.9 + k * .42);
  let spot = new Map(), pen = [], dead = [], state = null, me = 0, on = false, sel = -1;
  function layout(G) {
    spot = new Map(); pen = []; dead = []; let t = 0, q = 0;
    for (let i = 0; i < PTS; i++) { if (G.board[i] === 2) { const o = tigers[t++]; o.visible = true; o.position.copy(pt(i)); spot.set(i, o); } else if (G.board[i] === 1) { const o = goats[q++]; o.visible = true; o.position.copy(pt(i)); spot.set(i, o); } }
    tigers.slice(t).forEach(o => { o.visible = false; });
    for (let k = 0; k < G.toPlace; k++) { const o = goats[q++]; o.visible = true; o.position.copy(penAt(k)); pen.push(o); }
    for (let k = 0; k < G.eaten; k++) { const o = goats[q++]; o.visible = true; o.position.copy(deadAt(k)); o.rotation.z = PI / 2; o.position.y = .2; dead.push(o); }
    goats.slice(q).forEach(o => { o.visible = false; }); goats.slice(0, q - G.eaten).forEach(o => { o.rotation.z = 0; });
  }
  const mine = G => !G.over && G.turn === me;
  const targets = (G, from) => G.moves().filter(m => m.t === 'place' || m.from === from).map(m => m.to);
  function glow() {
    const G = state; tigers.concat(goats).forEach(o => { o.userData.ring.visible = false; }); marks.forEach(m => { m.visible = false; });
    if (!G || !on || !mine(G)) return;
    if (G.side === 'goat' && G.toPlace > 0) { targets(G, -1).forEach(i => { marks[i].visible = true; }); return; }
    const from = new Set(G.moves().map(m => m.from)); from.forEach(i => { const o = spot.get(i); if (o) o.userData.ring.visible = i === sel || sel < 0; });
    if (sel >= 0) targets(G, sel).forEach(i => { marks[i].visible = true; });
  }
  function at(x, y) { const p = ground(camera, root, x, y, .14); if (!p) return -1; let best = -1, d = .42; for (let i = 0; i < PTS; i++) { const q = pt(i), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = i; } } return best; }
  function tap(G, i) {
    const ms = G.moves(); if (i < 0) return null;
    if (G.side === 'goat' && G.toPlace > 0) return ms.find(m => m.to === i) || null;
    if (sel >= 0) { const m = ms.find(m => m.from === sel && m.to === i); if (m) return m; }
    if (ms.some(m => m.from === i)) { sel = i; glow(); return 'sel'; }
    return null;
  }
  return {
    root,
    async sync(G, viewer, { instant = false, res, a } = {}) {
      me = viewer; sel = -1;
      if (!instant && res && state && (a?.t === 'place' || a?.t === 'move')) {
        if (res.t === 'place') { const o = pen.pop(); if (o) { await hop(C, o, pt(res.to), { h: .7, dur: .4 }); spot.set(res.to, o); } }
        else { const o = spot.get(res.from); spot.delete(res.from);
          if (o) { if (res.eat != null) { const v = spot.get(res.eat); spot.delete(res.eat); await hop(C, o, pt(res.to), { h: .9, dur: .45 }); if (v) { const to = deadAt(dead.length); dead.push(v); await C.tween(.35, e => { v.rotation.z = e * PI / 2; }); await hop(C, v, to.clone().setY(.2), { h: .8, dur: .4 }); } }
            else await hop(C, o, pt(res.to), { h: .25, dur: .3 }); spot.set(res.to, o); } }
      }
      state = G; layout(G); glow();
    },
    hilite(G, viewer, v) { me = viewer; state = G; on = v; if (!v) sel = -1; glow(); },
    pointer(type, { x, y, G, can, choose }) {
      if (!can || !on || !G || G.turn !== me) return type === 'move' ? '' : false;
      const i = at(x, y);
      if (type === 'move') { if (i < 0) return ''; const ms = G.moves(); return ms.some(m => m.to === i && (m.t === 'place' || m.from === sel) || m.from === i) ? 'pointer' : ''; }
      if (type !== 'down') return false;
      const r = tap(G, i); if (r && r !== 'sel') { sel = -1; choose(r); } return !!r;
    },
    screen(i) { const w = root.localToWorld(pt(i)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    update(dt, T) { root.scale.setScalar(L.tall ? .78 : 1); root.position.z = L.tall ? -.5 : .3; C.update(dt); pulse(tigers.concat(goats), T); const s = 1 + Math.sin(T * 6) * .12; marks.forEach(m => { if (m.visible) m.scale.set(s, 1, s); }); },
    clear() { on = false; sel = -1; glow(); },
  };
}
