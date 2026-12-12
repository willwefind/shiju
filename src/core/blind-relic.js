// ════════════════════════════════════════════════════════════════════
//  9. 版式盲盒 ⑧ 从古书、旧信、碑、瓷器上借来的（2026-12-12）
// ════════════════════════════════════════════════════════════════════
// 尺子还是那一句：低声，反复，留空。这一批不编新花样，借的都是纸上本来就有的规矩 ——
//   方案三种：双行夹注（古书的注）、抬头（旧式书信写到对方要另起一行高出一格）、字环（一句话绕成一个环）
//   气氛四种：拓片、金缮、泪痕、窗影（各带一样自己的质感 / 玻璃片）
//   可以添的：闲章（自己打字）、贴画（自己的透明底图；图存在各人自己手里，这里一张不带）
// 🔒 全都标了 since: 4：只有 0.24 起新拆的盒子（v ≥ 4）掷得到，老盒子哪天拆都还是原来那张。
// 🔒 只往各自的表后头加（序号是随机流的盐）。

// ── 方案 ────────────────────────────────────────────────────────────
const B_YOU = '你您妳';
const BLIND_RELIC = [
  { id: 'warichu', g: 'page', q: true, since: 4, w: 6, modes: ['foot', 'corners'], face: ['oldSerif', 'serif', 'heavySerif'],
    ok: B => B.cjk && !B.solo && !!B.hero && !B.hero.title && B.hero.units.length >= 2 && B.hero.units.length <= 9 && B.N >= 14 && B.N <= 170, run(B){
    // 双行夹注：古书里正文是大字单行，注是小字、两行挤在同一列里（先读右边那行，再读左边那行）。
    // 主角那一句是正文，其余的话是它的注，照原文的顺序一路排下去。全是字，一笔图形都没有。
    const { R, P, pal, A, maybe, u } = B, hero = new Set(B.hero.units.map(q => q.at)), runs = [];
    for (const q of B.units){ const big = hero.has(q.at), last = runs[runs.length - 1]; if (last && last.big === big) last.us.push(q); else runs.push({ big, us: [q] }); }
    const least = Math.max(22, B.floor()), colH = A.h * R(.8, 1), top = A.y + (A.h - colH) * P([0, .5]);
    for (let S = Math.round(Math.min(150 * u, A.w * .3)); S >= least * 2; S -= 2){
      const s = S / 2, cells = []; let col = 0, y = 0;
      for (const run of runs){
        if (run.big){ for (const q of run.us){ if (y + S > colH + .5){ col++; y = 0; } cells.push({ q, col, y, s: S, dx: 0, big: true }); y += S; } continue; }
        const rest = run.us.slice();
        while (rest.length){
          let rows = Math.floor((colH - y + .5) / s); if (rows < 1){ col++; y = 0; rows = Math.floor(colH / s); }
          const part = rest.splice(0, Math.min(rest.length, rows * 2)), n1 = Math.ceil(part.length / 2);
          part.forEach((q, i) => cells.push({ q, col, y: y + (i < n1 ? i : i - n1) * s, s, dx: i < n1 ? S / 4 : -S / 4 }));
          y += n1 * s; if (rest.length){ col++; y = 0; }
        }
      }
      const pitch = S * 1.4, width = col * pitch + S; if (width > A.w) continue;
      const right = A.x + A.w - (A.w - width) * P([0, .5, .5, 1]), big = B.layer('hero', { read: true, quiet: true, gentle: true }), small = B.layer('hero', { read: true, body: true, quiet: true }), key = maybe(.3) ? B.inkAccent : pal.i;
      for (const c of cells) B.glyph(c.big ? big : small, c.q, right - S / 2 - c.col * pitch + c.dx, top + c.y + c.s / 2, c.s, { f: c.big ? 'hero' : 'body', c: c.big ? key : pal.i, ...(c.q.punct ? { vp: true } : {}) });
      // 界行：列和列之间一道极淡的细线（乌丝栏）。它是这种格式的骨架，跟书页的书眉线是一回事
      if (maybe(.6)){ const d = B.layer('deco'), ink = bAlpha(pal.i, .2); for (let i = 0; i <= col + 1; i++) bRule(d, right - i * pitch + (pitch - S) / 2, top - S * .12, 1.1 * u, colH + S * .24, ink); }
      return true;
    }
    return false;
  } },

  { id: 'taitou', g: 'page', q: true, since: 4, w: 5, modes: ['foot', 'corners'], face: ['oldSerif', 'serif', 'lightSerif'],
    ok: B => { const n = B.core.filter(q => B_YOU.includes(q.t)).length; return B.cjk && !B.solo && B.N >= 8 && B.N <= 150 && n >= 1 && n <= 7; }, run(B){
    // 抬头：旧式书信竖着写，写到对方 ——「你」—— 不接着往下写，另起一列，而且比别的列高出一个字。
    // 敬一个人，就让他的名字站在最上头。文里每逢「你」都这样；点睛色只给这一个字。
    const { R, P, pal, A, u } = B, us = B.units, least = Math.max(30, B.floor()), you = bAccent(pal);
    for (let S = Math.round(Math.min(96 * u, A.h / 7)); S >= least; S -= 2){
      const cols = []; let cur = null;
      const open = up => { cur = { up, us: [], h: 0 }; cols.push(cur); };
      for (const q of us){
        const hit = !q.punct && B_YOU.includes(q.t), len = q.latin ? B.em(q.t, 'hero') * S : S;
        if (!cur) open(hit); else if (hit && cur.us.some(k => !k.punct)) open(true);
        // 句读挂在列尾，不带到下一列的头上去
        else if (cur.h + len > (cur.up ? A.h : A.h - S) + .5 && !(q.punct && NO_START.includes(q.t[0]))) open(false);
        cur.us.push(q); cur.h += len;
      }
      const pitch = S * 1.72, width = (cols.length - 1) * pitch + S; if (width > A.w) continue;
      const right = A.x + A.w - (A.w - width) * P([0, .5, .5]), l = B.layer('hero', { read: true, gentle: true, quiet: true, body: S < 52 * u });
      cols.forEach((c, i) => { let y = A.y + (c.up ? 0 : S); for (const q of c.us){ const len = q.latin ? B.em(q.t, 'hero') * S : S; B.glyph(l, q, right - S / 2 - i * pitch, y + len / 2, S, { c: !q.punct && B_YOU.includes(q.t) ? you : pal.i, ...(q.latin ? { r: Math.PI / 2 } : {}), ...(q.punct ? { vp: true } : {}) }); y += len; } });
      return true;
    }
    return false;
  } },

  { id: 'halo', g: 'image', q: true, since: 4, w: 5, face: ['oldSerif', 'serif', 'lightSerif', 'heavySerif'],
    ok: B => B.cjk && ((B.N >= 7 && B.N <= 26) || (!B.solo && !!B.hero && !B.hero.title && B.hero.units.length >= 7 && B.hero.units.length <= 14 && B.N <= 200)), run(B){
    // 字环：一句话绕成一个环，从顶上起头，顺着钟走；起头和收尾之间留一个缺口，认得出从哪儿读起。中间空着。
    // 至少七个字才绕：四五个字绕出来是个方阵，横着读竖着读都像，就不是环了。
    // 二十来个字以内，整段话就是这个环；再长的，只拿主角那一句来绕，全文另排在环的下头。
    const { W, R, P, pal, A, maybe, u } = B, whole = B.N <= 26, us = whole ? B.core : B.hero.units, n = us.length; if (us.some(q => q.latin)) return false;
    const zone = whole ? A.h : A.h * R(.54, .62), top = whole || maybe(.7), cy = (top ? A.y : A.y + A.h - zone) + zone / 2, cx = W / 2 + (whole ? 0 : A.w * P([0, 0, -.06, .06]));
    const rad = Math.min(A.w, zone) / 2 * R(.74, .86), gap = n >= 12 ? R(.42, .6) : R(.7, 1), arc = 6.2832 - gap, s = Math.min(arc * rad / (n * 1.14), rad * .5); if (s < 38 * u) return false;
    // 字多了就让每个字的头朝外（像钱币上的一圈字），字少就都正着站（像钟面）。起头那个字有时候换成点睛色
    const turn = n >= 11, l = B.layer('hero', whole ? { read: true, gentle: true, quiet: true } : { quiet: true }), first = maybe(.55);
    us.forEach((q, i) => { const a = -1.5708 + gap / 2 + arc * (i + .5) / n; B.glyph(l, q, cx + Math.cos(a) * (rad - s / 2), cy + Math.sin(a) * (rad - s / 2), s, { c: first && !i ? B.inkAccent : pal.i, ...(turn ? { r: a + 1.5708 } : {}) }); });
    if (whole) return true;
    const g = 40 * u, by = top ? A.y + zone + g : A.y, bh = A.h - zone - g;
    return !!B.body(A.x + A.w * .16, by, A.w * .68, bh, { max: 30, va: top ? 'top' : 'bottom', ha: 'center' }) || !!B.body(A.x, by, A.w, bh, { max: 28, min: 20, va: top ? 'top' : 'bottom' });
  } },
];
BLIND_COMPS.push(...BLIND_RELIC);

