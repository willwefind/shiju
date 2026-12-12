// ════════════════════════════════════════════════════════════════════
//  6b. 选中即改：在内容框 / 标题框里选中几个字，只改这几个字
// ════════════════════════════════════════════════════════════════════
// 内容框仍是朴素的 textarea，没有换成 contenteditable：
// 输入法、粘贴、撤销、iOS 上 shadow DOM 里取选区，contenteditable 样样是坑。
// 样式由右边那张纸实时给你看；框里只在改过的字底下垫一道色线、给选中的字铺一层底。
const PICK_CSS = `
.ta{position:relative;background:var(--field);border-radius:4px}
.ta textarea{position:relative;display:block;background:transparent}
.ta textarea,.ta .bk{font-size:13px;line-height:1.7;letter-spacing:0;text-spacing-trim:space-all;
     text-autospace:no-autospace;white-space:pre-wrap;overflow-wrap:break-word}
.ta .bk{position:absolute;left:0;top:0;bottom:0;overflow:hidden;border:1px solid transparent;pointer-events:none}
.ta .bk div{padding:8px;color:transparent}
.ta .bk .x{background:rgba(214,158,72,.34)}
.ta .bk .m{background:rgba(128,128,128,.55);border-radius:2px}
.ta .bk .m.x{background:rgba(170,140,100,.7)}
.mk [hidden],.pkbox [hidden]{display:none}
.mk{margin-top:8px;border:1px solid var(--line);border-radius:5px;font-size:11px;color:var(--dim)}
.mkh{display:flex;width:100%;align-items:center;gap:8px;border:0;background:transparent;color:var(--fg);font-size:12px;padding:8px 9px;cursor:pointer;text-align:left}
.mkh i{flex:1;min-width:0;font-style:normal;font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkh b{font-weight:400;color:var(--dim);transition:transform .15s}
.mkh[aria-expanded=true] b{transform:rotate(90deg)}
.mkb{padding:2px 9px 10px}
.mkr{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.mkr + .mkr,.mkb > * + *{margin-top:8px}
.mkr input[type=text]{flex:1;min-width:0;border:1px solid var(--line);border-radius:4px;padding:6px 8px;font:12px inherit;color:var(--fg);background:var(--field)}
.mkr button{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:3px;font-size:11px;padding:5px 9px;cursor:pointer}
.mkr button:disabled{opacity:.4;cursor:default}
.mkr button[aria-pressed=true]{background:var(--on-bg);color:var(--on-fg);border-color:var(--on-bg)}
.mkr button.mkname::after{content:' ×';opacity:.55}
.mks{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.mks button{display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid var(--line);background:var(--btn);color:var(--dim);border-radius:4px;font-size:10px;padding:5px 2px 4px;cursor:pointer;min-width:0}
.mks canvas{width:100%;max-width:64px;height:auto;display:block}
.mks button[aria-pressed=true]{outline:2px solid var(--on-bg);outline-offset:1px;color:var(--fg)}
.mkn{margin:0;line-height:1.5}
.pkend{display:flex;justify-content:flex-end;margin-top:9px}
/* 🔒 选区正下方那一段不放能点的东西。手机上选中文字，系统要在那儿放两个把手（安卓的水滴往下挂三四十像素），
   有时候「拷贝 | 全选」那一条也弹在下面 —— 跟「摘」被它盖住是同一回事。
   所以小条的头一行只是一句「只改「…」」（盖住了也不耽误事），能点的页签从第二行起。 */
.pktabs{display:flex;margin-bottom:9px;border:1px solid var(--line);border-radius:4px;overflow:hidden}
.pktabs button{flex:1 1 0;border:0;background:var(--btn);color:var(--dim);font-size:12px;padding:6px 8px;cursor:pointer}
.pktabs button + button{border-left:1px solid var(--line)}
.pktabs button[aria-pressed=true]{background:var(--on-bg);color:var(--on-fg)}
@media (pointer: coarse){ .pick{margin-top:10px} .pkh{min-height:30px} .pktabs button{padding:11px 8px} }
.pick[hidden],.pick [hidden],.pkhint[hidden],.pkhint [hidden]{display:none}
.pick{margin-top:6px}
.pkbox{border:1px solid var(--on-bg);border-radius:5px;padding:9px;background:var(--field)}
.pkh{display:flex;align-items:center;gap:8px;margin-bottom:7px;font-size:11px;color:var(--dim)}
.pkh b{flex:1;min-width:0;font-weight:400;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pkh button,.pkf,.pkend button{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:3px;
     font-size:11px;padding:3px 8px;cursor:pointer;flex:0 0 auto}
.pkh button:disabled,.pkend button:disabled{opacity:.4;cursor:default}
.pkh button[aria-pressed=true]{background:var(--on-bg);color:var(--on-fg);border-color:var(--on-bg)}
.pkinks{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:9px}
.pkinks button{width:20px;height:20px;border-radius:50%;border:1px solid rgba(128,128,128,.4);padding:0;cursor:pointer}
.pkinks button.same{width:auto;height:22px;border-radius:3px;border-color:var(--line);background:var(--btn);
     color:var(--fg);font-size:11px;padding:0 7px}
.pkinks button[aria-pressed=true]{outline:2px solid var(--on-bg);outline-offset:1px}
.pkinks input{width:26px;height:22px;padding:0;border:1px solid var(--line);border-radius:3px;background:var(--btn);cursor:pointer}
.pkf{display:flex;width:100%;margin-top:9px;padding:6px 9px;font-size:14px;text-align:left;align-items:baseline}
.pkf span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pkf i{font-style:normal;font-size:10px;color:var(--dim)}
.pick .flist{margin-top:4px;max-height:216px;overflow:auto;overscroll-behavior:contain}
.pkhint{font-size:11px;color:var(--dim);margin:5px 0 0;line-height:1.5}
.pkhint button{border:0;background:transparent;color:var(--fg);font-size:11px;text-decoration:underline;cursor:pointer;padding:0 0 0 4px}
@media (max-width: 760px){
  .pkinks button{width:28px;height:28px}
  .pkinks button.same{height:30px;padding:0 10px}
  .pkinks input{width:36px;height:30px}
  .pkh button,.pkend button{padding:8px 11px}
  .pkf{padding:11px 9px}
  .mkr button{padding:8px 11px}
  .mkr input[type=text]{padding:9px 8px;font-size:14px}
  .mkh{padding:11px 9px}
}
`;

