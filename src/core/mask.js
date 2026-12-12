// ════════════════════════════════════════════════════════════════════
//  4c. 打码：有些字不给人看
// ════════════════════════════════════════════════════════════════════
// 两种来路：
//   选中打码 —— 局部样式里多一项 mask（跟字号、颜色一样，存的是原文下标）；
//   名字打码 —— st.maskNames = ['某个名字', …]，正文、标题、出处里出现几次盖几次。
//
// 🔒 打了码的字，**根本不画**。不是先画出来再拿东西盖住：
//    排版之前（maskView）就把它们一个换一个地换成占位符「〓」，后头排版、画图、盲盒里的回声和淡字，
//    拿到手的都是换过的字 —— 原字到不了任何一块画布上。
//    所以雾、马赛克这些样式也不是从原字糊出来的（糊出来的字认真去解是解得回来的），是凭空画的。
//    图上唯一透出去的，是这里盖了几个字。
// 占位符用「〓」（下駄记号）：铅字时代，缺字的地方就拿一块倒过来的铅字垫着，印出来是这两道杠 ——
//    它本来就是「此处有字，不给你看」。它是全角的，每款中文字都按一个字宽排，换上去版面不动；
//    哪个地方漏了没照样式画，露出来的也是它，不是原字。
const MASK_CH = '〓';
const MASK_STYLES = ['bar', 'scribble', 'tape', 'fog', 'mosaic', 'box', 'cross'];
// 这一张正在用哪种样式、底是什么颜色（纸条、马赛克要拿底色来调）。renderPage / renderBlind 开画之前设好。
let MASK_NOW = { style: 'bar', ground: '#f4f0e6' };

// maskNamesOff ＝「这一张先不盖名字」：记住的名字还在，只是这一回不盖（面板上那颗按钮；不进存储）
const maskNamesOf = st => (st.maskNamesOff || !Array.isArray(st.maskNames) ? [] : st.maskNames).map(n => (typeof n === 'string' ? n.trim() : '')).filter(Boolean);
// 这一串字里，哪几个要盖。spans 里带 mask 的那几截 + 名字出现的每一处（英文不分大小写）
function maskBits(str, spans, names){
  const m = new Array(str.length).fill(false);
  for (const sp of Array.isArray(spans) ? spans : []) if (sp && sp.mask) for (let i = Math.max(0, sp.s | 0); i < Math.min(str.length, sp.e | 0); i++) m[i] = true;
  const low = str.toLowerCase(), fold = low.length === str.length;
  for (const n of names || []){
    const hay = fold ? low : str, pin = fold ? n.toLowerCase() : n; if (!pin || pin.length !== n.length && fold) continue;
    for (let at = hay.indexOf(pin); at >= 0; at = hay.indexOf(pin, at + pin.length)) for (let i = at; i < at + pin.length; i++) m[i] = true;
  }
  return m;
}
// 一个换一个：长度不变，下标不动（局部样式、盲盒的 at 都靠下标）。只有换行留着 —— 分段靠它。
// 空格也盖：电话号码「138 0000 1234」要是只盖数字，三段一露，一眼就知道是个手机号。
const maskApply = (str, bits) => { let out = ''; for (let i = 0; i < str.length; i++) out += bits[i] && str[i] !== '\n' && str[i] !== '\r' ? MASK_CH : str[i]; return out; };
const maskStrip = spans => (Array.isArray(spans) ? spans : []).map(sp => { if (!sp || !sp.mask) return sp; const { mask, ...rest } = sp; return Object.keys(rest).length > 2 ? rest : null; }).filter(Boolean);

