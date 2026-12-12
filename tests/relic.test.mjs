// 拾句 · 0.24 从古书、旧信、碑、瓷器上借来的那一批
//
// 钉住：🔒 这一批只进 v ≥ 4 的盒子，0.23.0 的盒子（v=3）一张不变；清单只往后加，前头的位置钉死；
// 双行夹注一个字不丢、大字就是主角；抬头里每个「你」都在一列的顶上、而且比别的列高；
// 字环顺着钟走、至少七个字；贴画、泪痕认得出来，贴画的图不在包里；闲章先搁置，面板上添不到。

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bootShiju } from './boot.mjs';
import { makeGauge } from './gauge.mjs';
import { FIXTURES } from './plan-fixtures.mjs';
import { oldDigest } from './gen-golden-blind.mjs';

const { S } = bootShiju();
const SHORT = '我把灯留着，等雪停。你若回来，不必敲门。';
const MID = '灯下翻旧账，纸页有些返潮。有人说：「字要一笔一笔写，路要一步一步走。」窗外的雨停了又下，下了又停。我想记住的，不过是你推门进来时，肩上那一点没化的雪。';
const YOU = '你来的时候，雨刚停。我没有说话，你也没有。后来想起来，那天的茶是你倒的。';
const st = (text, bl) => ({ ...FIXTURES[0].st, title: '', text, spans: [], titleSpans: [], source: '', date: '', headText: '', showHeader: false, showSource: false, showDate: false, blind: bl });
const plan = (text, bl) => S.planPages(st(text, bl), makeGauge);
const NEW_COMPS = ['warichu', 'taitou', 'halo'], NEW_LOOKS = ['rubbing', 'kintsugi', 'damp', 'window'];

test('🔒 0.23.0 的盒子（v=3）一张都不变', () => {
  const gold = JSON.parse(fs.readFileSync(new URL('./golden-blind-v3.json', import.meta.url), 'utf8')), now = oldDigest(S, [3]), bad = [];
  assert.equal(gold.from, '0.23.0'); assert.equal(Object.keys(gold.plans).length, 250);
  for (const k of Object.keys(gold.plans)) if (gold.plans[k] !== now[k]) bad.push(k);
  assert.deepEqual(bad, [], `有 ${bad.length} 张 v3 的盒子变了样：${bad.slice(0, 8).join('、')}`);
});

test('🔒 清单只往后加：0.23.0 那时候的方案、气氛、质感，位置一个没动', () => {
  const comps = ['image', 'youme', 'refrain', 'underlay', 'stagger', 'canon', 'breath', 'fade', 'ear', 'drift', 'blank', 'void', 'grow', 'cross', 'ma', 'tate', 'axis', 'turn', 'block', 'vblock', 'pack', 'steps', 'rain', 'field', 'path', 'inline', 'swiss', 'pillar', 'skyline', 'ramp', 'contour', 'overprint', 'cut', 'shutter', 'melt', 'slit', 'micro', 'giant', 'grainy', 'shift', 'half', 'mosaic', 'banner', 'full', 'stars', 'column', 'panel', 'chorus', 'depth', 'wave', 'fall', 'water', 'shape', 'board', 'quote', 'tilt', 'frame', 'stretch', 'recede', 'folio', 'hung', 'tiers', 'theme', 'voices', 'center', 'initial', 'cascade', 'develop', 'steps2', 'aside', 'silence', 'ledger', 'swell', 'strophe', 'chirashi', 'hana', 'primary', 'module', 'dense', 'spread', 'billow', 'quad', 'serial', 'bookpage', 'entry', 'notes', 'postcard', 'poembook'];
  const looks = ['first', 'mist', 'afterglow', 'watercolor', 'swirl', 'over', 'night', 'lamp', 'darkroom', 'neon', 'dive', 'paper', 'press', 'film', 'long', 'vanish', 'glass', 'sandblast', 'gradient', 'pearl', 'cover', 'signal', 'negative', 'subtitle', 'flat', 'bokashi', 'benday', 'letter', 'emboss', 'blueprint', 'carbon'];
  const posts = ['oil', 'matte', 'swirl', 'gauss', 'defocus', 'reeded', 'multiply', 'soft', 'halation', 'bokeh', 'pearl', 'spark', 'retro', 'film', 'vhs', 'lowq', 'pixel', 'negate', 'subtitle', 'showthrough', 'deboss', 'cyano', 'fold', 'sunfade', 'carbon'];
  assert.deepEqual(S.BLIND_COMPS.slice(0, comps.length).map(c => c.id), comps);
  assert.deepEqual(S.BLIND_LOOKS.slice(0, looks.length).map(k => k.id), looks);
  assert.deepEqual(S.B_POST_ORDER.slice(0, posts.length), posts);
  assert.deepEqual(S.BLIND_COMPS.slice(comps.length).map(c => c.id), NEW_COMPS);
  assert.deepEqual(S.BLIND_LOOKS.slice(looks.length).map(k => k.id), NEW_LOOKS);
  for (const c of S.BLIND_COMPS.slice(comps.length)) assert.equal(c.since, 4, c.id);
  for (const k of S.BLIND_LOOKS.slice(looks.length)) assert.equal(k.since, 4, k.id);
});

