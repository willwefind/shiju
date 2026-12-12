// 拾句 · 打码
//
// 钉住的只有一件事，但它是这个功能的全部：🔒 打了码的字到不了画布。
// 不是「画出来再盖住」—— 排版之前就换成了占位符，后头谁也拿不到原字：
// 正文、标题、出处；盲盒里的大字、正文、垫底的淡字、内页、字幕，一处都不许漏。

import test from 'node:test';
import assert from 'node:assert/strict';
import { bootShiju } from './boot.mjs';
import { makeGauge } from './gauge.mjs';
import { FIXTURES } from './plan-fixtures.mjs';

const { S } = bootShiju();
const NAME = '阿蘅', ADDR = '桃花渡 柒号 丙', TEXT = '阿蘅把伞收了，站在檐下等。雪还没下到东边。阿蘅说：「扔完了。」住在 ' + ADDR + '，别告诉别人。';
const AT = TEXT.indexOf(ADDR), PHONE = { s: AT, e: AT + ADDR.length, mask: 1 };
const SECRET = /[阿蘅桃花渡柒号丙]/;      // 这几个字在原文里只出现在要盖的地方（不拿数字当暗号：日期、页码、章号里本来就有数字）
const st = (over = {}) => ({ ...FIXTURES[0].st, title: '阿蘅的雪', source: '阿蘅 · 旧信', text: TEXT, spans: [PHONE], titleSpans: [], maskNames: [NAME], blind: null, ...over });

test('maskView：一个换一个，长度和下标不动；没有要盖的就原样还回去', () => {
  const v = S.maskView(st());
  assert.equal(v.text.length, TEXT.length);
  assert.ok(!SECRET.test(v.text) && !SECRET.test(v.title) && !SECRET.test(v.source), v.text + ' / ' + v.title + ' / ' + v.source);
  assert.equal(v.text.slice(0, 2), S.MASK_CH + S.MASK_CH);
  assert.equal(v.text.slice(AT, AT + ADDR.length), S.MASK_CH.repeat(ADDR.length), '空格也盖：电话号码只盖数字的话，3-4-4 三段一露，一眼就是个手机号');
  assert.equal(v.text[2], '把');
  assert.ok(!v.spans.some(sp => sp.mask), '换过字以后，mask 这一项就不往下传了');
  assert.equal(S.maskView(v), v, '换过的不再换第二遍');
  const plain = st({ spans: [], maskNames: [] });
  assert.equal(S.maskView(plain), plain, '没有要盖的：同一个对象，后头一个像素不动');
  const en = S.maskView(st({ text: 'Dear ALICE, alice is here.', spans: [], maskNames: ['Alice'], title: '', source: '' }));
  assert.ok(!/alice/i.test(en.text), '英文名字不分大小写：' + en.text);
  const nl = S.maskView(st({ text: '第一行\n第二行', spans: [{ s: 0, e: 7, mask: 1 }], maskNames: [], title: '', source: '' }));
  assert.equal(nl.text, S.MASK_CH.repeat(3) + '\n' + S.MASK_CH.repeat(3), '换行留着：分段靠它');
});

test('🔒 排信纸：正文、标题、出处排出来的每一行里都没有原字', () => {
  for (const vertical of [false, true]) {
    const p = S.planPages(st({ vertical }), makeGauge), seen = [];
    for (const page of p.pages) for (const it of page) if (!it.gap) seen.push(it.text);
    for (const row of p.title.rows) seen.push(row.text);
    for (const k of ['srcLines', 'srcCols', 'headLines', 'headCols']) for (const ln of p.ch[k] || []) seen.push(ln);
    assert.ok(seen.length > 3);
    for (const t of seen) assert.ok(!SECRET.test(t), `${vertical ? '竖排' : '横排'}漏了：${t}`);
    assert.ok(seen.some(t => t.includes(S.MASK_CH)));
  }
});