// 排版和画图看到的那一份。没有要盖的就原样还回去（同一个对象，一个像素不动）。
function maskView(st){
  if (!st || st.masked) return st;
  const names = maskNamesOf(st), has = sp => Array.isArray(sp) && sp.some(q => q && q.mask);
  if (!names.length && !has(st.spans) && !has(st.titleSpans)) return st;
  const text = st.text || '', title = st.title || '', source = st.source || '';
  const bt = maskBits(text, st.spans, names), bi = maskBits(title, st.titleSpans, names), bs = maskBits(source, null, names);
  if (!bt.some(Boolean) && !bi.some(Boolean) && !bs.some(Boolean)) return st;
  // 盲盒里钉住的主角、巨字是按「字」记的：一起换，不然一打码主角就找不着，整张换一张脸
  const pin = (t, src, bits) => { const at = t ? src.indexOf(t) : -1; return at < 0 ? t : maskApply(t, bits.slice(at, at + t.length)); };
  let blind = st.blind;
  if (blind && (blind.hero || blind.word)){
    blind = { ...blind };
    if (blind.hero && blind.hero.t) blind.hero = { ...blind.hero, t: blind.hero.title ? pin(blind.hero.t, title, bi) : pin(blind.hero.t, text, bt) };
    if (blind.word) blind.word = pin(blind.word, text, bt);
  }
  return { ...st, text: maskApply(text, bt), title: maskApply(title, bi), source: maskApply(source, bs),
           spans: maskStrip(st.spans), titleSpans: maskStrip(st.titleSpans), blind, masked: true };
}
const maskStyleOf = st => (MASK_STYLES.includes(st && st.maskStyle) ? st.maskStyle : 'bar');