// 打码那一小块：常驻在内容框下面，平时收着，只露一句「盖着几个名字」。
// 它跟「选中改样式」不是一类东西 —— 名字是记住的、会自己生效的设置，所以得一直看得见正在盖谁；
// 也得能不选字就加一个名字。样子用小图挑：「纸条」「雾」不看一眼不知道长什么样。
const maskHtml = () => `
  <div class="mk" id="mk">
    <button class="mkh" id="mkHead" aria-expanded="false"><span>${t('mask.title')}</span><i id="mkSum"></i><b>›</b></button>
    <div class="mkb" id="mkBody" hidden>
      <div class="mkr"><input type="text" id="mkIn" maxlength="24" placeholder="${t('mask.in')}"><button id="mkAdd">${t('mask.add')}</button></div>
      <div class="mkr" id="mkNames"></div>
      <div class="mkr" id="mkOffRow"><button id="mkOff">${t('mask.off')}</button></div>
      <div class="mks" id="mkStyle">${MASK_STYLES.map(v => `<button data-v="${v}"><canvas width="128" height="52"></canvas><span>${t('mask.' + v)}</span></button>`).join('')}</div>
      <p class="mkn">${t('mask.note')}</p>
    </div>
  </div>`;

// 面板 HTML 里的那一块（摆在内容框下面；选中的是标题时会挪到标题框下面）
const pickHtml = () => `
  <div class="pick" id="pick" hidden>
    <div class="pkbox">
      <div class="pkh"><b id="pkWhat"></b></div>
      <div class="pktabs" id="pkTab"><button data-v="style">${t('pick.tabStyle')}</button><button data-v="mask">${t('pick.tabMask')}</button></div>
      <div id="pkPaneMask" hidden>
        <div class="mkr"><button id="pkMask">${t('pick.mask')}</button><button id="pkMaskAll">${t('pick.maskAll')}</button></div>
        <p class="mkn" style="margin-top:8px;font-size:11px;color:var(--dim)">${t('pick.maskNote')}</p>
      </div>
      <div id="pkPaneStyle">
      <div class="fs">
        <input type="range" id="pkS" min="20" max="140" step="1">
        <input type="number" id="pkSn" min="12" max="300" step="1">
        <span class="sw" id="pkW">
          <button data-v="0">${t('weight.regular')}</button><button data-v="1">${t('weight.medium')}</button><button data-v="2">${t('weight.bold')}</button></span>
      </div>
      <div class="fs" style="margin-top:7px"><span class="val" style="width:auto;text-align:left">${t('pick.alpha')}</span><input type="range" id="pkA" min="5" max="100" step="1"><span class="val" id="pkAv"></span></div>
      <div class="pkinks" id="pkInk"></div>
      <button class="pkf" id="pkF"><span></span><i></i></button>
      <div class="flist" id="pkFl" hidden></div>
      <div class="pkend"><button id="pkClear">${t('pick.clear')}</button></div>
      </div>
    </div>
    <div class="sub" id="pkRest"></div>
  </div>`;