test('🔒 拆盲盒：大字、正文、淡字、内页、字幕，一处都没有原字', () => {
  let n = 0, ops = 0;
  for (const v of [undefined, 2, 3]) for (let seed = 0; seed < 220; seed++) for (const text of [TEXT, TEXT + '\n\n' + TEXT.repeat(4)]) {
    if (text.length > 200 && seed % 5) continue;
    const src = st({ text, spans: text === TEXT ? [PHONE] : [], title: '', blind: { seed: seed * 31 + 7, ...(v ? { v } : {}) } });
    if (text !== TEXT) src.maskNames = [NAME, ADDR];
    const p = S.planPages(src, makeGauge); if (!p.blind) continue; n++;
    const b = p.blind, where = `种子 ${seed * 31 + 7} v${v || 0} ${b.comp}`;
    for (const l of b.B.layers) {
      for (const o of l.ops) { if (typeof o.t === 'string') { ops++; assert.ok(!SECRET.test(o.t), `${where}：${l.role} 层漏了「${o.t}」`); } }
      if (l.mask) for (const o of l.mask.ops || []) if (typeof o.t === 'string') assert.ok(!SECRET.test(o.t), `${where}：蒙版里漏了「${o.t}」`);
    }
    for (const it of b.B.items || []) assert.ok(!SECRET.test(JSON.stringify(it)), `${where}：物件里漏了`);
    if (b.B.hero) assert.ok(!SECRET.test(b.B.hero.t), `${where}：主角（字幕会念它）漏了「${b.B.hero.t}」`);
    if (b.inner) for (const page of b.inner.pages) for (const it of page) if (!it.gap) assert.ok(!SECRET.test(it.text), `${where}：内页漏了「${it.text}」`);
    if (b.innerSt) assert.ok(!SECRET.test(b.innerSt.text + b.innerSt.source), `${where}：内页的底稿里还有原字`);
  }
  assert.ok(n > 500 && ops > 5000, `只验了 ${n} 张、${ops} 件`);
});

test('打了码的字不当主角、不当巨字', () => {
  let all = 0, n = 0;
  for (let seed = 0; seed < 400; seed++) {
    const p = S.planPages(st({ title: '', blind: { v: 3, seed: seed * 13 + 1 } }), makeGauge); if (!p.blind) continue; n++;
    const h = p.blind.pin.hero && p.blind.pin.hero.t, w = p.blind.pin.word;
    if (h && [...h].every(c => c === S.MASK_CH)) all++;
    assert.ok(!w || !w.includes(S.MASK_CH), `种子 ${seed * 13 + 1}：巨字挑了个码`);
  }
  assert.ok(all < n * .03, `${all} / ${n} 张的主角是一整条码`);
});

test('盲盒里先钉住了主角再打码：主角还是那一句，不换脸', () => {
  const base = st({ title: '', spans: [], maskNames: [], blind: { v: 3, seed: 4242 } });
  const p0 = S.planPages(base, makeGauge), pin = p0.blind.pin;
  const pinned = { ...base, blind: { ...base.blind, comp: pin.comp, look: pin.look, hero: pin.hero, word: pin.word } };
  const p1 = S.planPages({ ...pinned, maskNames: [NAME] }, makeGauge);
  assert.equal(p1.blind.comp, p0.blind.comp);
  if (pin.hero) assert.equal(p1.blind.pin.hero.t.length, pin.hero.t.length, '主角还是原来那几个字的位置');
});

test('画：打了码的一截不走 fillText —— 画的是一块码，不是字', () => {
  const calls = [], noop = () => {};
  const ctx = { font: '46px serif', globalAlpha: 1, fillStyle: '#111', strokeStyle: '#111', lineWidth: 1, textBaseline: 'top',
    measureText: s => ({ width: [...s].length * 46, actualBoundingBoxAscent: 40 }), fillText: s => calls.push(s), strokeText: s => calls.push(s),
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop, stroke: noop,
    fillRect: noop, strokeRect: noop, createRadialGradient: () => ({ addColorStop: noop }) };
  const line = S.MASK_CH + S.MASK_CH + '说：好';
  S.drawRich(ctx, 0, 0, line, '#111', '#a50', 0, 0, null);
  assert.deepEqual(calls, ['说：好']);
  calls.length = 0;
  S.drawColumn(ctx, 0, 0, line, 46, '#111', '#a50', 0, 0, null);
  assert.ok(calls.length === 3 && !calls.includes(S.MASK_CH), calls.join('|'));
});