// ── 画 ──────────────────────────────────────────────────────────────
// (x, y, w, h) 是这几个字本来占的那一条：横排时 h ＝ 字号、w ＝ 这一截的宽；竖排（vertical）时 w ＝ 字号、h ＝ 这一截的长。
// n ＝ 盖了几个字（□□、×× 一个字一个记号）。color ＝ 这几个字本来的墨色。
// 毛边、抖动都从位置算种子：同一张图重画多少遍都是同一个样子。
const maskMix = (a, b, t) => { const p = c => /^#[0-9a-f]{6}$/i.test(c) ? hex2rgb(c) : (String(c).match(/\d+(\.\d+)?/g) || [128, 128, 128]).slice(0, 3).map(Number), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const maskFontPx = ctx => { const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font || ''); return m ? +m[1] : 16; };
function drawMask(ctx, x, y, w, h, n, color, vertical, alpha){
  const L = vertical ? h : w, S = vertical ? w : h; if (!(L > 0 && S > 0)) return;
  const rnd = mulberry32((Math.round(x * 7) ^ Math.round(y * 131) ^ Math.round(L * 17) ^ 0x51ed) | 0), R = (a, b) => a + (b - a) * rnd();
  const style = MASK_NOW.style, ground = MASK_NOW.ground;
  n = Math.max(1, Math.round(n || L / S));
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha *= alpha;
  if (vertical){ ctx.translate(x + w, y); ctx.rotate(Math.PI / 2); } else ctx.translate(x, y);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const y0 = S * .1, y1 = S * .97;      // 汉字的字面大致落在字框的这一段
  if (style === 'scribble'){
    // 涂抹：记号笔来回划几道，起落不齐，中间露一点纸
    const rows = 5, lw = S * .155; ctx.lineWidth = lw; ctx.globalAlpha *= .93; ctx.beginPath();
    for (let i = 0; i < rows; i++){
      const yy = y0 + lw * .5 + (y1 - y0 - lw) * i / (rows - 1) + R(-.02, .02) * S, a = -R(.02, .16) * S, b = L + R(.02, .16) * S, tilt = R(-.03, .03) * S;
      if (!i) ctx.moveTo(a, yy - tilt); else ctx.lineTo(i % 2 ? b : a, yy + (i % 2 ? tilt : -tilt));
      ctx.lineTo(i % 2 ? a : b, yy + (i % 2 ? -tilt : tilt));
    }
    ctx.stroke();
  } else if (style === 'tape'){
    // 纸条：贴上去的一小条纸，两头是撕出来的锯齿，贴得稍微有点歪
    const a = -S * R(.1, .2), b = L + S * R(.1, .2), t0 = -S * .02, t1 = S * 1.06, teeth = 7, th = (t1 - t0) / teeth, d = S * .05;
    ctx.translate(L / 2, S / 2); ctx.rotate(R(-.014, .014)); ctx.translate(-L / 2, -S / 2);
    const shape = () => { ctx.beginPath(); ctx.moveTo(a, t0); ctx.lineTo(b, t0); for (let i = 0; i < teeth; i++){ ctx.lineTo(b - d, t0 + th * (i + .5)); ctx.lineTo(b, t0 + th * (i + 1)); } ctx.lineTo(a, t1); for (let i = teeth - 1; i >= 0; i--){ ctx.lineTo(a + d, t0 + th * (i + .5)); ctx.lineTo(a, t0 + th * i); } ctx.closePath(); };
    ctx.save(); ctx.translate(0, S * .035); ctx.fillStyle = 'rgba(0,0,0,.13)'; shape(); ctx.fill(); ctx.restore();
    ctx.fillStyle = maskMix(ground, color, .17); shape(); ctx.fill();
    ctx.fillStyle = maskMix(ground, color, .24); for (let i = 0; i < 3; i++) ctx.fillRect(a + d, t0 + (t1 - t0) * R(.12, .88), b - a - d * 2, Math.max(.6, S * .012));
  } else if (style === 'fog'){
    // 雾：这里起了一团雾。不是把字糊掉 —— 底下没有字
    const k = Math.max(3, Math.round(L / S * 2.4));
    for (let i = 0; i < k; i++){
      const cx = L * (i + .5) / k + R(-.12, .12) * S, cy = S * R(.42, .64), r = S * R(.5, .78), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, maskMix(ground, color, .86)); g.addColorStop(.45, maskMix(ground, color, .7)); g.addColorStop(1, maskMix(ground, color, .7).replace('rgb(', 'rgba(').replace(')', ',0)'));
      ctx.globalAlpha *= 1; ctx.fillStyle = g; ctx.save(); ctx.globalAlpha *= .62; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.restore();
    }
  } else if (style === 'mosaic'){
    // 马赛克：一格一格的深浅是掷出来的，不是从字上取的
    const rows = 4, c = (y1 - y0 + S * .06) / rows, cols = Math.max(1, Math.round(L / c)), cw = L / cols, top = y0 - S * .03;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++){
      const t = Math.min(.92, Math.max(.1, (j === 0 || j === rows - 1 ? .3 : .5) + R(-.3, .36)));
      ctx.fillStyle = maskMix(ground, color, t); ctx.fillRect(i * cw - .3, top + j * c - .3, cw + .6, c + .6);
    }
  } else if (style === 'box' || style === 'cross'){
    // 阙文：古书里缺了的字，校书的人画一个方框「□」；不便说的名字，写「××」。一个字一个
    const cw = L / n, a = Math.min(cw, S) * (style === 'box' ? .72 : .5), lw = Math.max(1, S * (style === 'box' ? .05 : .075)); ctx.lineWidth = lw;
    for (let i = 0; i < n; i++){
      const cx = cw * (i + .5), cy = S * .535;
      if (style === 'box') ctx.strokeRect(cx - a / 2, cy - a / 2, a, a);
      else { ctx.beginPath(); ctx.moveTo(cx - a / 2, cy - a / 2); ctx.lineTo(cx + a / 2, cy + a / 2); ctx.moveTo(cx + a / 2, cy - a / 2); ctx.lineTo(cx - a / 2, cy + a / 2); ctx.stroke(); }
    }
  } else {
    // 墨条：一笔浓墨盖过去。上下不是直的，两头是笔锋带出来的毛边
    const a = -S * R(0, .035), b = L + S * R(0, .035), steps = Math.max(4, Math.round(L / S * 3)), j = S * .014;
    ctx.beginPath(); ctx.moveTo(a, y0 + R(-j, j));
    for (let i = 1; i <= steps; i++) ctx.lineTo(a + (b - a) * i / steps, y0 + R(-j, j));
    for (let i = 1; i <= 4; i++) ctx.lineTo(b + R(-.035, .03) * S, y0 + (y1 - y0) * i / 4);
    for (let i = steps - 1; i >= 0; i--) ctx.lineTo(a + (b - a) * i / steps, y1 + R(-j, j));
    for (let i = 3; i >= 1; i--) ctx.lineTo(a + R(-.03, .035) * S, y0 + (y1 - y0) * i / 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