test('老盒子掷不到新的；新盒子里三种方案、四种气氛都掷得到', () => {
  const seen = { comp: new Set(), look: new Set() };
  for (const text of [SHORT, MID, YOU]) for (let i = 0; i < 500; i++) {
    for (const v of [0, 2, 3]) { const p = plan(text, { seed: i * 23 + 5, ...(v ? { v } : {}) }); if (!p.blind) continue; assert.ok(!NEW_COMPS.includes(p.blind.comp) && !NEW_LOOKS.includes(p.blind.look.id), `v${v} 种子 ${i * 23 + 5} 掷到了 ${p.blind.comp}／${p.blind.look.id}`); }
    const p = plan(text, { v: 4, seed: i * 23 + 5 }); if (p.blind) { seen.comp.add(p.blind.comp); seen.look.add(p.blind.look.id); }
  }
  for (const id of NEW_COMPS) assert.ok(seen.comp.has(id), `新盒子掷不到方案 ${id}`);
  for (const id of NEW_LOOKS) assert.ok(seen.look.has(id), `新盒子掷不到气氛 ${id}`);
});

test('双行夹注：大字就是主角那一句，小字正好是大字的一半，一个字不丢', () => {
  let seen = 0;
  for (let i = 0; i < 80; i++) {
    const p = plan(MID, { v: 4, seed: i * 31 + 2, comp: 'warichu' }); if (!p.blind || p.blind.comp !== 'warichu') continue; seen++;
    const B = p.blind.B, gs = B.layers.filter(l => l.role === 'hero' && l.read).flatMap(l => l.ops.filter(o => o.k === 'g' && o.at !== undefined));
    const big = Math.max(...gs.map(o => o.s)), bigs = gs.filter(o => o.s === big), smalls = gs.filter(o => o.s !== big);
    assert.deepEqual(bigs.map(o => o.at).sort((a, b) => a - b), B.hero.units.map(u => u.at).sort((a, b) => a - b), '大字不是主角那一句');
    for (const o of smalls) assert.ok(Math.abs(o.s - big / 2) < .01, `小字 ${o.s} 不是大字 ${big} 的一半`);
    const have = new Set(gs.map(o => o.at)); for (const u of B.core) assert.ok(have.has(u.at), `丢了「${u.t}」`);
  }
  assert.ok(seen >= 20, `夹注只排出来 ${seen} 回`);
});