// deps: { mask, st, draw, alive, fillFonts }
//   fillFonts(box, firstLabel, withSys) —— 列出能用的字，跟「标题字体」那一列是同一份
// 返回 { edited(which), refresh(), drop(), dispose() }
function mountPick({ mask, st, draw, alive, fillFonts, reveal }){
  const q = s => mask.querySelector(s);
  const bar = q('#pick'), fl = q('#pkFl'), ta = q('#t'), bk = q('.ta .bk'), bkIn = q('.ta .bk div');
  const FIELDS = {
    body : { el: ta,       spans: 'spans',      size: () => st.fontSize,  weight: () => st.weight,
             after: () => q('.ta'), rest: 'pick.restBody' },
    title: { el: q('#ti'), spans: 'titleSpans', size: () => titleFontSize(st), weight: () => st.titleWeight,
             after: () => q('#ti'), rest: 'pick.restTitle' },
  };
  for (const f of Object.values(FIELDS)) f.last = f.el.value;

  let cur = null;                   // { f, a, b } —— 正在改哪个框的哪一截
  const activeEl = () => mask.getRootNode().activeElement;

  // ── 垫在内容框背后的那层 ───────────────────────────────────────
  const paintBack = () => {
    const text = ta.value, n = text.length;
    const marks = spansToMarks(st.spans, n);
    const hid = maskBits(text, st.spans, maskNamesOf(st));      // 打了码的字（选中打的 + 名字带出来的）：框里垫一块灰
    const on = cur && cur.f === FIELDS.body ? cur : null;
    const picked = i => !!on && i >= on.a && i < on.b;
    bkIn.textContent = '';
    for (let i = 0; i < n;){
      let j = i + 1;
      while (j < n && sameMark(marks[i], marks[j]) && picked(i) === picked(j) && hid[i] === hid[j]) j++;
      const seg = document.createElement('span');
      seg.textContent = text.slice(i, j);
      const styled = marks[i] && Object.keys(marks[i]).some(k => k !== 'mask');
      if (styled) seg.style.boxShadow = `inset 0 -2px 0 ${marks[i].ink ? inkOf(marks[i].ink) : 'rgba(199,113,12,.86)'}`;
      if (hid[i]) seg.className = 'm';
      if (picked(i)) seg.className = hid[i] ? 'm x' : 'x';
      bkIn.append(seg);
      i = j;
    }
    // 收尾垫一个字：末尾那个换行在 div 里不占行，在 textarea 里占，不垫滚到底会差一行
    bkIn.append(document.createTextNode('​'));
    fitBack();
  };
  const fitBack = () => {
    bk.style.width = (ta.clientWidth + 2) + 'px';       // 滚动条出来时 textarea 的字会变窄，跟着它
    bkIn.style.transform = `translateY(${-ta.scrollTop}px)`;
  };

  // ── 选区 ───────────────────────────────────────────────────────
  const read = f => {
    if (!alive() || activeEl() !== f.el) return;        // 焦点在别处（比如正调字号）时，选区原样留着
    const a = f.el.selectionStart, b = f.el.selectionEnd;
    if (a === b){ if (cur) { cur = null; refresh(); } return; }
    if (cur && cur.f === f && cur.a === a && cur.b === b) return;
    cur = { f, a, b }; fl.hidden = true;
    refresh();
  };
  const later = f => () => setTimeout(() => read(f), 0);
  for (const f of Object.values(FIELDS))
    for (const ev of ['select', 'keyup', 'mouseup', 'touchend', 'focus']) f.el.addEventListener(ev, later(f));
  // 拖选拖出框外才松手的，上面那些一个都收不到；手机上拖选区手柄也只有它
  const onSel = () => { for (const f of Object.values(FIELDS)) read(f); };
  document.addEventListener('selectionchange', onSel);
  const drop = () => {
    if (!cur) return false;
    const { f, b } = cur;
    cur = null;
    try { f.el.setSelectionRange(b, b); } catch {}
    refresh();
    return true;
  };
  // 按小条上的按钮别抢走焦点 —— 框里的选区才会一直亮着
  bar.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });

  ta.addEventListener('scroll', fitBack);
  let ro = null;
  try { ro = new ResizeObserver(fitBack); ro.observe(ta); } catch {}

  // ── 改 ─────────────────────────────────────────────────────────
  const put = patch => {
    if (!cur) return;
    st[cur.f.spans] = paintSpans(st[cur.f.spans], cur.f.el.value.length, cur.a, cur.b, patch);
    remember(cur.f);
    refresh(); draw();
  };

  // 撤销/重做回到某一版文字时，把那一版的样式也请回来（textarea 的撤销只管字）
  for (const f of Object.values(FIELDS)) f.past = new Map();
  const remember = f => {
    f.past.delete(f.el.value);
    f.past.set(f.el.value, st[f.spans]);
    if (f.past.size > 300) f.past.delete(f.past.keys().next().value);
  };
  const edited = (which, e) => {
    const f = FIELDS[which], now = f.el.value;
    if (now === f.last) return;
    const back = e && /^history/.test(e.inputType || '') ? f.past.get(now) : null;
    st[f.spans] = back || shiftSpans(st[f.spans], f.last, now, f.el.selectionEnd);
    f.last = now;
    remember(f);
    cur = null;
    refresh();
    read(f);                                            // 撤销之后浏览器可能留着选区
  };
  for (const f of Object.values(FIELDS)) remember(f);

  // ── 小条 ───────────────────────────────────────────────────────
  const setSize = v => {
    const n = Math.max(12, Math.min(300, Math.round(+v)));
    if (n) put({ size: n });
  };
  q('#pkS').oninput  = e => setSize(e.target.value);
  // 数字框边打边生效，但别把人正在敲的半截数字改写掉（想敲 80，先敲到 8）
  q('#pkSn').oninput = e => { if (+e.target.value >= 12) setSize(e.target.value); };
  q('#pkSn').onchange = e => { if (e.target.value !== '') setSize(e.target.value); refresh(); };
  q('#pkA').oninput = e => put({ alpha: +e.target.value >= 100 ? null : +e.target.value / 100 });
  q('#pkW').onclick = e => { const b = e.target.closest('button'); if (b) put({ weight: +b.dataset.v }); };
  q('#pkClear').onclick = () => put({ size: null, font: null, ink: null, weight: null, alpha: null, mask: null });
  // ── 打码 ───────────────────────────────────────────────────────
  // 「打码」只盖选中的这一处；「全文都打」把这几个字记成一个名字：正文、标题、出处里出现几次盖几次，下回打开还记得。
  const pickedWord = () => { if (!cur) return ''; const w = cur.f.el.value.slice(cur.a, cur.b).trim(); return w && w.length <= 24 && !/\n/.test(w) ? w : ''; };
  // 记住的名字（不管这一张盖不盖）。「这一张先不盖名字」只是这一回的事，不记进存储
  const rawNames = () => (Array.isArray(st.maskNames) ? st.maskNames : []).map(n => String(n || '').trim()).filter(Boolean);
  const setNames = list => { st.maskNames = list; setCfg('maskNames', list); refresh(); draw(); };
  const addName = w => { w = String(w || '').trim(); if (!w || w.length > 24 || /\n/.test(w) || rawNames().includes(w)) return false; st.maskNamesOff = false; setNames(rawNames().concat([w])); return true; };
  q('#pkMask').onclick = () => put({ mask: now.mask && !now.mixed.mask ? null : 1 });
  q('#pkMaskAll').onclick = () => addName(pickedWord());
  q('#mkNames').onclick = e => { const b = e.target.closest('button'); if (b) setNames(rawNames().filter(n => n !== b.dataset.n)); };
  q('#mkAdd').onclick = () => { if (addName(q('#mkIn').value)) q('#mkIn').value = ''; };
  q('#mkIn').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); q('#mkAdd').onclick(); } });
  q('#mkOff').onclick = () => { st.maskNamesOff = !st.maskNamesOff; refresh(); draw(); };
  q('#mkStyle').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.maskStyle = b.dataset.v; setCfg('maskStyle', b.dataset.v); refresh(); draw(); };
  let mkOpen = !!cfg('maskOpen');
  q('#mkHead').onclick = () => { mkOpen = !mkOpen; setCfg('maskOpen', mkOpen); refresh(); };
  // 小条的两页：改样式 ／ 打码。停在上回用的那一页
  let tab = cfg('pickTab') === 'mask' ? 'mask' : 'style';
  q('#pkTab').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.v; setCfg('pickTab', tab); fl.hidden = true; refresh(); };
  // 七种码的小样：用面板自己的墨色，照真的画法画三个字那么长的一截
  let thumbStamp = '';
  const paintThumbs = () => {
    const cs = getComputedStyle(q('#mk')), fg = (cs.getPropertyValue('--fg') || '#222').trim(), bg = (cs.getPropertyValue('--btn') || '#fff').trim(), stamp = fg + bg;
    if (stamp === thumbStamp) return; thumbStamp = stamp;
    const keep = MASK_NOW;
    q('#mkStyle').querySelectorAll('button').forEach(b => {
      const cv = b.querySelector('canvas'), x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
      MASK_NOW = { style: b.dataset.v, ground: bg }; drawMask(x, 16, 9, 96, 32, 3, fg, false);
    });
    MASK_NOW = keep;
  };
  const paintMask = () => {
    const names = rawNames(), off = !!st.maskNamesOff, spots = [...(st.spans || []), ...(st.titleSpans || [])].filter(sp => sp && sp.mask).length;
    const sum = [names.length ? (off ? t('mask.sumOff', { n: names.length }) : t('mask.sumNames', { n: names.length })) : '', spots ? t('mask.sumSpots', { n: spots }) : ''].filter(Boolean);
    q('#mkSum').textContent = sum.length ? sum.join(t('mask.sumJoin')) : t('mask.none');
    q('#mkHead').setAttribute('aria-expanded', mkOpen); q('#mkBody').hidden = !mkOpen;
    if (!mkOpen) return;
    paintThumbs();
    q('#mkStyle').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === maskStyleOf(st)));
    const box = q('#mkNames'); box.textContent = ''; box.hidden = !names.length;
    for (const n of names){ const b = document.createElement('button'); b.className = 'mkname'; b.dataset.n = n; b.textContent = n; b.title = t('mask.drop'); box.append(b); }
    q('#mkOffRow').hidden = !names.length; q('#mkOff').setAttribute('aria-pressed', off);
  };
  q('#pkInk').onclick = e => {
    const b = e.target.closest('button'); if (b) put({ ink: b.dataset.v || null });
  };
  q('#pkF').onclick = () => {
    if (fl.hidden){ fillFonts(fl, t('pick.fontSame'), true); markFont(); }
    fl.hidden = !fl.hidden;
  };
  fl.onclick = e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.v) return;
    put({ font: b.dataset.v === 'same' ? null : b.dataset.v });
  };
  const fontLabel = id => {
    const f = FONTS.find(x => x.id === id); if (f) return tName('font', f.id, f.name);
    const m = myFontList().find(x => x.id === id); if (m) return m.name;
    const l = LATIN.find(x => x.id === id); return l ? l.name : id;
  };
  let now = { mixed: {} };
  const markFont = () => fl.querySelectorAll('button').forEach(b =>
    b.setAttribute('aria-pressed', !now.mixed.font && b.dataset.v === (now.font || 'same')));

  function buildInks(){
    const box = q('#pkInk'); box.textContent = '';
    const same = document.createElement('button');
    same.className = 'same'; same.dataset.v = ''; same.textContent = t('pick.inkSame');
    box.append(same);
    for (const i of allInks()){
      const b = document.createElement('button');
      b.dataset.v = i.id; b.style.background = i.c;
      b.title = tName('ink', i.id, i.name); b.setAttribute('aria-label', b.title);
      box.append(b);
    }
    const c = document.createElement('input');
    c.type = 'color'; c.title = t('pick.inkCustom');
    c.oninput = e => put({ ink: e.target.value });
    box.append(c);
  }

  let inkStamp = '';
  function refresh(){
    if (!alive()) return;
    paintBack(); paintMask();
    const n = [...spansOf('body'), ...spansOf('title')].length;
    q('#pkHint').firstChild.textContent = n ? t('pick.hintSome', { n }) : t('pick.hint');
    q('#pkReset').hidden = !n;
    const fresh = bar.hidden && !!cur;
    bar.hidden = !cur; q('#pkHint').hidden = !!cur;
    if (!cur){ fl.hidden = true; return; }

    const { f, a, b } = cur, text = f.el.value;
    if (bar.previousElementSibling !== f.after()) f.after().after(bar);
    // 小条刚冒出来：键盘开着的时候侧栏只剩两三百像素高，它多半在底下看不见 —— 把头上那一截（那句话、页签、头一排按钮）滚出来
    if (fresh && reveal) setTimeout(() => { if (cur) reveal(bar, 10, 150); }, 60);
    now = spanCommon(st[f.spans], text.length, a, b);
    const what = text.slice(a, b).replace(/\s+/g, ' ');
    q('#pkWhat').textContent = t('pick.what', { text: what });
    q('#pkWhat').title = what;
    q('#pkRest').textContent = t(f.rest);
    q('#pkClear').disabled = !now.any;
    q('#pkMask').setAttribute('aria-pressed', !!now.mask && !now.mixed.mask);
    q('#pkMaskAll').disabled = !pickedWord() || rawNames().includes(pickedWord());
    q('#pkTab').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === tab));
    q('#pkPaneStyle').hidden = tab !== 'style'; q('#pkPaneMask').hidden = tab !== 'mask';

    const size = now.mixed.size ? null : (now.size || f.size());
    q('#pkS').value = Math.max(20, Math.min(140, size || f.size()));
    if (activeEl() !== q('#pkSn')) q('#pkSn').value = size == null ? '' : size;
    q('#pkSn').placeholder = t('pick.mixed');
    const w = now.mixed.weight ? null : (now.weight === undefined ? (f.weight() || 0) : now.weight);
    q('#pkW').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === String(w)));

    const al = now.mixed.alpha ? null : Math.round((now.alpha === undefined ? 1 : now.alpha) * 100);
    q('#pkA').value = al == null ? 100 : al; q('#pkAv').textContent = al == null ? t('pick.mixed') : al + '%';

    const stamp = allInks().map(i => i.id + i.c + i.name).join();
    if (stamp !== inkStamp){ inkStamp = stamp; buildInks(); }
    const ink = now.mixed.ink ? null : (now.ink || '');
    q('#pkInk').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === ink));
    const ck = q('#pkInk input');
    if (ink && activeEl() !== ck) ck.value = /^#[0-9a-f]{6}$/i.test(ink) ? ink : inkOf(ink);

    const fs = q('#pkF').firstChild;
    fs.textContent = now.mixed.font ? t('pick.fontMixed') : now.font ? fontLabel(now.font) : t('pick.fontSame');
    fs.style.fontFamily = now.font && !now.mixed.font ? pickStack(now.font, st, 'inherit') : '';
    q('#pkF').lastChild.textContent = t('pick.fontPick');
    markFont();
  }
  const spansOf = which => {
    const f = FIELDS[which];
    return marksToSpans(spansToMarks(st[f.spans], f.el.value.length));
  };
  q('#pkReset').onclick = () => {
    for (const f of Object.values(FIELDS)){ st[f.spans] = []; remember(f); }
    refresh(); draw();
  };

  return { edited, refresh, drop,
           dispose(){ document.removeEventListener('selectionchange', onSel); if (ro) ro.disconnect(); } };
}

