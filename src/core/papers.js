// ════════════════════════════════════════════════════════════════════
//  3. 纸：内置的全部用代码生成，不带素材；用户自己的纸另存
// ════════════════════════════════════════════════════════════════════
// 核心边界：这一层允许摸的外部名字只有 cfg/setCfg、PLATFORM 和存储层的 packDb*
// （myPaper 读 cfg；素材包存哪由存储层说了算；造图走 PLATFORM.image）。
// 纸的 id：内置的（rice…）、pk:素材包、my:自己导的图，或者直接是一个颜色 #rrggbb（纯色纸）。
// wash = 三层云斑的强度。给大了纸会花成做旧咖啡渍，深色纸尤其敏感，所以逐种调。
const PAPERS = {
  rice : { name:'宣纸', base:'#f7f5f0', fiber:'rgba(120,105,80,.28)', fibers:240, grain:8, wash:[.15,.11,.09] },
  cream: { name:'米黄', base:'#f4ecd9', fiber:'rgba(150,125,80,.16)', fibers:90,  grain:6, wash:[.07,.06,.06] },
  kraft: { name:'牛皮', base:'#cdaa82', fiber:'rgba(105, 70, 38,.20)', fibers:200, grain:7, wash:[.05,.05,.05] },
  linen: { name:'布纹', base:'#f2efe6', fiber:'rgba(120,110,90,.12)', fibers:40,  grain:5, wash:[.06,.06,.07], weave:true },
  // flat = 一点纹理都不加。纯黑就该是纯黑，加了云斑和草屑反而脏。
  black: { name:'纯黑', base:'#000000', flat:true },
};

// 纯色纸：纸的 id 就是那个颜色
const isSolid = id => typeof id === 'string' && /^#[0-9a-f]{6}$/i.test(id);
// 面板上现成摆着的几样纯色（名字在词典里：paper.solid_<名>）。别的颜色用取色器调
const SOLID_PRESETS = [['#ffffff', 'white'], ['#f6f1e7', 'ivory'], ['#e8e6e1', 'mist'], ['#f3e1e1', 'blush'],
                       ['#dfe7ee', 'sky'], ['#e2eadf', 'sage'], ['#1f2a40', 'navy'], ['#5b2230', 'wine']];

function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

