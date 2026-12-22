// What RUNO Halum shows: your side, goats still to come, goats eaten, moves left
import { SIDE } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), SN = { tiger: 'বাঘ', goat: 'ছাগল' };
export default {
  tapRolls: false,
  badge: (G, p) => G.sideOf(p) === 'tiger' ? bn(G.eaten) : bn(G.goatsOn() + G.toPlace),
  made: (G, p) => G.sideOf(p) === 'tiger',
  color: (G, p) => SIDE[G.sideOf(p)],
  status(G, p, me, on) { const s = SN[G.sideOf(p)]; if (G.over) return s; return on ? (G.side === 'goat' && G.toPlace ? 'ছাগল বসাচ্ছে' : 'চাল দিচ্ছে') : s; },
  score(G, name, me) {
    const s = G.sideOf(me), left = Math.max(0, G.limit - G.plies);
    let h = `<b>তুমি ${SN[s]}</b> · খাওয়া ছাগল ${bn(G.eaten)}/${bn(G.need)}<br>খোঁয়াড়ে ${bn(G.toPlace)}টা ছাগল · আর ${bn(left)} চাল`;
    if (!G.over && G.turn === me) h += s === 'goat' ? (G.toPlace ? '<br>জ্বলজ্বলে বিন্দুতে ছাগল বসাও' : '<br>একটা ছাগল ছুঁয়ে পাশের ফাঁকা বিন্দুতে নাও') : '<br>বাঘ ছুঁয়ে চালো, ছাগলের ওপর দিয়ে লাফালে খাওয়া';
    return h;
  },
  buttons: () => [],
  botWait: () => 700,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (res.eat != null) { sfx.boom(); ctx.burst('হালুম!', '#ffb13a'); ctx.say(p, 'একটা ছাগল খেলাম!', 'joy'); ctx.act(p, 'joy', 1); }
    else if (res.trap) { sfx.uno(); ctx.burst('বাঘ বন্দি!', '#bff0a8'); ctx.act(p, 'joy', 1.5); }
    else sfx.play();
    await ctx.sleep(150);
  },
  end(G) {
    const why = { eat: `বাঘ ${bn(G.eaten)}টা ছাগল খেয়ে ফেলেছে`, trap: 'কোনো বাঘ আর নড়তে পারে না', time: 'ছাগলরা শেষ পর্যন্ত টিকে গেছে', stuck: 'ছাগলের আর কোনো চাল নেই' }[G.why];
    const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) ? 1 : 0) - (G.winners.includes(a) ? 1 : 0)).map(p => [p, G.winners.includes(p) ? 'জয়ী' : 'হার', SN[G.sideOf(p)] + (G.sideOf(p) === 'tiger' ? ` · ${bn(G.made[p])}টা খেয়েছে` : '')]);
    return { title: G.won === 'tiger' ? 'বাঘের জয়!' : 'ছাগলের জয়!', rows, goal: why };
  },
};