// ── 质感三样 ────────────────────────────────────────────────────────
Object.assign(BLIND_POST, {
  // 拓片：纸蒙在碑上，拿拓包蘸墨一下一下扑。有字的地方凹下去，墨扑不着，留下白；
  // 字口被石头风化吃掉一点，墨地一块深一块浅。毛边的老家在这儿。
  rubbing(cv, E){
    const m = bInkMask(cv, E, .5), w = m.width, h = m.height, mx = m.getContext('2d', { willReadFrequently: true }), im = mx.getImageData(0, 0, w, h), d = im.data;
    const bw = Math.max(4, Math.round(w / 46)), bh = Math.max(4, Math.round(h / 46)), sm = PLATFORM.canvas(bw, bh), sx = sm.getContext('2d'), si = sx.createImageData(bw, bh);
    for (let i = 0; i < bw * bh; i++){ const v = 255 * E.rnd(); si.data[i * 4] = si.data[i * 4 + 1] = si.data[i * 4 + 2] = v; si.data[i * 4 + 3] = 255; }
    sx.putImageData(si, 0, 0);
    const big = PLATFORM.canvas(w, h), gx = big.getContext('2d', { willReadFrequently: true }); gx.imageSmoothingQuality = 'high'; gx.drawImage(sm, 0, 0, w, h);
    const blot = gx.getImageData(0, 0, w, h).data; let seed = (E.rnd() * 4294967295) >>> 0;
    for (let i = 0; i < d.length; i += 4){
      seed = (seed * 1664525 + 1013904223) >>> 0; const n = seed / 4294967296, t = d[i + 3] / 255;
      const te = Math.max(0, Math.min(1, (t - .3 - n * .34) / .28)) * (n > .97 ? .4 : 1), g = 20 + blot[i] / 255 * 26 + (n < .04 ? 24 : 0), v = g + (232 - n * 14 - g) * te;
      d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 7; d[i + 3] = 255;
    }
    mx.putImageData(im, 0, 0);
    bFull(cv, (x, W, H) => { x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .22; x.fillStyle = bNoisePat(x); x.fillRect(0, 0, W, H); });
  },
  // 金缮：这张纸裂过，用金补上了。
  // 🔑 第一版是一条折线、一样粗的金线 —— 像拿尺子画的。裂缝得是自己走出来的：有弯，有岔，
  //    有的走到半路细下去就停了；金有厚有薄，岔口上堆一小摊，边上落几星金粉，向光的一侧有一道断断续续的亮。
  kintsugi(cv, E){
    const { R, I, maybe } = E, src = bCopy(cv);
    bFull(cv, (x, W, H) => {
      const px = E.u * 2, base = R(6, 10) * px;
      // 一条缝：从一点朝一个方向走，一路微微偏，偶尔拐一下
      const walk = (x0, y0, a, len) => { const ctrl = [[x0, y0]]; let d = 0, cx = x0, cy = y0; while (d < len){ const st = R(60, 170) * px; a += R(-.32, .32) + (maybe(.18) ? R(-.7, .7) : 0); cx += Math.cos(a) * st; cy += Math.sin(a) * st; d += st; ctrl.push([cx, cy]); } return bSpline(ctrl, 6); };
      const edge = I(0, 3), sx = edge === 0 ? W * R(.15, .85) : edge === 1 ? W + 8 : edge === 2 ? W * R(.15, .85) : -8, sy = edge === 0 ? -8 : edge === 1 ? H * R(.15, .85) : edge === 2 ? H + 8 : H * R(.15, .85);
      const through = maybe(.5), main = walk(sx, sy, Math.atan2(H * R(.3, .7) - sy, W * R(.3, .7) - sx), Math.hypot(W, H) * (through ? 1.3 : R(.42, .78)));
      const twigs = [];
      for (let i = 0, n = I(1, 3); i < n; i++){ const k = I(Math.floor(main.length * .15), Math.floor(main.length * .78)), p = main[k], q = main[Math.min(main.length - 1, k + 3)]; twigs.push({ at: p, pts: walk(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + (maybe(.5) ? 1 : -1) * R(.45, 1.05), Math.min(W, H) * R(.12, .34)) }); }
      // 裂到底的：两边的纸顺着缝微微错开
      if (through){
        const e = main[main.length - 1], len = Math.hypot(e[0] - sx, e[1] - sy) || 1, ux = (e[0] - sx) / len, uy = (e[1] - sy) / len, slip = R(1.2, 3) * px, far = W + H;
        for (const k of [1, -1]){ x.save(); x.beginPath(); main.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let i = main.length - 1; i >= 0; i--) x.lineTo(main[i][0] - uy * far * k, main[i][1] + ux * far * k); x.closePath(); x.clip(); x.drawImage(src, ux * slip * k, uy * slip * k, W, H); x.restore(); }
      }
      // 一条缝画成一条有宽有窄的带子，不是一根线
      const ribbon = (pts, w0, taper) => { const L = [], Q = [], n = pts.length, ph = R(0, 6.28); for (let i = 0; i < n; i++){ const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, t = i / Math.max(1, n - 1), w = w0 * (.62 + .3 * Math.sin(t * 9 + ph) + .16 * Math.sin(t * 31 + ph * 2)) * (taper ? Math.pow(1 - t, .7) : 1) / 2 + .35 * px, ja = R(.93, 1.07), jb = R(.93, 1.07); L.push([pts[i][0] - dy / l * w * ja, pts[i][1] + dx / l * w * ja]); Q.push([pts[i][0] + dy / l * w * jb, pts[i][1] - dx / l * w * jb]); } return L.concat(Q.reverse()); };
      const poly = ps => { x.beginPath(); ps.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); };
      const blob = (cx, cy, r) => { const ph = R(0, 6.28); x.beginPath(); for (let i = 0; i <= 24; i++){ const a = i / 24 * 6.2832, rr = r * (1 + .16 * Math.sin(3 * a + ph)); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .9); } x.closePath(); x.fill(); };
      const gold = x.createLinearGradient(0, 0, W, H), tones = E.dark ? ['#c9a24a', '#f0d88c', '#b98a2e', '#e6c468', '#caa24c'] : ['#a87a22', '#d2aa52', '#9a6c1c', '#c79a3c', '#aa7c24'];
      tones.forEach((c, i) => gold.addColorStop(i / (tones.length - 1), c));
      const bands = [ribbon(main, base, !through)].concat(twigs.map(t => ribbon(t.pts, base * R(.42, .7), true)));
      x.save(); x.shadowColor = E.dark ? 'rgba(0,0,0,.55)' : 'rgba(60,38,6,.32)'; x.shadowBlur = 5 * px; x.shadowOffsetX = 1.2 * px; x.shadowOffsetY = 1.8 * px; x.fillStyle = gold;
      bands.forEach(poly);
      for (const t of twigs) blob(t.at[0], t.at[1], base * R(.8, 1.3));
      for (let i = 0, n = I(2, 4); i < n; i++){ const p = main[I(4, main.length - 5)]; blob(p[0], p[1], base * R(.55, .95)); }
      // 纸边上磕掉的一小块，也用金填上
      if (maybe(.4)){ const a = main[0], q = main[Math.min(main.length - 1, 14)], d = base * R(2.4, 4.2); x.beginPath(); x.moveTo(a[0] - d, a[1] - d); x.lineTo(a[0] + d, a[1] + d * .3); x.lineTo(q[0], q[1]); x.closePath(); x.fill(); }
      x.restore();
      // 向光的一侧一道亮，断断续续的；缝边上落几星金粉
      x.strokeStyle = E.dark ? '#fff4c8' : '#f6e2a4'; x.lineCap = 'round'; x.globalAlpha = .62;
      for (const pts of [main].concat(twigs.map(t => t.pts))){ x.lineWidth = Math.max(.8, base * (pts === main ? .15 : .09)); x.setLineDash([R(20, 70) * px, R(14, 60) * px, R(6, 22) * px, R(24, 90) * px, R(40, 120) * px, R(10, 40) * px]); x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] - base * .13, p[1] - base * .13)); x.stroke(); }
      x.setLineDash([]); x.fillStyle = tones[1];
      for (let i = 0; i < 46; i++){ const p = main[I(0, main.length - 1)], d = base * R(.7, 2.6) * (maybe(.5) ? 1 : -1), a = R(0, 6.28); x.globalAlpha = R(.25, .75); x.beginPath(); x.arc(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, R(.5, 1.5) * px, 0, 6.2832); x.fill(); }
    });
    bFree(src);
  },
  // 光影：光从窗外进来，落在这张纸上。
  // 🔑 第一版是一个摆在正中间的田字格，六张拆出来是同一个印子。光不是图标 ——
  //    它是偏的、不完整的（多半有一截在纸外头），而且**影子不是一样糊的**：挡光的东西离纸近，影子就清楚（窗棂、百叶）；
  //    离得远，影子就散成一团（窗外的树）。所以分两层画，一层糊得轻、一层糊得重，再叠起来。
  //    四种来路掷一种：树影、窗、百叶、纱帘。偶尔窗玻璃的边把光折出一小段彩虹。
  window(cv, E){
    const { R, I, P, maybe } = E;
    bFull(cv, (x, W, H) => {
      const k = 1 / 3, w = Math.round(W * k), h = Math.round(H * k), kind = P(['leaf', 'leaf', 'leaf', 'pane', 'pane', 'pane', 'blind', 'blind', 'gauze']);
      const sheet = white => { const c = PLATFORM.canvas(w, h), y = c.getContext('2d'); if (white){ y.fillStyle = '#fff'; y.fillRect(0, 0, w, h); } return [c, y]; };
      // 几根枝子从纸外伸进来，叶子长在枝子两边：在光里挖掉
      const leaves = (y, n, big) => {
        y.globalCompositeOperation = 'destination-out'; y.fillStyle = y.strokeStyle = '#000'; y.lineCap = 'round'; const side = I(0, 3);
        for (let b = 0; b < n; b++){
          const t = R(.05, .95), x0 = side === 0 ? -10 : side === 1 ? w + 10 : w * t, y0 = side === 2 ? -10 : side === 3 ? h + 10 : h * t, a = Math.atan2(h * R(.2, .8) - y0, w * R(.2, .8) - x0), len = Math.max(w, h) * R(.5, 1), bend = R(-.5, .5);
          const pts = bSpline([[x0, y0], [x0 + Math.cos(a + bend * .5) * len * .5, y0 + Math.sin(a + bend * .5) * len * .5], [x0 + Math.cos(a + bend) * len, y0 + Math.sin(a + bend) * len]], 5);
          y.lineWidth = big * R(.05, .1); y.beginPath(); pts.forEach((p, i) => y[i ? 'lineTo' : 'moveTo'](p[0], p[1])); y.stroke();
          for (let i = 3; i < pts.length; i += I(2, 5)){ const p = pts[i], q = pts[i - 1], dir = Math.atan2(p[1] - q[1], p[0] - q[0]) + (maybe(.5) ? 1 : -1) * R(.4, 1.2), l = big * R(.5, 1.25), wd = l * R(.3, .46); y.save(); y.translate(p[0] + Math.cos(dir) * l * .55, p[1] + Math.sin(dir) * l * .55); y.rotate(dir); y.beginPath(); y.moveTo(-l / 2, 0); y.quadraticCurveTo(0, -wd, l / 2, 0); y.quadraticCurveTo(0, wd, -l / 2, 0); y.fill(); y.restore(); }
        }
        y.globalCompositeOperation = 'source-over';
      };
      // 一头清楚一头散：近处（光刚进来的那头）用轻的糊，远处用重的糊，中间渐渐过去
      const vary = (c, r0, r1, ang) => { const a = bBlur(c, r0), b = bBlur(c, r1), ay = a.getContext('2d'), by = b.getContext('2d'), dx = Math.cos(ang) * w, dy = Math.sin(ang) * h, g = (y, flip) => { const gr = y.createLinearGradient(w / 2 - dx / 2, h / 2 - dy / 2, w / 2 + dx / 2, h / 2 + dy / 2); gr.addColorStop(0, flip ? 'rgba(0,0,0,0)' : '#000'); gr.addColorStop(1, flip ? '#000' : 'rgba(0,0,0,0)'); y.globalCompositeOperation = 'destination-in'; y.fillStyle = gr; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'lighter'; }; g(ay, false); g(by, true); ay.drawImage(b, 0, 0); ay.globalCompositeOperation = 'source-over'; return a; };
      const ang = R(.9, 2.2);
      let near, far;
      if (kind === 'leaf'){
        const [f, fy] = sheet(true), [n, ny] = sheet(true); leaves(fy, I(2, 3), w * R(.1, .15)); leaves(ny, I(1, 2), w * R(.055, .085));
        far = bBlur(f, w * R(.03, .05)); near = vary(n, w * .006, w * .022, ang);
      } else {
        const [n, ny] = sheet(false), [f, fy] = sheet(true);
        // 光斑本身：一块歪着的四边形，多半有一截落在纸外头
        ny.translate(w * R(.18, .82), h * R(.2, .8)); ny.rotate(R(-.22, .22)); ny.transform(1, R(-.12, .12), R(-.5, .5), 1, 0, 0); ny.fillStyle = '#fff';
        const ww = w * R(.62, 1.15), wh = h * R(.55, 1.05);
        if (kind === 'pane'){
          const cols = I(1, 3), rows = I(2, 4), bar = Math.max(1.4, w * R(.008, .016)), sash = maybe(.5) ? ww * R(.03, .06) : 0;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++){ const jx = R(-.4, .4) * bar, jy = R(-.4, .4) * bar; ny.fillRect(-ww / 2 + c * ww / cols + bar / 2 + (c >= cols / 2 ? sash / 2 : -sash / 2) + jx, -wh / 2 + r * wh / rows + bar / 2 + jy, ww / cols - bar, wh / rows - bar); }
          if (maybe(.55)) leaves(fy, I(1, 2), w * R(.09, .14));
        } else if (kind === 'blind'){
          const n2 = I(9, 16), pitch = wh / n2; for (let i = 0; i < n2; i++){ const yy = -wh / 2 + i * pitch * (1 + i * .012), th = pitch * R(.36, .56), sl = R(-.012, .012) * ww; ny.beginPath(); ny.moveTo(-ww / 2, yy); ny.lineTo(ww / 2, yy + sl); ny.lineTo(ww / 2, yy + sl + th); ny.lineTo(-ww / 2, yy + th); ny.closePath(); ny.fill(); }
        } else {
          ny.fillRect(-ww / 2, -wh / 2, ww, wh);
          // 纱帘：一道一道竖着的褶，褶里暗一点
          fy.globalCompositeOperation = 'destination-out'; for (let px2 = -w * .1; px2 < w * 1.1;){ const fw = w * R(.03, .11), g2 = fy.createLinearGradient(px2, 0, px2 + fw, 0), a2 = R(.18, .55); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(.5, `rgba(0,0,0,${a2})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); fy.fillStyle = g2; fy.fillRect(px2, 0, fw, h); px2 += fw * R(.5, 1.1); } fy.globalCompositeOperation = 'source-over';
        }
        ny.setTransform(1, 0, 0, 1, 0, 0);
        near = vary(n, w * (kind === 'gauze' ? .02 : .005), w * (kind === 'gauze' ? .05 : .026), ang); far = bBlur(f, w * R(.028, .045));
      }
      // 两层叠起来就是落到纸上的光；再让它朝一头淡下去
      const light = PLATFORM.canvas(w, h), ly = light.getContext('2d'); ly.drawImage(far, 0, 0); ly.globalCompositeOperation = 'destination-in'; ly.drawImage(near, 0, 0);
      const fall = ly.createLinearGradient(w / 2 - Math.cos(ang) * w * .6, h / 2 - Math.sin(ang) * h * .6, w / 2 + Math.cos(ang) * w * .6, h / 2 + Math.sin(ang) * h * .6); fall.addColorStop(0, '#000'); fall.addColorStop(1, 'rgba(0,0,0,.5)'); ly.fillStyle = fall; ly.fillRect(0, 0, w, h); ly.globalCompositeOperation = 'source-over';
      // 影子偏冷，光偏暖
      const shade = PLATFORM.canvas(w, h), sy = shade.getContext('2d'); sy.fillStyle = E.dark ? '#000814' : '#4a5062'; sy.fillRect(0, 0, w, h); sy.globalCompositeOperation = 'destination-out'; sy.drawImage(light, 0, 0);
      const warm = PLATFORM.canvas(w, h), wy = warm.getContext('2d'); wy.drawImage(light, 0, 0); wy.globalCompositeOperation = 'source-in'; wy.fillStyle = '#fff0d2'; wy.fillRect(0, 0, w, h);
      x.imageSmoothingQuality = 'high';
      x.globalCompositeOperation = 'multiply'; x.globalAlpha = E.dark ? .4 : R(.2, .3); x.drawImage(shade, 0, 0, W, H);
      x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .8; x.drawImage(warm, 0, 0, W, H);
      x.globalCompositeOperation = 'screen'; x.globalAlpha = .1; x.drawImage(warm, 0, 0, W, H);
      const glow = bBlur(warm, w * .05); x.globalAlpha = .09; x.drawImage(glow, 0, 0, W, H);
      // 彩虹：玻璃的边把光折开的一小段，很淡
      if (maybe(.24)){
        const [rb, ry] = sheet(false), bl = w * R(.14, .34), bw = w * R(.018, .04); ry.translate(w * R(.15, .85), h * R(.15, .85)); ry.rotate(ang + R(-.4, .4));
        const g3 = ry.createLinearGradient(0, -bw, 0, bw); [['rgba(255,70,70,0)', 0], ['rgba(255,110,90,.9)', .16], ['rgba(255,214,110,.9)', .36], ['rgba(140,232,160,.9)', .54], ['rgba(110,178,255,.9)', .72], ['rgba(184,130,255,.8)', .88], ['rgba(184,130,255,0)', 1]].forEach(([c, t]) => g3.addColorStop(t, c));
        ry.fillStyle = g3; ry.fillRect(-bl / 2, -bw, bl, bw * 2); ry.setTransform(1, 0, 0, 1, 0, 0);
        const soft = bBlur(rb, w * .012); x.globalCompositeOperation = E.dark ? 'screen' : 'soft-light'; x.globalAlpha = E.dark ? .5 : .75; x.drawImage(soft, 0, 0, W, H); x.globalCompositeOperation = 'screen'; x.globalAlpha = .16; x.drawImage(soft, 0, 0, W, H);
      }
    });
  },
});
B_POST_ORDER.push('rubbing', 'kintsugi', 'window');
Object.assign(B_POST_W, { rubbing: 2, kintsugi: 2, window: 2 });
B_LONG_POST.push('rubbing', 'kintsugi', 'window');

// ── 玻璃片那一类里多一样：泪痕 ──────────────────────────────────────
// 一滴水落在纸上：那一小块的墨洇开了，干了以后边上留一圈深一点的印子。跟毛玻璃一样，是局部的变化，不是图形。
Object.assign(BLIND_ITEMS, {
  // 🔑 第一版是一个圆圈套一个糊的圆 —— 像画上去的。水渍得是：一大滴，边上溅出一两点小的；边是起伏的、往下坠一点；
  //    里头的墨顺着纸散开、又往下淌一点；干了以后水把纸里的东西带到边上，留下一道发褐的线，里头有时还有一道更淡的（那是水退到一半停过）。
  tear(x, it, E){
    const src = bSnapshot(x), m = x.getTransform(), W = src.width, H = src.height, r = it.r, d = bPx(E.u);
    const drops = [[0, 0, 1]]; for (let i = 0, n = E.I(0, 3); i < n; i++){ const a = E.R(0, 6.28), far = r * E.R(1.08, 1.7); drops.push([Math.cos(a) * far, Math.sin(a) * far, E.R(.1, .28)]); }
    // 边：绕一圈掷十来个半径，中间顺着接起来（不用正弦 —— 正弦叠出来是一朵规规矩矩的花）；再叠一层细碎的
    const edge = (lo, hi) => ({ a: Array.from({ length: E.I(8, 13) }, () => E.R(lo, hi)), b: Array.from({ length: 29 }, () => E.R(-.022, .022)) });
    const at = (arr, t) => { const n = arr.length, p = t * n, i = Math.floor(p) % n, f = p - Math.floor(p), k = (1 - Math.cos(f * Math.PI)) / 2; return arr[i] * (1 - k) + arr[(i + 1) % n] * k; };
    const rim = drops.map(() => edge(.8, 1.16));
    // 水痕的里沿：跟外沿不是一个模子，所以这道印子有宽有窄，有的地方细到断掉
    const thin = rims => rims.map(q => ({ a: q.a.map(v => v * E.R(.925, .992)), b: q.b }));
    const blot = (rims, k) => { const c = bCanvas(W, H), y = c.getContext('2d'); y.setTransform(m); y.fillStyle = '#000'; drops.forEach(([dx, dy, s], j) => { const q = rims[j]; y.beginPath(); for (let i = 0; i <= 120; i++){ const t = i / 120, a = t * 6.2832, rr = r * s * k * (at(q.a, t) + at(q.b, t)); y[i ? 'lineTo' : 'moveTo'](dx + Math.cos(a) * rr, dy + Math.sin(a) * rr * (Math.sin(a) > 0 ? 1.14 : 1)); } y.closePath(); y.fill(); }); y.setTransform(1, 0, 0, 1, 0, 0); return c; };
    const hard = blot(rim, 1), mask = bBlur(hard, d * 6);
    // 洇：糊一遍，再往下拖几道 —— 墨是会往下淌的
    const wet = bBlur(src, d * 11), wy = wet.getContext('2d'), run = bCopy(wet); wy.globalAlpha = .3; for (const k of [5, 11, 19, 30]) wy.drawImage(run, 0, k * d); wy.globalAlpha = 1;
    wy.globalCompositeOperation = 'destination-in'; wy.drawImage(mask, 0, 0); wy.globalCompositeOperation = 'source-over';
    const veil = bCanvas(W, H), vy = veil.getContext('2d'); vy.drawImage(mask, 0, 0); vy.globalCompositeOperation = 'source-in'; vy.fillStyle = bToHex(E.pal.g); vy.fillRect(0, 0, W, H);
    // 水痕：外头一道，里头一道更淡的。上头轻、底下重（水往低处走），发一点褐
    const stain = E.dark ? bMix(bToHex(E.pal.g), '#ffffff', .4) : bMix(bMix(bToHex(E.pal.g), bToHex(E.pal.i), .4), '#8a6a3a', .55);
    const line = (rims, k, soft) => { const a = blot(rims, k), b = blot(thin(rims), k), ay = a.getContext('2d'); ay.globalCompositeOperation = 'destination-out'; ay.drawImage(b, 0, 0); ay.setTransform(m); ay.globalCompositeOperation = 'destination-in'; const g = ay.createLinearGradient(0, -r, 0, r * 1.2); g.addColorStop(0, 'rgba(0,0,0,.1)'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, '#000'); ay.fillStyle = g; ay.fillRect(-r * 3, -r * 3, r * 6, r * 6); ay.setTransform(1, 0, 0, 1, 0, 0); ay.globalCompositeOperation = 'source-in'; ay.fillStyle = stain; ay.fillRect(0, 0, W, H); const out = bBlur(a, d * soft); bFree(a); bFree(b); return out; };
    const outer = line(rim, 1, 2.2), inner = line(drops.map(() => edge(.78, 1.14)), E.R(.66, .8), 4.5);
    // 湿过的那一片整个儿带一点点渍色
    const tint = bCanvas(W, H), ty = tint.getContext('2d'); ty.drawImage(mask, 0, 0); ty.globalCompositeOperation = 'source-in'; ty.fillStyle = stain; ty.fillRect(0, 0, W, H);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(wet, 0, 0); x.globalAlpha = .2; x.drawImage(veil, 0, 0);
    x.globalCompositeOperation = E.dark ? 'screen' : 'multiply'; x.globalAlpha = E.dark ? .05 : .07; x.drawImage(tint, 0, 0);
    x.globalAlpha = E.dark ? .22 : .4; x.drawImage(outer, 0, 0); x.globalAlpha = E.dark ? .1 : .15; x.drawImage(inner, 0, 0);
    x.restore(); for (const c of [src, hard, mask, wet, run, veil, tint, outer, inner]) bFree(c);
  },
});
B_SHAPES.pane.push('tear');

// ── 气氛四种 ────────────────────────────────────────────────────────
BLIND_LOOKS.push(
  { id: 'rubbing', since: 4, w: 4, grounds: ['flat', 'rice'], hero: [[]], post: [['rubbing']], q: 1.5, min: 28, ghost: 0 },
  { id: 'kintsugi', since: 4, w: 4, grounds: ['flat', 'rice', 'aura'], hero: [[], ['ink'], ['wear']], post: [['kintsugi'], ['kintsugi'], ['kintsugi', 'soft']], q: 1.4, ghost: 0 },
  { id: 'damp', since: 4, w: 4, tone: 'light', grounds: ['rice', 'rice', 'flat'], hero: [[], ['ink'], ['wash']], post: [[], ['soft'], ['showthrough']], pane: ['tear'], paneP: 1, q: 1.6, ghost: 0, fiber: 1 },
  { id: 'window', since: 4, w: 4, tone: 'light', grounds: ['rice', 'flat'], hero: [[], ['ink']], post: [['window'], ['window'], ['window', 'soft']], q: 1.6, ghost: 0, fiber: .8 },
);
Object.assign(B_ART, {
  rubbing: ['oldSerif', 'heavySerif', 'serif'], kintsugi: ['oldSerif', 'serif', 'lightSerif'],
  damp: ['oldSerif', 'serif', 'lightSerif'], window: ['serif', 'lightSerif', 'oldSerif'],
});

// ── 可以添的两样 ────────────────────────────────────────────────────
// 贴画的图在各人自己的存储里（cfg mySticks：[{ id, name, data }]，data 是带透明的图）。
// 🔒 这里不带任何一张图：插件里没有，仓库里也没有。画是各人自己的。
const stickImgs = new Map();
function stickImg(id){
  if (stickImgs.has(id)) return stickImgs.get(id);
  const rec = (cfg('mySticks') || []).find(p => p.id === id); if (!rec) return null;
  const img = PLATFORM.image(); img.src = rec.data; stickImgs.set(id, img); return img;
}
Object.assign(BLIND_ITEMS, {
  // 闲章：自己打一到四个字。朱文（红字、红框）或白文（红底、字是纸的颜色）。
  // 一个字占满；两个字上下；三个字右一左二；四个字右起两列 —— 印章是从右往左读的。
  seal(x, it, E, c){
    const n = 320, cv = bCanvas(n, n), y = cv.getContext('2d'), bai = it.feel === 'bai', txt = [...String(it.txt || '印').replace(/\s/g, '')].slice(0, 4);
    y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, n, n); y.fillStyle = c; y.strokeStyle = c; y.lineJoin = 'round';
    const lw = n * .05; if (bai) y.fillRect(4, 4, n - 8, n - 8); else { y.lineWidth = lw; y.strokeRect(4 + lw / 2, 4 + lw / 2, n - 8 - lw, n - 8 - lw); }
    const cells = txt.length <= 1 ? [[.5, .5, .74, 1]] : txt.length === 2 ? [[.5, .29, .43, 1], [.5, .71, .43, 1]] : txt.length === 3 ? [[.7, .5, .41, 1.9], [.3, .29, .41, 1], [.3, .71, .41, 1]] : [[.7, .29, .41, 1], [.7, .71, .41, 1], [.3, .29, .41, 1], [.3, .71, .41, 1]];
    y.textAlign = 'center'; y.textBaseline = 'middle'; if (bai) y.globalCompositeOperation = 'destination-out';
    txt.forEach((ch, i) => { const [fx, fy, fs, tall] = cells[i], s = n * fs; y.save(); y.translate(n * fx, n * fy); y.scale(1, tall); y.font = `${s}px ${(E.fonts && (E.fonts.hero || E.fonts.body)) || 'serif'}`; y.lineWidth = s * .035; y.strokeText(ch, 0, s * .03); y.fillText(ch, 0, s * .03); y.restore(); });
    // 印泥不匀、边角磕碰：盖出来的印没有一方是完整的
    y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000';
    for (let i = 0; i < 260; i++){ y.globalAlpha = E.R(.25, .9); y.beginPath(); y.arc(E.rnd() * n, E.rnd() * n, E.R(.5, 2.2), 0, 6.2832); y.fill(); }
    for (let i = 0; i < 9; i++){ const e = E.I(0, 3), p = E.rnd() * n; y.globalAlpha = 1; y.beginPath(); y.arc(e === 0 ? p : e === 1 ? n : e === 2 ? p : 0, e === 0 ? 0 : e === 1 ? p : e === 2 ? n : p, E.R(4, 11), 0, 6.2832); y.fill(); }
    x.globalCompositeOperation = E.dark ? 'source-over' : 'multiply'; x.imageSmoothingQuality = 'high'; x.drawImage(cv, -it.r, -it.r, it.r * 2, it.r * 2); bFree(cv);
  },
  // 贴画：一张自己的透明底图。图还没解出来、或者这台机器上没有这张图，就什么都不画
  sticker(x, it){
    const img = stickImg(it.src); if (!img || !(img.complete && img.naturalWidth)) return;
    const w = it.r * 2, h = w * img.naturalHeight / img.naturalWidth; x.imageSmoothingQuality = 'high'; x.drawImage(img, -w / 2, -h / 2, w, h);
  },
});
// 闲章先搁置（2026-12-12，样子还没想好怎么改）：画法留着，但不进面板的单子，谁也添不到。
