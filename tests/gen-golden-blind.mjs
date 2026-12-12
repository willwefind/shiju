// 拾句 · 老盒子的 golden（盲盒，v < 3）
//
//   node tests/gen-golden-blind.mjs <0.22.1 的 shiju.user.js> old     → golden-blind-old.json（没有 v、v=2）
//   node tests/gen-golden-blind.mjs <0.23.0 的 shiju.user.js> v3      → golden-blind-v3.json（v=3）
//
// 这份 golden 是拿 0.22.1（2026-12-12 改 v3 之前的 main）生成的：老盒子 —— 没有 v 的、v=2 的 ——
// 每一颗种子排出来是什么样。🔒 别人存下来的「常用版式」都是老盒子，它们长什么样就得一直是什么样。
// 所以这份 golden **不该重跑**：v3 以后的规矩只许管 v ≥ 3 的盒子。测试红了，是新规矩漏到老盒子里去了。
// （断词用的是 Intl.Segmenter，换一版 Node / ICU 词典可能不一样；真因为这个红了再重跑，并且只许拿老版本的脚本重跑。）

import fs from 'node:fs';
import crypto from 'node:crypto';
import { bootShiju } from './boot.mjs';
import { makeGauge } from './gauge.mjs';
import { FIXTURES } from './plan-fixtures.mjs';

export const OLD_TEXTS = {
  one: '风不过来，她就过去迎。',
  two: '我不必把这些都记在我一个人的本子里。熄了灯，路还在脚下。',
  short: '我把灯留着，等雪停。你若回来，不必敲门。',
  mid: '灯下翻旧账，纸页有些返潮。有人说：「字要一笔一笔写，路要一步一步走。」窗外的雨停了又下，下了又停。我想记住的，不过是你推门进来时，肩上那一点没化的雪。',
  long: '院子里的光是从东墙上下来的，先落在水缸沿上，再一点点挪到砖缝里。没有人催它，它也不急。\n\n早年这里种过一棵石榴，后来挪走了，地上留下一圈浅浅的印子。下雨的时候，那圈印子先湿。扫帚靠在门后，穗子磨秃了一半。\n\n猫从墙头走过，不看任何人。它有自己的路线，和节气一样准。傍晚时分，风把隔壁的饭香送过来，又把院子里的落叶送过去。你说，这算不算一种交换？',
};
const round = v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
export function oldDigest(S, versions = [0, 2]) {
  const out = {};
  for (const [name, text] of Object.entries(OLD_TEXTS)) for (const v of versions) for (let i = 0; i < 50; i++) {
    const seed = i * 7919 + 11, p = S.planPages({ ...FIXTURES[0].st, title: '', text, spans: [], titleSpans: [], blind: { seed, ...(v ? { v } : {}) } }, makeGauge);
    const b = p.blind, body = !b ? 'none' : JSON.stringify([b.comp, b.look.id, b.pal.g, b.pal.i, b.pal.a, b.pal.b, b.fxNames, b.B.post, b.B.items.map(q => [q.id, q.x, q.y, q.r]),
      b.B.layers.map(l => [l.role, l.fx, l.ops.map(o => [o.k, o.t, round(o.x), round(o.y), round(o.s), o.c, round(o.a), o.cell && o.cell.map(round), round(o.r)])])]);
    out[`${name}/v${v}/${seed}`] = crypto.createHash('sha1').update(body).digest('hex').slice(0, 12);
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('gen-golden-blind.mjs')) {
  // 第三个参数写 v3：生成 v=3 那一批（要拿 0.23.0 的脚本），写进 golden-blind-v3.json ——
  // v=3 的盒子从 0.24 起也是老盒子了。🔒 必须写明要哪一批：不写就什么都不生成，免得顺手把另一份 golden 盖掉。
  const which = process.argv[3];
  if (which !== 'old' && which !== 'v3') { console.error('要写明生成哪一批：old（v0、v2，拿 0.22.1 的脚本）或 v3（拿 0.23.0 的脚本）'); process.exit(1); }
  const { S } = bootShiju(process.argv[2] ? { script: process.argv[2] } : {});
  const name = which === 'v3' ? 'golden-blind-v3.json' : 'golden-blind-old.json';
  const out = oldDigest(S, which === 'v3' ? [3] : [0, 2]), dst = new URL('./' + name, import.meta.url);
  fs.writeFileSync(dst, JSON.stringify({ from: S.SHIJU_VERSION, plans: out }, null, 1) + '\n');
  console.log(`写出 ${Object.keys(out).length} 张老盒子（${S.SHIJU_VERSION}）→ tests/${name}`);
}
