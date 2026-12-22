// RUNO Halum (হালুম): tigers against goats on a 5 x 5 grid of points. Pure rules: no screen, no network.
// The goats come in one at a time, then move; a tiger eats a goat by jumping over it to an empty point behind.
// Tigers win when they have eaten enough goats; goats win when no tiger can move, or when they last the whole game.
// 2 players (one tiger side, one goat side, drawn at random) or 4 in two teams (0 and 2 against 1 and 3).
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const N = 5, PTS = N * N;
const rc = i => [Math.floor(i / N), i % N], ix = (r, c) => r * N + c, ok = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const dirsAt = i => { const [r, c] = rc(i); return (r + c) % 2 ? DIRS.slice(0, 4) : DIRS; }; // diagonals only from the even points
export const ADJ = [...Array(PTS).keys()].map(i => { const [r, c] = rc(i); return dirsAt(i).filter(([a, b]) => ok(r + a, c + b)).map(([a, b]) => ix(r + a, c + b)); });
export const JUMP = [...Array(PTS).keys()].map(i => { const [r, c] = rc(i); return dirsAt(i).filter(([a, b]) => ok(r + 2 * a, c + 2 * b)).map(([a, b]) => [ix(r + a, c + b), ix(r + 2 * a, c + 2 * b)]); });
export const RULES = { classic: { tigers: [0, 4, 20, 24], goats: 20, eat: 5, plies: 160 }, quick: { tigers: [0, 4, 20, 24], goats: 18, eat: 3, plies: 90 } };

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2; const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'play',
      board: Array(PTS).fill(0), toPlace: R.goats, eaten: 0, need: R.eat, plies: 0, limit: R.plies, last: null,
      tigerTeam: rnd() < .5 ? 0 : 1, side: 'goat', next: [0, 0], made: Array(n).fill(0) });
    for (const t of R.tigers) this.board[t] = 2; // 2 = tiger, 1 = goat
    this.turn = this.seat('goat');
  }
  team(p) { return p % 2; }
  sideOf(p) { return this.team(p) === this.tigerTeam ? 'tiger' : 'goat'; }
  seat(side) { const t = side === 'tiger' ? this.tigerTeam : 1 - this.tigerTeam, m = [...Array(this.n).keys()].filter(p => p % 2 === t); return m[this.next[t] % m.length]; }
  goatsOn() { return this.board.filter(v => v === 1).length; }
  moves(side = this.side) {
    const B = this.board, out = [];
    if (side === 'goat') {
      if (this.toPlace > 0) { for (let i = 0; i < PTS; i++) if (!B[i]) out.push({ t: 'place', to: i }); return out; }
      for (let i = 0; i < PTS; i++) if (B[i] === 1) for (const j of ADJ[i]) if (!B[j]) out.push({ t: 'move', from: i, to: j });
      return out;
    }
    for (let i = 0; i < PTS; i++) if (B[i] === 2) {
      for (const j of ADJ[i]) if (!B[j]) out.push({ t: 'move', from: i, to: j });
      for (const [m, j] of JUMP[i]) if (B[m] === 1 && !B[j]) out.push({ t: 'move', from: i, to: j, eat: m });
    }
    return out;
  }
  find(a) { return this.moves().find(m => m.t === a.t && m.to === a.to && (a.t === 'place' || m.from === a.from)); }
  act(p, a) {
    if (this.over || p !== this.turn) return false; const m = this.find(a); if (!m) return false;
    const side = this.side, res = { side, ...m };
    if (m.t === 'place') { this.board[m.to] = 1; this.toPlace--; }
    else { this.board[m.to] = this.board[m.from]; this.board[m.from] = 0; if (m.eat != null) { this.board[m.eat] = 0; this.eaten++; this.made[p]++; res.eat = m.eat; } }
    this.plies++; this.next[this.team(p)]++; this.last = { p, ...res };
    if (this.eaten >= this.need) { this.finish('tiger', 'eat'); res.end = true; return res; }
    if (!this.moves('tiger').length) { this.finish('goat', 'trap'); res.end = true; res.trap = true; return res; }
    if (this.plies >= this.limit) { this.finish('goat', 'time'); res.end = true; return res; }
    this.side = side === 'goat' ? 'tiger' : 'goat';
    if (!this.moves().length) { this.finish(side, 'stuck'); res.end = true; return res; } // goats with no move lose the turn and the game
    this.turn = this.seat(this.side); this.round = 1 + Math.floor(this.plies / 2);
    if (side === 'tiger') res.threat = this.threats().length;
    return res;
  }
  threats() { return this.moves('tiger').filter(m => m.eat != null); }
  finish(side, why) {
    this.phase = 'over'; this.over = true; this.why = why; this.won = side;
    this.winners = [...Array(this.n).keys()].filter(p => this.sideOf(p) === side); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = side === 'tiger' ? 40 + this.eaten * 10 : 40 + this.goatsOn() * 4; this.prize = this.gained;
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// bots: tigers eat when they can and keep room to move; goats keep every goat covered and close in on the tigers
function after(g, m) { const h = Game.fromSnapshot(g.snapshot()); h.act(h.turn, m); return h; }
const tigerRoom = g => g.moves('tiger').length;
const nearGoats = g => { let n = 0; for (let i = 0; i < PTS; i++) if (g.board[i] === 1) n += ADJ[i].filter(j => g.board[j] === 1).length; return n; };
export function think(g, rnd = Math.random) {
  if (g.over) return null; const ms = g.moves(); if (!ms.length) return null;
  let best = ms[0], score = -Infinity;
  for (const m of ms) {
    const h = after(g, m); let v;
    if (g.side === 'tiger') {
      if (h.over) v = h.won === 'tiger' ? 1e6 : -1e6;
      else { const gm = h.moves('goat'); let worst = 0; // the goats' best answer: the fewest threats left for the next tiger turn
        v = (m.eat != null ? 200 : 0) + tigerRoom(h) * 3;
        const sample = gm.length > 30 ? gm.filter(() => rnd() < 30 / gm.length) : gm; let least = Infinity;
        for (const q of sample) { const k = after(h, q); if (k.over) { least = k.won === 'goat' ? -1 : least; continue; } least = Math.min(least, k.threats().length); }
        worst = least === Infinity ? 0 : least; v += worst * 60 - (least < 0 ? 500 : 0);
      }
    } else {
      if (h.over) v = h.won === 'goat' ? 1e6 : -1e6;
      else { let least = Infinity; // the tiger answers with its best move: eat if it can, else make the most threats
        for (const t of h.moves('tiger')) { const k = after(h, t); const w = k.over ? (k.won === 'tiger' ? -1e5 : 1e5) : -(t.eat != null ? 300 : 0) - k.threats().length * 90 - tigerRoom(k) * 5 + nearGoats(k) * 3; least = Math.min(least, w); }
        v = least === Infinity ? 1e5 : least; if (m.t === 'place') { const [r, c] = rc(m.to); v += (r === 0 || r === N - 1 || c === 0 || c === N - 1) ? 10 : 0; } }
    }
    v += rnd() * 4; if (v > score) { score = v; best = m; }
  }
  return best;
}
export function applyMove(g, p, a) { if (!a || (a.t !== 'place' && a.t !== 'move')) return false; return g.act(p, a); }
export function sanitize(m) { const t = String(m?.t || ''); if (t !== 'place' && t !== 'move') return null; const to = m.to | 0, from = m.from | 0; if (to < 0 || to >= PTS || from < 0 || from >= PTS) return null; return t === 'place' ? { t, to } : { t, from, to }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 900 + (res?.eat != null ? 900 : 0); }
export const GAME = { id: 'halum', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
