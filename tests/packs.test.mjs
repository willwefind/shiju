// 拾句 · 素材包并存、删包，纯色纸
//
// 🔒 导新包不许把旧包顶掉（以前是整个替换，还不吭声）；同一包再导一次＝整包换新；
// 删一包只删那一包。早先导的（没记包名的）归成一包，照样能删。
// 纯色纸：纸的 id 就是颜色；配墨按这个颜色算。

import test from 'node:test';
import assert from 'node:assert/strict';
import { bootShiju } from './boot.mjs';

const img = 'data:image/webp;base64,z';
const pack = (id, name, keys, extra = {}) => JSON.stringify({ version: 1, id, name, sets: keys.map(k => ({ key: k, cn: k, mean: [200, 200, 200], portrait: img, ...extra })) });

test('两包并存；同一包再导一次整包换新；撞了 key 的让给新的', async () => {
  const { S } = bootShiju();
  await S.installPack(pack('a', '甲', ['a1', 'a2', 'x']), { warm: false });
  await S.installPack(pack('b', '乙', ['b1']), { warm: false });
  assert.deepEqual(S.packs().map(s => s.key), ['a1', 'a2', 'x', 'b1']);
  assert.ok(S.installPack.persisted);
  // 甲出了新版：少了 a2，多了 a3 —— 旧的甲整包拿掉
  await S.installPack(pack('a', '甲 v2', ['a1', 'a3']), { warm: false });
  assert.deepEqual(S.packs().map(s => s.key).sort(), ['a1', 'a3', 'b1']);
  // 丙里有一套也叫 b1：让给丙
  await S.installPack(pack('c', '丙', ['b1', 'c1']), { warm: false });
  const gs = S.packGroups();
  assert.deepEqual(gs.map(g => [g.id, g.name, g.sets.map(s => s.key)]), [['a', '甲 v2', ['a1', 'a3']], ['c', '丙', ['b1', 'c1']]]);
});

test('删一包只删那一包，存下来的也跟着变', async () => {
  const { S } = bootShiju();
  await S.installPack(pack('a', '甲', ['a1']), { warm: false });
  await S.installPack(pack('b', '乙', ['b1', 'b2']), { warm: false });
  assert.equal(await S.removePack('b'), 2);
  assert.deepEqual(S.packs().map(s => s.key), ['a1']);
  // 重新起一遍（换一页）还是只有甲
  const again = bootShiju({ storage: { packs: S.packGroups()[0].sets } }).S;
  assert.deepEqual(again.packs().map(s => s.key), ['a1']);
});

test('早先导的包（没记包名）归成一包，新包导进来它还在', async () => {
  const old = [{ key: 'soft01', cn: '象牙', mean: [250, 248, 240], portrait: img, landscape: img }];
  const { S } = bootShiju({ storage: { packs: old } });
  await S.installPack(pack('sol', '第二包', ['sol-1']), { warm: false });
  const gs = S.packGroups();
  assert.deepEqual(gs.map(g => [g.id, g.sets.map(s => s.key)]), [['', ['soft01']], ['sol', ['sol-1']]]);
  assert.equal(await S.removePack(''), 1);
  assert.deepEqual(S.packs().map(s => s.key), ['sol-1']);
});

test('只给竖版、写着 turn 的：横版拿竖版转 90°；没写 turn 的照旧顶上', async () => {
  const { S } = bootShiju();
  await S.installPack(pack('t', '转', ['t1'], { turn: 'landscape' }), { warm: false });
  await S.installPack(pack('n', '不转', ['n1']), { warm: false });
  const L = S.packImg('t1', 'landscape'), P = S.packImg('t1', 'portrait'), N = S.packImg('n1', 'landscape');
  assert.equal(L._turn, true);            // 测试里的图桩不留 src，只看转不转
  assert.ok(!P._turn); assert.ok(!N._turn);
  // 转着铺满：转过去以后宽高对调，铺满整张
  const calls = [], ctx = { save(){}, restore(){}, translate(x, y){ calls.push(['t', x, y]); }, rotate(a){ calls.push(['r', a]); }, drawImage(_, x, y, w, h){ calls.push(['d', x, y, w, h]); } };
  assert.ok(S.drawCover(ctx, { _turn: true, naturalWidth: 100, naturalHeight: 125 }, 250, 200));
  const d = calls.find(c => c[0] === 'd'), [, , , w, h] = d;
  assert.ok(Math.abs(calls[1][1] - Math.PI / 2) < 1e-9);
  assert.ok(h >= 250 - 1e-9 && w >= 200 - 1e-9, `转过去要盖满 250×200，画的是 ${w}×${h}`);
});

test('纯色纸：id 就是颜色，代表色就是它，配墨跟着深浅走', () => {
  const { S } = bootShiju();
  assert.ok(S.isSolid('#1f2a40')); assert.ok(!S.isSolid('rice')); assert.ok(!S.isSolid('pk:#1f2a40'));
  assert.deepEqual(S.paperMean('#1f2a40'), [31, 42, 64]);
  assert.ok(S.contrast(S.hex2rgb(S.bestInk(S.paperMean('#1f2a40')).c), [31, 42, 64]) >= 4.5, '深底配浅墨');
  assert.ok(S.contrast(S.hex2rgb(S.bestInk(S.paperMean('#ffffff')).c), [255, 255, 255]) >= 4.5, '白底配深墨');
  for (const [c, k] of S.SOLID_PRESETS) assert.ok(S.isSolid(c), k);
});