function blobLayer(w, h, cell, rnd){
  const sw = Math.max(2, Math.ceil(w/cell)), sh = Math.max(2, Math.ceil(h/cell));
  const c = PLATFORM.canvas(sw, sh);
  const ctx = c.getContext('2d'), img = ctx.createImageData(sw, sh);
  for (let i = 0; i < sw*sh; i++){
    const v = 128 + (rnd()-0.5)*255;
    img.data[i*4] = img.data[i*4+1] = img.data[i*4+2] = v; img.data[i*4+3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const paperCache = new Map();
function makePaper(kind, w, h, seedShift){
  const key = `${kind}:${w}x${h}:${seedShift || 0}`;
  if (paperCache.has(key)) return paperCache.get(key);
  if (paperCache.size > 24) paperCache.clear();          // 多页 × 多尺寸，别无限涨
  const spec = isSolid(kind) ? { base: kind, flat: true } : (PAPERS[kind] || PAPERS.rice);
  // 每一页的纸纹都不一样（真的一叠纸就是这样），但同一页每次重画都一样
  const rnd = mulberry32(0x5E1F + kind.length*977 + kind.charCodeAt(0)*13 + (seedShift || 0)*7919);
  const cv = PLATFORM.canvas(w, h);
  const ctx = cv.getContext('2d');

  ctx.fillStyle = spec.base; ctx.fillRect(0, 0, w, h);
  if (spec.flat){ paperCache.set(key, cv); return cv; }

  // soft-light 而不是 overlay：overlay 会把中间调对比拉爆，纸就花了
  ctx.globalCompositeOperation = 'soft-light';
  const wash = spec.wash || [.15, .11, .09];
  [[110, wash[0]], [30, wash[1]], [9, wash[2]]].forEach(([cell, alpha]) => {
    ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(blobLayer(w, h, cell, rnd), 0, 0, w, h);
  });
  ctx.globalAlpha = spec.grain / 100;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(blobLayer(w, h, 1.6, rnd), 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true;

  // 织纹：不能画连续直线 —— 规则栅格在任何缩放比例下都起摩尔纹，缩略图上就成了方格纸
  if (spec.weave){
    ctx.lineWidth = 1; ctx.lineCap = 'butt';
    for (let y = 0; y < h; y += 3){
      let x = rnd()*6;
      while (x < w){
        const seg = 3 + rnd()*11;
        ctx.strokeStyle = `rgba(150,142,124,${(.035 + rnd()*.045).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(x, y+.5); ctx.lineTo(Math.min(w, x+seg), y+.5); ctx.stroke();
        x += seg + 1 + rnd()*5;
      }
    }
    for (let x = 0; x < w; x += 3){
      let y = rnd()*6;
      while (y < h){
        const seg = 3 + rnd()*11;
        ctx.strokeStyle = `rgba(150,142,124,${(.030 + rnd()*.040).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(x+.5, y); ctx.lineTo(x+.5, Math.min(h, y+seg)); ctx.stroke();
        y += seg + 1 + rnd()*5;
      }
    }
  }

  ctx.strokeStyle = spec.fiber; ctx.lineCap = 'round';
  for (let i = 0; i < spec.fibers; i++){
    const x = rnd()*w, y = rnd()*h, len = 4 + rnd()*26, ang = rnd()*Math.PI*2;
    ctx.lineWidth = rnd() < .18 ? 1.7 : 0.9;
    ctx.globalAlpha = .25 + rnd()*.65;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(ang)*len*.6 + (rnd()-.5)*7,
                         y + Math.sin(ang)*len*.6 + (rnd()-.5)*7,
                         x + Math.cos(ang)*len,     y + Math.sin(ang)*len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const g = ctx.createRadialGradient(w/2, h/2, Math.min(w,h)*.32, w/2, h/2, Math.max(w,h)*.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,78,58,.09)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  paperCache.set(key, cv);
  return cv;
}

const myPaperImgs = new Map();
function myPaper(id){
  if (myPaperImgs.has(id)) return myPaperImgs.get(id);
  const rec = cfg('myPapers').find(p => p.id === id);
  if (!rec) return null;
  const img = PLATFORM.image(); img.src = rec.data;
  myPaperImgs.set(id, img);
  return img;
}

// ── 素材包：横竖成对，按当前版式自动取对应那张 ──────────────────────
// 3MB 的图不塞进脚本本体（脚本会被注入到你打开的每一个网页），而是导入一次存起来：
//   有油猴存储 → 存油猴（跨网站共享，导完就等于常驻在插件里）
//   没有（酒馆、iPhone）→ 存这个网站的 IndexedDB（localStorage 只有 5MB，一包都未必塞得下）
// 一包一包地并存：每一套记着自己是哪一包的（pack / packName），同一包再导一次＝整包换新，
// 别的包一动不动。🔒 以前导新包会把旧的整个顶掉，还不吭声 —— 人的东西不能被这样清掉。
let _packs = null, _stored = null, _loading = null;
const packListeners = new Set();
const onPacks = fn => { packListeners.add(fn); return () => packListeners.delete(fn); };
function packsChanged(){ _packs = null; packImgs.clear(); meanCache.clear(); for (const fn of packListeners) try { fn(); } catch {} }
// 存着的那些。IndexedDB 是异步的：还没读出来的时候先拿 localStorage 里早先存的垫着
function storedPacks(){
  if (_stored) return _stored;
  _stored = cfg('packs') || [];
  if (PACK_IDB) packsLoad();
  return _stored;
}
function packsLoad(){
  if (_loading) return _loading;
  if (!PACK_IDB){ storedPacks(); return (_loading = Promise.resolve(_stored)); }
  const legacy = cfg('packs') || [];
  if (!_stored) _stored = legacy;
  return (_loading = packDbGet().then(v => {
    const have = Array.isArray(v) ? v : [];
    _stored = have.concat(legacy.filter(s => !have.some(x => x.key === s.key)));
    // 搬家：早先塞在 localStorage 里的，挪进 IndexedDB，腾出 localStorage 给设置
    if (legacy.length) packDbPut(_stored).then(() => setCfg('packs', null)).catch(() => {});
    packsChanged();
    return _stored;
  }).catch(() => _stored));
}
// 存下来。返回存没存住：存不住也先留在内存里，这次照样能用
async function packsSave(list){
  _stored = list;
  if (PACK_IDB){
    try { await packDbPut(list); if (cfg('packs')) setCfg('packs', null); return true; }
    catch (e){ console.warn('[拾句] 素材包存不进 IndexedDB：', e && e.message); }
  }
  return setCfg('packs', list);
}
// 嵌入方登记的「URL 素材包」：图是页面同源的静态文件（比如阅读器 vendor 下的
// 40 张 webp），不进存储、不占配额，选纸那一刻浏览器才去取。与存储包并列出现；
// key 撞了存储包优先（packSet 找先出现的）。重复登记 = 整体替换，幂等。
let _urlPacks = [];
function registerUrlPack(sets){
  _urlPacks = (Array.isArray(sets) ? sets : [])
    .filter(s => s && s.key && (s.portrait || s.landscape));
  _packs = null; packImgs.clear(); meanCache.clear();
  return _urlPacks.length;
}
const packs = () => (_packs || (_packs = storedPacks().concat(_urlPacks)));
// 按包分好：[{ id, name, sets, url }]。早先导的没记包名，归成一包（id 为空）
function packGroups(){
  const out = [], by = new Map();
  for (const s of storedPacks()){
    const id = s.pack || '';
    if (!by.has(id)){ const g = { id, name: s.packName || '', sets: [], url: false }; by.set(id, g); out.push(g); }
    by.get(id).sets.push(s);
  }
  if (_urlPacks.length) out.push({ id: '', name: '', sets: _urlPacks, url: true });
  return out;
}
async function removePack(id){
  await packsLoad();
  const next = storedPacks().filter(s => (s.pack || '') !== id), n = storedPacks().length - next.length;
  removePack.persisted = await packsSave(next);
  packsChanged();
  return n;
}
const packSet = key => packs().find(s => s.key === key);
const packImgs = new Map();
function packImg(key, orient){
  const id = key + ':' + orient;
  if (packImgs.has(id)) return packImgs.get(id);
  const s = packSet(key); if (!s) return null;
  const img = PLATFORM.image();
  // 只给了一个方向、写着 turn 的：另一个方向拿它转 90°（画的时候转，不多存一张）
  if (!s[orient] && s.turn === orient){ img._turn = true; img.src = s[orient === 'landscape' ? 'portrait' : 'landscape']; }
  else img.src = s[orient] || s.portrait || s.landscape;
  packImgs.set(id, img);
  return img;
}

// 一张纸的代表色 —— 用来给它配墨。lightAdj 是「调完亮度之后」的样子。
const meanCache = new Map();
function paperMean(paperId, lightAdj){
  const base = paperMeanRaw(paperId);
  return lightAdj ? shade(base, lightAdj / 100) : base;
}
function paperMeanRaw(paperId){
  if (meanCache.has(paperId)) return meanCache.get(paperId);
  let rgb = [247, 245, 240];
  if (paperId.startsWith('pk:')){
    const s = packSet(paperId.slice(3));
    if (s && s.mean) rgb = s.mean;
  } else if (paperId.startsWith('my:')){
    const img = myPaper(paperId.slice(3));
    if (img && img.complete && img.naturalWidth){
      const c = PLATFORM.canvas(1, 1);
      const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data; rgb = [d[0], d[1], d[2]];
    } else return rgb;                       // 还没解码完，先别记进缓存
  } else if (isSolid(paperId)){
    rgb = hex2rgb(paperId);
  } else if (PAPERS[paperId]){
    rgb = hex2rgb(PAPERS[paperId].base);
  }
  meanCache.set(paperId, rgb);
  return rgb;
}
function drawCover(ctx, src, w, h){
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  if (!sw || !sh) return false;
  if (src._turn){      // 转 90° 铺满：转过去以后宽高对调
    const s = Math.max(w/sh, h/sw);
    ctx.save(); ctx.translate(w/2, h/2); ctx.rotate(Math.PI/2); ctx.drawImage(src, -sw*s/2, -sh*s/2, sw*s, sh*s); ctx.restore();
    return true;
  }
  const s = Math.max(w/sw, h/sh);
  ctx.drawImage(src, (w - sw*s)/2, (h - sh*s)/2, sw*s, sh*s);
  return true;
}


// 装素材包。抽成独立函数，好让自测直接喂真文件进来验（不用去点文件选择框）。
// opt.warm === false：装完**不**预解码。
// 🔴 预热那一步在浏览器里是必要的（导完包马上点纸，不预热会点开一张白的），
//    但它的代价是把 20 套 × 竖横两版 = 40 张 2160×2700 全解进内存 ≈ 930MB。
//    服务端（MCP）没人点纸，只在真要画的那一刻取一张，所以让它能关掉。
async function installPack(text, opt = {}){
  const data = JSON.parse(text);
  const id = String(data.id || data.name || 'pack').slice(0, 80), name = String(data.name || id).slice(0, 60);
  const sets = (data.sets || []).filter(s => s && s.key && (s.portrait || s.landscape)).map(s => ({ ...s, pack: id, packName: name }));
  if (!sets.length) throw new Error('这个文件里没有可用的信纸');
  // 并进去：同一包的旧版整包拿掉，别的包里撞了 key 的那几套让给新的，其余都留着
  await packsLoad();
  const keys = new Set(sets.map(s => s.key));
  const next = storedPacks().filter(s => (s.pack || '') !== id && !keys.has(s.key)).concat(sets);
  // 先把这一份记在内存里，再谈存不存得下 —— 存不下也不该让刚导进来的纸当场消失。
  // 存不下的话回头告诉用户「这次能用，下次还得再导」。
  installPack.persisted = await packsSave(next); installPack.packName = name;
  packsChanged();                                         // 重算合并视图（存储包 + URL 包）
  // 等图真的解码完再说「装好了」，不然点开一张纸是白的
  if (opt.warm !== false)
    await Promise.all(sets.flatMap(s => ['portrait','landscape'].map(o => new Promise(r => {
      const im = packImg(s.key, o); if (!im || im.complete) return r();
      im.onload = r; im.onerror = r;
    }))));
  return sets.length;
}
