// ════════════════════════════════════════════════════════════════════
//  9. 版式盲盒 ⑦ 纸上的格式，和纸本身的样子
// ════════════════════════════════════════════════════════════════════
// 两样东西，都是 2026-12-06 willwefind 挑的：
//   修图六样 —— 纸背透字、压印、蓝晒、折痕、晒褪、复写纸：说的都是「这张纸经历过什么」
//   方案五种 —— 书页、词条、批注、明信片、诗集页：字住进一种认得出来的纸上格式里
// 尺子照旧是那一句：低声，反复，留空。格式只借它的骨架（页码、书眉、邮票框、地址线），
// 不编假内容 —— 没有注音就不写注音，没有词性就不标词性。
// 🔒 都只往各自的表后头加：序号是随机流的盐，插到中间，别人存的版式全变。

// ── 墨在哪 ──────────────────────────────────────────────────────────
// 每个点往「纸 → 墨」「纸 → 点睛」两条线上投影，投得远的就是墨。
// 只看跟纸色差多少的话，底上的弥散色块也会被当成墨 —— 压印的时候整块被抹平。
// 返回一张白色、透明度＝墨浓的小图（设备像素 × s）。
function bInkMask(cv, E, s = .5){
  const w = Math.max(2, Math.round(cv.width * s)), h = Math.max(2, Math.round(cv.height * s)), c = PLATFORM.canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data, g = hex2rgb(bToHex(E.pal.g)), axes = [E.pal.i, E.pal.a].map(c0 => { const q = hex2rgb(bToHex(c0)), v = [q[0] - g[0], q[1] - g[1], q[2] - g[2]], n = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]; return n > 400 ? { v, n } : null; }).filter(Boolean);
  for (let i = 0; i < d.length; i += 4){
    const p0 = d[i] - g[0], p1 = d[i + 1] - g[1], p2 = d[i + 2] - g[2]; let t = 0;
    for (const a of axes){ const k = (p0 * a.v[0] + p1 * a.v[1] + p2 * a.v[2]) / a.n; if (k > t) t = k; }
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(0, Math.min(1, (t - .12) / .55)) * 255;
  }
  x.putImageData(im, 0, 0); return c;
}
const bPaint = (c, col) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; return c; };
const bDup = c => { const o = PLATFORM.canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };

Object.assign(BLIND_POST, {
  // 纸背透字：背面的字左右反着、淡淡地透过来 —— 一张纸上两层字，重张叠句
  showthrough(cv, E){
    const b = bBlur(bInkMask(cv, E), bPx(2.4)); bPaint(b, E.dark ? '#ffffff' : bMix(E.pal.i, E.pal.g, .2));
    const dx = E.R(-.012, .012), dy = E.R(-.014, .014), a = E.dark ? E.R(.09, .14) : E.R(.12, .19);
    bFull(cv, (x, W, H) => { x.save(); x.translate(W * (1 + dx), H * dy); x.scale(-1, 1); x.globalAlpha = a; x.globalCompositeOperation = E.dark ? 'screen' : 'multiply'; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, W, H); x.restore(); });
    bFree(b);
  },
  // 压印：字不上墨，压进纸里。只剩一点墨，和压痕两边的光影（光从左上来）
  deboss(cv, E){
    const m = bInkMask(cv, E), d = Math.max(1, Math.round(1.7 * E.u * DPR * .5)), cut = (dx, dy) => { const c = bDup(m), x = c.getContext('2d'); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, dx, dy); x.globalCompositeOperation = 'source-over'; return c; };
    const fill = bPaint(bDup(m), bToHex(E.pal.g)), shade = bBlur(bPaint(cut(d, d), '#000000'), bPx(1.2)), lit = bBlur(bPaint(cut(-d, -d), '#ffffff'), bPx(1.2));
    // v3：纸上有小字的时候，墨多留一点、压痕的影子重一点 —— 压印是「不上墨」，不是「读不出来」
    const fine = E.v3 && Math.min(E.small, E.tiny || 999) < 72;
    bFull(cv, (x, W, H) => {
      x.imageSmoothingQuality = 'high';
      x.globalAlpha = fine ? (E.dark ? .62 : .66) : E.dark ? .8 : .84; x.drawImage(fill, 0, 0, W, H);
      x.globalCompositeOperation = 'multiply'; x.globalAlpha = fine ? (E.dark ? .85 : .66) : E.dark ? .75 : .5; x.drawImage(shade, 0, 0, W, H);
      x.globalCompositeOperation = 'screen'; x.globalAlpha = E.dark ? .22 : .75; x.drawImage(lit, 0, 0, W, H);
    });
    bFree(shade); bFree(lit);
  },
  // 蓝晒：普鲁士蓝的单色。纸见了光变蓝，被字挡住的地方留白；四边是刷药水时没刷匀的毛边
  cyano(cv, E){
    const deep = [16, 48, 107], pale = [241, 238, 228], flip = !E.dark;
    bPixels(cv, .5, im => { const d = im.data; for (let i = 0; i < d.length; i += 4){ const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255, b = Math.pow(flip ? l : 1 - l, 1.25); d[i] = pale[0] + (deep[0] - pale[0]) * b; d[i + 1] = pale[1] + (deep[1] - pale[1]) * b; d[i + 2] = pale[2] + (deep[2] - pale[2]) * b; } });
    // 毛边：在小图上算。四条边各有一道平滑起伏的深浅；左右两边是横着刷的，带几根刷子拖出来的细丝
    const { R, rnd } = E, w = Math.max(8, Math.round(cv.width / 4)), h = Math.max(8, Math.round(cv.height / 4)), m = PLATFORM.canvas(w, h), mx = m.getContext('2d'), im = mx.createImageData(w, h), d = im.data, base = Math.min(w, h) * R(.03, .05);
    const wave = len => { const ks = [1, 2.3, 5.1, 11.7].map(f => ({ f: f * R(.8, 1.25), p: R(0, 6.283), a: 1 / f })); return t => ks.reduce((v, k) => v + Math.sin(t / len * 18.85 * k.f + k.p) * k.a, 0) / 1.9; };
    const nT = wave(w), nB = wave(w), nL = wave(h), nR = wave(h), hairs = side => { const a = new Float32Array(h); for (let y = 0; y < h;){ if (rnd() < .07){ const v = R(.4, 2.2) * base, n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n && y < h; k++, y++) a[y] = v * (1 - k * .2); } else y++; } return a; }, hL = hairs(), hR = hairs();
    for (let y = 0; y < h; y++){
      const dl = base * (1 + .6 * nL(y)), dr = base * (1 + .6 * nR(y));
      for (let x = 0; x < w; x++){
        const dt = base * (1 + .6 * nT(x)), db = base * (1 + .6 * nB(x)), hair = Math.max(x < dl + hL[y] && x >= dl ? .55 : 0, w - 1 - x < dr + hR[y] && w - 1 - x >= dr ? .55 : 0);
        const inside = Math.min(y - dt, h - 1 - y - db, x - dl, w - 1 - x - dr), a = Math.max(hair, Math.min(1, Math.max(0, .5 - inside / 2.4))), i = (y * w + x) * 4;
        d[i] = 241; d[i + 1] = 238; d[i + 2] = 228; d[i + 3] = a * 255;
      }
    }
    mx.putImageData(im, 0, 0); const mb = bBlur(m, 1.4);
    bFull(cv, (x, W, H) => {
      x.imageSmoothingQuality = 'high'; x.drawImage(mb, 0, 0, W, H);
      x.globalAlpha = .3; x.globalCompositeOperation = 'soft-light'; x.fillStyle = bNoisePat(x); x.fillRect(0, 0, W, H);
    });
    bFree(mb);
  },
  // 折痕：三折过的信纸。不泛黄（那是「复古」），只有折缝和三块纸各自朝着不同方向的光
  fold(cv, E){
    const { R, maybe } = E, px = E.u * 2;
    bFull(cv, (x, W, H) => {
      const tall = H >= W, L = tall ? H : W, cuts = [L / 3 + R(-.01, .01) * L, L * 2 / 3 + R(-.01, .01) * L], at = [0, ...cuts, L], dark = E.dark;
      const band = (p0, p1, c0, c1) => { const g = tall ? x.createLinearGradient(0, p0, 0, p1) : x.createLinearGradient(p0, 0, p1, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; tall ? x.fillRect(0, p0, W, p1 - p0) : x.fillRect(p0, 0, p1 - p0, H); };
      // 三块纸：中间那块凹下去，两头的翘起来
      x.globalCompositeOperation = dark ? 'soft-light' : 'multiply';
      band(at[0], at[1], 'rgba(255,255,255,0)', dark ? 'rgba(0,0,0,.5)' : 'rgba(60,50,40,.07)');
      band(at[1], at[2], dark ? 'rgba(0,0,0,.35)' : 'rgba(60,50,40,.05)', 'rgba(255,255,255,0)');
      band(at[2], at[3], dark ? 'rgba(0,0,0,.25)' : 'rgba(60,50,40,.035)', dark ? 'rgba(0,0,0,.4)' : 'rgba(60,50,40,.06)');
      x.globalCompositeOperation = 'source-over';
      for (const p of cuts){
        band(p - 16 * px, p, 'rgba(0,0,0,0)', dark ? 'rgba(0,0,0,.22)' : 'rgba(40,30,20,.09)');
        band(p, p + 22 * px, dark ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.42)', 'rgba(255,255,255,0)');
        x.fillStyle = dark ? 'rgba(0,0,0,.35)' : 'rgba(40,30,20,.16)'; tall ? x.fillRect(0, p - .8 * px, W, 1.2 * px) : x.fillRect(p - .8 * px, 0, 1.2 * px, H);
      }
      // 有时候再对折过一次
      if (maybe(.35)){ const p = (tall ? W : H) / 2; x.fillStyle = dark ? 'rgba(0,0,0,.25)' : 'rgba(40,30,20,.08)'; tall ? x.fillRect(p - .6 * px, 0, 1 * px, H) : x.fillRect(0, p - .6 * px, W, 1 * px); x.fillStyle = dark ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.3)'; tall ? x.fillRect(p + .6 * px, 0, 5 * px, H) : x.fillRect(0, p + .6 * px, W, 5 * px); }
    });
  },
  // 晒褪：一边被太阳晒过，颜色和字一起淡下去。有时候是被什么压着、只晒了一半，留一道边
  sunfade(cv, E){
    const W = cv.width, H = cv.height, f = bCopy(cv), x = f.getContext('2d'), { R, P, maybe } = E;
    x.globalCompositeOperation = 'saturation'; x.globalAlpha = .7; x.fillStyle = '#808080'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'screen'; x.globalAlpha = E.dark ? .4 : .55; x.fillStyle = E.dark ? '#6a5c52' : '#f4e6cc'; x.fillRect(0, 0, W, H);
    const side = P([0, 1, 2, 3]), [x0, y0, x1, y1] = [[0, 0, W, 0], [W, 0, 0, 0], [0, 0, 0, H], [0, H, 0, 0]][side], g = x.createLinearGradient(x0, y0, x1, y1), reach = R(.4, .72);
    if (maybe(.4)){ g.addColorStop(0, '#000'); g.addColorStop(Math.max(.01, reach - .02), 'rgba(0,0,0,.9)'); g.addColorStop(reach, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
    else { g.addColorStop(0, '#000'); g.addColorStop(reach * .45, 'rgba(0,0,0,.7)'); g.addColorStop(reach, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, W, H);
    bFull(cv, y => y.drawImage(f, 0, 0)); bFree(f);
  },
  // 复写纸：字变成蓝紫的，毛一点，旁边还有一道没对准的影子；纸上有几处蹭到的
  carbon(cv, E){
    const m = bInkMask(cv, E), col = E.dark ? '#a9b2ff' : '#2f2f8f', { R, I, rnd } = E, px = E.u * 2;
    const fill = bPaint(bDup(m), bToHex(E.pal.g)), ink = bBlur(bPaint(bDup(m), col), bPx(1.5)), dx = R(1.2, 2.8) * px * (rnd() < .5 ? -1 : 1), dy = R(-.8, .8) * px;
    bFull(cv, (x, W, H) => {
      x.imageSmoothingQuality = 'high'; x.globalAlpha = .9; x.drawImage(fill, 0, 0, W, H);
      x.globalCompositeOperation = E.dark ? 'screen' : 'multiply'; x.globalAlpha = .92; x.drawImage(ink, 0, 0, W, H); x.globalAlpha = .28; x.drawImage(ink, dx, dy, W, H);
      for (let i = 0, n = I(2, 4); i < n; i++){ const cx = W * rnd(), cy = H * rnd(), r = W * R(.08, .2), g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, bAlpha(col, R(.05, .09))); g.addColorStop(1, bAlpha(col, 0)); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
      x.globalAlpha = 1; for (let i = 0, n = I(4, 9); i < n; i++){ x.fillStyle = bAlpha(col, R(.02, .05)); x.fillRect(0, H * rnd(), W, R(1, 4) * px); }
      x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .25; x.fillStyle = bNoisePat(x); x.fillRect(0, 0, W, H);
    });
    bFree(ink);
  },
});
B_POST_ORDER.push('showthrough', 'deboss', 'cyano', 'fold', 'sunfade', 'carbon');
Object.assign(B_POST_W, { showthrough: 3, deboss: 2, cyano: 2, fold: 3, sunfade: 2, carbon: 2 });
B_LONG_POST.push('showthrough', 'fold', 'sunfade', 'carbon', 'cyano');      // 压印不给长文：墨退下去，一大段读着太累

// ── 四种新空气：把这六样带进盲盒里（只往后加）─────────────────────
BLIND_LOOKS.push(
  { id: 'letter', w: 6, tone: 'light', grounds: ['rice', 'rice', 'flat'], hero: [[], ['ink'], ['wear'], []], post: [['showthrough'], ['showthrough'], ['fold'], ['fold', 'showthrough'], ['sunfade'], ['sunfade', 'fold']], q: 1.7, ghost: 0, fiber: 1 },
  { id: 'emboss', w: 4, tone: 'light', grounds: ['flat', 'rice'], hero: [[]], post: [['deboss'], ['deboss'], ['deboss', 'fold']], q: 1.6, min: 26, ghost: 0 },
  { id: 'blueprint', w: 3, tone: 'light', grounds: ['flat', 'rice'], hero: [[], ['wash']], post: [['cyano'], ['cyano'], ['fold', 'cyano']], q: 1.2, min: 24 },
  { id: 'carbon', w: 3, tone: 'light', grounds: ['flat', 'rice'], hero: [[], ['wear']], post: [['carbon'], ['carbon'], ['carbon', 'fold']], q: 1.3, min: 22, ghost: 0 },
);
Object.assign(B_ART, {
  letter: ['oldSerif', 'serif', 'lightSerif'], emboss: ['serif', 'heavySerif', 'oldSerif'],
  blueprint: ['serif', 'sans', 'oldSerif', 'lightSans'], carbon: ['serif', 'oldSerif', 'sans'],
});

// ── 方案：纸上的格式 ────────────────────────────────────────────────
// 页码、书眉、邮票、地址线都是装饰层（deco），不跟正文抢地方，也不算进「一个字不丢」。
const bMeasure = (B, f, s, t) => { B.ctx.font = bFont(B, f, s); return B.ctx.measureText(t).width; };
const bSmall = (B, l, t, x, y, s, c, align = 'left') => { const len = bMeasure(B, 'meta', s, t); l.ops.push({ k: 'l', t, f: 'meta', x: align === 'right' ? x - len : align === 'center' ? x - len / 2 : x, y, s, len, c }); return len; };
const bRule = (l, x, y, w, h, c) => l.ops.push({ k: 'r', x, y, w, h, c });
const bFrame = (l, x, y, w, h, t, c) => { bRule(l, x, y, w, t, c); bRule(l, x, y + h - t, w, t, c); bRule(l, x, y, t, h, c); bRule(l, x + w - t, y, t, h, c); };
const bAccent = pal => contrast(hex2rgb(pal.a), hex2rgb(pal.g)) >= 3 ? pal.a : pal.i;
// v3：字少的时候，一块字顶在纸的上沿、底下空着大半张 —— 那是剩下来的白。把整块往下放到视觉重心上
// （上边的白 : 下边的白 ≈ 4 : 6），白就成了留出来的。只挪这种方案自己摆的东西（题头出处这时候还没摆）。
function bSettle(B){
  if (!B.v3) return;
  const rs = B.layers.filter(l => !l.bleed).flatMap(l => l.ops.map(op => blindOpRect(B, op))).filter(Boolean); if (!rs.length) return;
  const y0 = Math.min(...rs.map(r => r.y)), y1 = Math.max(...rs.map(r => r.y + r.h)), free = B.A.h - (y1 - y0), dy = B.A.y + free * .4 - y0;
  if (free < B.A.h * .3 || dy < 12) return;
  for (const l of B.layers) if (!l.bleed) for (const op of l.ops) op.y += dy;
}
const B_CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const B_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const BLIND_PAGE = [
  { id: 'bookpage', g: 'page', q: true, w: 8, modes: ['foot', 'corners', 'top'], face: ['oldSerif', 'serif', 'lightSerif'], ok: B => B.N >= 3 && B.N <= 460, run(B){
    // 书页：像从一本书里撕下来的那一页。书眉、页码在外侧，订口那边一道很淡的影子；有时候是一章的开头
    // 就一句话的：是一章的开头，章号底下只有这一行，四周全是白
    const { R, P, I, pal, A, maybe, u, W, H } = B, d = B.layer('deco'), soft = bMix(pal.g, pal.i, .62), ms = 15 * u, right = maybe(.5);
    const inner = A.w * R(.05, .09), outer = A.w * R(.01, .03), bx = right ? A.x + inner : A.x + outer, bw = A.w - inner - outer, chapter = B.solo || (B.N <= 180 && maybe(B.v3 && B.N <= 24 ? 1 : B.v3 && B.N <= 60 ? .85 : .42));      // v3：字少的多半当章首排 —— 上头有章号压着，底下的白才是留出来的，不是剩下来的
    let top = A.y;
    if (chapter){
      // 章首：上头空三分之一，一个章号
      const n = B.cjk ? P(B_CN_NUM.slice(0, 9)) : P(B_ROMAN.slice(0, 9)), s = Math.min(64 * u, A.h * .07), y = A.y + A.h * R(.14, .2);
      B.glyph(d, n, bx + (maybe(.5) ? bw / 2 : B.em(n) * s / 2), y, s, { c: pal.i, a: .7 });
      bRule(d, bx + (bw - 40 * u) / 2 * (maybe(.5) ? 1 : 0), y + s * .9, 40 * u, 1.2 * u, bAlpha(pal.i, .45));
      top = A.y + A.h * R(.3, .36);
    } else if (B.keyClause){
      // 书眉：这一章的名字 —— 借重点那一句
      const t = B.keyClause.t.slice(0, 16); bSmall(B, d, t, right ? bx + bw : bx, A.y, ms, soft, right ? 'right' : 'left');
      bRule(d, bx, A.y + ms * 1.8, bw, 1 * u, bAlpha(pal.i, .3)); top = A.y + ms * 4.2;
    }
    const foot = ms * 3.6;
    if (B.solo){
      const us = B.hero.units, z = Math.min((B.v3 ? 62 : 36) * B.u, bw * (B.v3 ? .8 : .94) / B.emOf(us, 'body')); if (z < 18) return false;      // v3：章首这一行是这张纸上唯一的字，给它章首该有的大小
      B.row(B.layer('hero', { read: true, quiet: true, gentle: true }), us, bx, top + z, z, { f: 'body', align: 'left', c: pal.i });
    } else if (!B.body(bx, top, bw, A.y + A.h - foot - top, { max: chapter ? 32 : 30, min: 19, va: 'top' })) return false;
    // 页码
    const no = String(I(9, 287)), py = A.y + A.h - ms * 1.3, mid = maybe(.4);
    bSmall(B, d, no, mid ? bx + bw / 2 : right ? bx + bw : bx, py, ms, soft, mid ? 'center' : right ? 'right' : 'left');
    // 订口的影子：靠订口那一侧，十几道越来越淡的窄条
    const g = B.layer('back', { bleed: true }), gw = W * R(.05, .08), n = 14;
    for (let i = 0; i < n; i++){ const k = 1 - i / n, w = gw / n; g.ops.push({ k: 'r', x: right ? i * w : W - (i + 1) * w, y: 0, w: w + .5, h: H, c: `rgba(0,0,0,${(B.dark ? .2 : .07) * k * k})` }); }
    return true;
  } },

  { id: 'entry', g: 'page', q: true, w: 7, modes: ['foot', 'corners'], face: ['serif', 'heavySerif', 'oldSerif', 'sans'], ok: B => !B.solo && B.N >= 8 && B.N <= 340, run(B){
    // 词条：照字典的样子。词头大字，右上一个角标；一道细线；底下「①」引出全文，当它的释义
    const { R, P, pal, A, maybe, u } = B, d = B.layer('deco'), acc = bAccent(pal);
    const pick = [B.hero && B.hero.units, B.keyClause && B.keyClause.units].find(us => us && us.length >= 1 && us.length <= 7);
    if (!pick) return false;
    const head = pick.filter(q => !q.punct); if (!head.length) return false;
    const em = B.emOf(head), s = Math.min(A.w * R(.5, .72) / em, 170 * u, A.h * .2); if (s < 46 * u) return false;
    const l = B.layer('hero', { quiet: true }), y = A.y + A.h * R(.04, .12) + s / 2; B.row(l, head, A.x, y, s, { align: 'left', c: pal.i });
    B.glyph(d, P(['¹', '²', '³']), A.x + em * s + 14 * u, y - s * .3, s * .28, { c: acc });
    const ry = y + s * .72; bRule(d, A.x, ry, A.w, 1.2 * u, bAlpha(pal.i, .4));
    if (maybe(.5)) bRule(d, A.x, ry + 5 * u, A.w, .8 * u, bAlpha(pal.i, .25));
    const ind = 46 * u, by = ry + 34 * u, got = B.body(A.x + ind, by, A.w - ind, A.y + A.h - by, { max: 32, min: 20, va: 'top' });
    if (!got) return false;
    B.glyph(d, '①', A.x + ind / 2 - 4 * u, got.y + got.s * .58, got.s * .82, { c: acc });
    bSettle(B);
    return true;
  } },

  { id: 'notes', g: 'page', q: true, w: 7, modes: ['corners', 'foot', 'top'], face: ['serif', 'lightSerif', 'oldSerif'], ok: B => !B.solo && B.N >= 16 && B.N <= 380 && B.clauses.length >= 2, run(B){
    // 批注：正文在一栏里，重点那一句底下画了线；页边是读的人把它又抄了一遍，旁边一个记号
    const { R, P, pal, A, maybe, u } = B, d = B.layer('deco'), acc = bAccent(pal), key = B.keyClause; if (!key || !key.units.length) return false;
    const left = maybe(.5), cw = A.w * R(.6, .67), gap = A.w * .07, nw = A.w - cw - gap, bx = left ? A.x + nw + gap : A.x;
    const got = B.body(bx, A.y + A.h * R(.03, .12), cw, A.h * R(.74, .88), { max: 31, min: 20, va: 'top' });
    if (!got || !got.layer) return false;
    const a0 = key.units[0].at, a1 = key.units[key.units.length - 1].at + 1, segs = [];
    B.ctx.font = `${got.s}px ${B.fonts.body}`;
    for (const o of got.layer.ops){
      if (o.k !== 'l' || o.at === undefined) continue;
      const s0 = Math.max(a0, o.at), s1 = Math.min(a1, o.at + o.t.length); if (s1 <= s0) continue;
      const pre = B.ctx.measureText(o.t.slice(0, s0 - o.at)).width, w = B.ctx.measureText(o.t.slice(s0 - o.at, s1 - o.at)).width; if (w > 2) segs.push({ x: o.x + pre, w, y: o.y, s: got.s });
    }
    if (!segs.length) return false;
    const dots = B.cjk && maybe(.4);
    for (const q of segs){
      if (dots){ const step = q.s, n = Math.max(1, Math.round(q.w / step)); for (let i = 0; i < n; i++) B.glyph(d, '•', q.x + q.w * (i + .5) / n, q.y + q.s * 1.3, q.s * .58, { c: acc }); }
      else bRule(d, q.x, q.y + q.s * 1.16, q.w, 1.6 * u, bAlpha(acc, .85));
    }
    // 页边：把那句抄一遍，小一点、斜一点
    const us = bGhost(key.units.filter(q => !q.punct)), z0 = Math.min(26 * u, got.s * .9), rows = B.split(us, Math.max(1, Math.ceil(B.emOf(us, 'body') * z0 / (nw * .92)))), z = Math.min(z0, nw * .92 / Math.max(...rows.map(r => B.emOf(r, 'body')))), nx = left ? A.x : A.x + cw + gap, tilt = R(-.05, .03);
    let ny = Math.max(A.y + z, segs[0].y + z * .5);
    B.glyph(d, P(['※', '△', '○']), nx + z * .4, ny - z * .1, z * .8, { c: acc });
    ny += z * 1.2;
    rows.forEach(r => { B.row(d, r, nx, ny, z, { f: 'body', align: 'left', c: acc, r: tilt }); ny += z * 1.45; });
    bSettle(B);
    return true;
  } },

  { id: 'postcard', g: 'page', q: true, w: 6, modes: ['foot'], face: ['serif', 'oldSerif', 'lightSerif', 'sans'], ok: B => !B.solo && B.N >= 6 && B.N <= 220, run(B){
    // 明信片的背面：抬头、邮票框、盖过邮戳的几道线、一道竖线；左边写话，右边几道空着的地址线
    const { R, P, pal, A, maybe, u, W, H } = B, d = B.layer('deco'), ink = bAlpha(pal.i, .5), acc = bAccent(pal), land = W > H, t = 1.3 * u;
    const cap = B.cjk ? '明 信 片' : 'P O S T  C A R D', cs = 21 * u; bSmall(B, d, cap, A.x + A.w / 2, A.y, cs, bMix(pal.g, pal.i, .7), 'center');
    const top = A.y + cs * 2.6, sw = A.w * (land ? .13 : .19), sh = sw * 1.22, sx = A.x + A.w - sw, sy = top;
    // 邮票：一圈齿孔，里头是这段字里的一个字
    bFrame(d, sx, sy, sw, sh, t, ink);
    for (let p = 6 * u; p < sw - 4 * u; p += 9 * u){ bRule(d, sx + p, sy - 5 * u, 4 * u, 2 * u, ink); bRule(d, sx + p, sy + sh + 3 * u, 4 * u, 2 * u, ink); }
    for (let p = 6 * u; p < sh - 4 * u; p += 9 * u){ bRule(d, sx - 5 * u, sy + p, 2 * u, 4 * u, ink); bRule(d, sx + sw + 3 * u, sy + p, 2 * u, 4 * u, ink); }
    // 笔画太少的字（一、十、人…）放在邮票里像一道线；英文取最长那个词的首字母
    const thin = '一二三十人入八几了儿乙丁七大小上下口卜厂',
          chars = B.core.filter(q => !q.latin && !q.punct && !B_STOP.has(q.t) && !thin.includes(q.t) && q.t !== MASK_CH),
          wch = B.word && !/[ -~]/.test(B.word.t) ? [...B.word.t].find(c => !thin.includes(c) && c !== MASK_CH && !(B.v3 && B_STOP.has(c))) : null,
          words = B.core.filter(q => q.latin && /^[A-Za-z]{3,}$/.test(q.t)).sort((a, b) => b.t.length - a.t.length),
          ch = wch || (chars.length ? P(chars).t : words.length ? words[0].t[0].toUpperCase() : null);
    if (ch) B.glyph(d, ch, sx + sw / 2, sy + sh * .5, Math.min(sw, sh) * .56, { c: acc, a: .9 });
    // 盖过的邮戳：几道平行的波纹线，压在邮票左下角
    for (let i = 0; i < 4; i++){ const y = sy + sh * .62 + i * 8 * u; bRule(d, sx - sw * .8, y, sw * 1.15, 1.6 * u, bAlpha(pal.i, .32)); }
    // 竖线和地址线
    const dx = A.x + A.w * (land ? .56 : .58), y1 = A.y + A.h; bRule(d, dx, top + sh * .25, t, y1 - top - sh * .25, ink);
    for (let i = 0, y = sy + sh + 70 * u; i < 4 && y < y1 - 10 * u; i++, y += 66 * u) bRule(d, dx + 28 * u, y, A.x + A.w - dx - 28 * u, t, ink);
    // 邮政编码的六个小格（中文）
    let by = top + 8 * u;
    if (B.cjk){ const z = 30 * u; for (let i = 0; i < 6; i++) bFrame(d, A.x + i * (z + 7 * u), top, z, z * 1.15, t, bAlpha(acc, .6)); by = top + z * 1.15 + 40 * u; }
    const got = B.body(A.x, by, dx - A.x - 34 * u, y1 - by, { max: 32, min: 20, va: 'top' });
    return !!got;
  } },

  { id: 'poembook', g: 'page', q: true, w: 7, modes: ['foot', 'corners'], face: ['lightSerif', 'serif', 'oldSerif'], ok: B => !B.solo && B.clauses.length >= 2 && B.clauses.length <= 14 && B.N >= 8 && B.N <= (B.cjk ? 110 : 200), run(B){
    // 诗集页：一个诗题，一行一句，大片的白。页码在底下正中
    const { R, P, I, pal, A, maybe, u } = B, d = B.layer('deco'), key = B.keyClause; if (!key) return false;
    const tu = key.units.filter(q => !q.punct); if (!tu.length || tu.length > 12) return false;
    const colW = A.w * R(.5, .64), colX = A.x + (A.w - colW) * P([.5, .5, .32]), centre = maybe(.5);
    const ts = Math.min(44 * u, colW * .9 / B.emOf(tu)), ty = A.y + A.h * R(.1, .18); if (ts < 26 * u) return false;
    B.row(B.layer('hero', { quiet: true, gentle: true }), tu, centre ? colX + colW / 2 : colX, ty, ts, { align: centre ? 'center' : 'left', c: pal.i });
    B.glyph(d, P(['＊', '·', '—']), centre ? colX + colW / 2 : colX + ts * .3, ty + ts * 1.25, ts * .5, { c: bAlpha(pal.i, .55) });
    if (B.cjk) B.verse = P(['flush', 'flush', 'hang', 'stair']);
    const by = ty + ts * 2.4, got = B.body(colX, by, colW, A.y + A.h - by - 50 * u, { max: 30, min: 19, va: 'top', ha: centre ? 'center' : undefined });
    if (!got) return false;
    bSmall(B, d, String(I(3, 96)), A.x + A.w / 2, A.y + A.h - 22 * u, 15 * u, bMix(pal.g, pal.i, .6), 'center');
    return true;
  } },
];
BLIND_COMPS.push(...BLIND_PAGE);      // 只能往后加：序号是每种方案随机流的盐
