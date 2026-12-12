// 拾句 · 2026-12-12 那一轮「读得对、读得清」的规矩（盒子的 v ≥ 3 才管）
//
// 钉住：拼板不乱字序；主角不挑半截话、巨字不挑虚词；字少的时候正文不缩着；
// 暗底上没有荧光黄绿，现调的颜色也过「不掷泥」；流式排法末行不剩孤字。
// 这些全是照着真出的图立的：下了又停 → 「下又了停」、两句话里「人的本子里」当了主角、
// 「不用」的「用」当了整张的巨字、黑底配一行荧光绿、长文末行只剩一个「换？」。

import test from 'node:test';
import assert from 'node:assert/strict';
import { bootShiju } from './boot.mjs';
import { makeGauge } from './gauge.mjs';
import { FIXTURES } from './plan-fixtures.mjs';
import fs from 'node:fs';
import { oldDigest } from './gen-golden-blind.mjs';

const { S } = bootShiju();
const ONE = '风不过来，她就过去迎。';
const TWO = '我不必把这些都记在我一个人的本子里。熄了灯，路还在脚下。';
const MID = '灯下翻旧账，纸页有些返潮。有人说：「字要一笔一笔写，路要一步一步走。」窗外的雨停了又下，下了又停。我想记住的，不过是你推门进来时，肩上那一点没化的雪。';
const LONG = '院子里的光是从东墙上下来的，先落在水缸沿上，再一点点挪到砖缝里。没有人催它，它也不急。\n\n早年这里种过一棵石榴，后来挪走了，地上留下一圈浅浅的印子。下雨的时候，那圈印子先湿。扫帚靠在门后，穗子磨秃了一半。\n\n猫从墙头走过，不看任何人。它有自己的路线，和节气一样准。傍晚时分，风把隔壁的饭香送过来，又把院子里的落叶送过去。你说，这算不算一种交换？';
// 她真用的场景：一句话，题头、出处、日期都不写
const st = (text, seed, bl = {}) => ({ ...FIXTURES[0].st, title: '', text, spans: [], titleSpans: [], source: '', date: '', headText: '',
  showHeader: false, showSource: false, showDate: false, blind: { v: 3, seed, ...bl } });
const plan = (...a) => S.planPages(st(...a), makeGauge);
const PUNCT = /^[\s，。、；：？！…—「」『』“”‘’（）,.;:?!]+$/;
const hueIn = (h, lo, hi) => { h = (h % 360 + 360) % 360; return h >= lo && h <= hi; };

test('拼板：从上往下、从左到右读，就是原文的顺序', () => {
  let seen = 0;
  for (const text of ['下了又停', '下雨的时候', '熄了灯，路还在脚下', ONE, TWO, MID]) for (let seed = 0; seed < 120; seed++) {
    const p = plan(text, seed * 13 + 5, { comp: 'mosaic' }); if (!p.blind || p.blind.comp !== 'mosaic') continue;
    for (const l of p.blind.B.layers) {
      const cells = l.ops.filter(o => o.k === 'g' && o.cell && o.at !== undefined); if (cells.length < 3) continue;
      const read = cells.slice().sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x).map(o => o.at);
      assert.deepEqual(read, read.slice().sort((a, b) => a - b), `「${text}」种子 ${seed * 13 + 5}：读出来是 ${cells.slice().sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x).map(o => o.t).join('')}`);
      seen++;
    }
  }
  assert.ok(seen >= 40, `拼板只排出来 ${seen} 回，不够验`);
});

test('主角不挑半截话；巨字不挑虚词', () => {
  const heroes = {}, words = {}; let n = 0;
  for (let seed = 0; seed < 500; seed++) {
    const p = plan(TWO, seed * 7 + 1); if (!p.blind) continue; n++;
    const h = p.blind.pin.hero && p.blind.pin.hero.t, w = p.blind.pin.word;
    if (h) heroes[h] = (heroes[h] || 0) + 1; if (w) words[w] = (words[w] || 0) + 1;
  }
  assert.ok(!heroes['人的本子里'], '「一个｜人的本子里」是半截话，不该当主角');
  assert.ok((heroes['本子里'] || 0) < n * .1, `「本子里」当了 ${heroes['本子里']} / ${n} 回主角`);
  assert.ok((heroes['熄了灯'] || 0) + (heroes['路还在脚下'] || 0) > n * .7, `整句当主角的太少：${JSON.stringify(heroes)}`);
  for (const w of ['不必', '这些', '一个']) assert.ok(!words[w], `「${w}」不该当巨字`);
});