test('抬头：每个「你」都在一列的顶上，比不抬头的列高出一个字；从右往左、从上往下读就是原文', () => {
  let seen = 0;
  for (const text of [YOU, SHORT]) for (let i = 0; i < 80; i++) {
    const p = plan(text, { v: 4, seed: i * 37 + 3, comp: 'taitou' }); if (!p.blind || p.blind.comp !== 'taitou') continue; seen++;
    const gs = p.blind.B.layers.filter(l => l.role === 'hero' && l.read).flatMap(l => l.ops.filter(o => o.k === 'g' && o.at !== undefined)), s = gs[0].s;
    const cols = new Map(); for (const o of gs){ const k = Math.round(o.x); if (!cols.has(k)) cols.set(k, []); cols.get(k).push(o); }
    const order = [...cols.keys()].sort((a, b) => b - a).flatMap(k => cols.get(k).sort((a, b) => a.y - b.y)).map(o => o.at);
    assert.deepEqual(order, order.slice().sort((a, b) => a - b), '读的顺序乱了');
    const tops = [...cols.values()].map(c => c.sort((a, b) => a.y - b.y)[0]), up = tops.filter(o => S.B_YOU.includes(o.t)), flat = tops.filter(o => !S.B_YOU.includes(o.t));
    for (const o of gs) if (S.B_YOU.includes(o.t)) assert.ok(tops.includes(o), `「${o.t}」没另起一列`);
    if (up.length && flat.length) assert.ok(Math.min(...flat.map(o => o.y)) - Math.max(...up.map(o => o.y)) > s * .9, '「你」那一列没有高出一个字');
  }
  assert.ok(seen >= 30, `抬头只排出来 ${seen} 回`);
});

test('字环：至少七个字，顺着钟走，一个字不丢', () => {
  let seen = 0;
  for (const text of [SHORT, '风不过来，她就过去迎。']) for (let i = 0; i < 80; i++) {
    const p = plan(text, { v: 4, seed: i * 41 + 7, comp: 'halo' }); if (!p.blind || p.blind.comp !== 'halo') continue; seen++;
    const B = p.blind.B, gs = B.layers.filter(l => l.role === 'hero' && l.read).flatMap(l => l.ops.filter(o => o.k === 'g' && o.at !== undefined)).sort((a, b) => a.at - b.at);
    assert.ok(gs.length >= 7); assert.equal(gs.length, B.core.length, '环上的字数不等于全文');
    const cx = gs.reduce((a, o) => a + o.x, 0) / gs.length, cy = gs.reduce((a, o) => a + o.y, 0) / gs.length;
    // 从顶上起，角度一路往大里走（顺时针），总共不到一整圈
    const ang = gs.map(o => (Math.atan2(o.y - cy, o.x - cx) + Math.PI / 2 + Math.PI * 4) % (Math.PI * 2));
    for (let k = 1; k < ang.length; k++) assert.ok(ang[k] > ang[k - 1], `第 ${k} 个字没顺着钟走`);
  }
  assert.ok(seen >= 30, `字环只排出来 ${seen} 回`);
});

test('贴画、泪痕：认得出来；贴画的图不在包里；闲章先搁置', () => {
  const pal = plan(SHORT, { v: 4, seed: 1 }).blind.pal;
  for (const id of ['seal', 'sticker', 'tear', 'rubbing', 'kintsugi', 'window']) assert.equal(typeof (S.BLIND_ITEMS[id] || S.BLIND_POST[id]), 'function', id);
  assert.ok(S.B_SHAPES.pane.includes('tear'));
  // 闲章先搁置（样子还没定）：画法留着，但哪一堆里都没有它，面板上添不到
  assert.ok(!Object.values(S.B_SHAPES).flat().includes('seal'), '闲章不该出现在面板的单子里');
  const seal = S.blindNewItem('seal', 7, pal, 1080, 1350), stick = S.blindNewItem('sticker', 7, pal, 1080, 1350), tear = S.blindNewItem('tear', 7, pal, 1080, 1350);
  assert.equal(seal.txt, '印'); assert.equal(seal.feel, 'zhu'); assert.ok(seal.front && stick.front && tear.front);
  assert.equal(S.DEF.mySticks.length, 0, '默认一张图都不带');
  assert.equal(S.stickImg('没有这张'), null);
  // 成品里不许混进图片数据：贴画只是个入口
  const built = fs.readFileSync(new URL('../shiju.user.js', import.meta.url), 'utf8');
  assert.ok(!/data:image\/(png|webp|gif);base64,[A-Za-z0-9+/]{200}/.test(built), '成品里有内嵌的图');
});