test('字少的时候正文不缩着：四十个字以内，读的字不小于 30', () => {
  let n = 0;
  for (const text of [ONE, TWO, '我把灯留着，等雪停。你若回来，不必敲门。']) for (let seed = 0; seed < 250; seed++) {
    const p = plan(text, seed * 11 + 3); if (!p.blind) continue; n++;
    for (const l of p.blind.B.layers) {
      if (!(l.role === 'body' || l.body) || l.twin || l.tex) continue;
      for (const o of l.ops) if ((o.k === 'l' || o.k === 'v') && o.at !== undefined)
        assert.ok(o.s >= 30 - .01, `「${text.slice(0, 6)}…」种子 ${seed * 11 + 3} ${p.blind.comp}：正文只有 ${o.s}`);
    }
  }
  assert.ok(n > 600);
});

test('同一段短文，花样没有因为抬了字号就变少：至少还拆得出 15 种', () => {
  for (const text of [ONE, TWO]) {
    const comps = new Set();
    for (let seed = 0; seed < 300; seed++) { const p = plan(text, seed * 17 + 2); if (p.blind) comps.add(p.blind.comp); }
    assert.ok(comps.size >= 15, `「${text.slice(0, 6)}…」只拆出 ${comps.size} 种：${[...comps].join(' ')}`);
  }
});

test('暗底上没有荧光黄绿；现调的颜色也过「不掷泥」', () => {
  let tune = 0, night = 0;
  for (let seed = 0; seed < 2400; seed++) {
    const pal = plan(TWO, seed * 5 + 9).blind.pal; if (pal.paper) continue;
    if (pal.m === 'night') { night++; for (const k of ['a', 'b']) { const [L, C, h] = S.bLch(pal[k]); assert.ok(!(L >= .66 && C > .12 && hueIn(h, 95, 146)), `种子 ${seed * 5 + 9} ${pal.id}：暗底上的荧光黄绿 ${pal[k]}`); } }
    if (pal.id === 'tune') { tune++; assert.ok(S.bPalW(pal, true) > 0, `种子 ${seed * 5 + 9}：现调出了不该掷的底 ${pal.g}`); }
  }
  assert.ok(tune > 150 && night > 150, `现调 ${tune} 张、暗底 ${night} 张，不够验`);
});

test('疏密：末行不剩孤字', () => {
  let seen = 0;
  for (let seed = 0; seed < 160; seed++) {
    const p = plan(LONG, seed * 3 + 1, { comp: 'dense' }); if (!p.blind || p.blind.comp !== 'dense') continue;
    const l = p.blind.B.layers.find(q => q.role === 'hero' && q.read); if (!l) continue;
    const gs = l.ops.filter(o => o.k === 'g' && o.at !== undefined), lastY = Math.max(...gs.map(o => o.y)), last = gs.filter(o => o.y === lastY && !PUNCT.test(o.t));
    assert.ok(last.length >= 2, `种子 ${seed * 3 + 1}：末行只有「${last.map(o => o.t).join('')}」`);
    seen++;
  }
  assert.ok(seen >= 20, `疏密只排出来 ${seen} 回`);
});

test('🔒 老盒子一张都不变：没有 v、v=2 的盒子，跟 0.22.1 排出来的逐张相同', () => {
  // golden 是拿改之前的 main（0.22.1）生成的，见 gen-golden-blind.mjs。别人存下来的常用版式全是老盒子。
  const gold = JSON.parse(fs.readFileSync(new URL('./golden-blind-old.json', import.meta.url), 'utf8')).plans, now = oldDigest(S), bad = [];
  for (const k of Object.keys(gold)) if (gold[k] !== now[k]) bad.push(k);
  assert.equal(Object.keys(gold).length, 500);
  assert.deepEqual(bad, [], `有 ${bad.length} 张老盒子变了样：${bad.slice(0, 8).join('、')}`);
});
