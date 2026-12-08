#!/usr/bin/env node
/* Сборка сайта: node build.js  →  готовый сайт в папке dist/
   Запускается автоматически каждый день (см. .github/workflows/build.yml). */
const fs = require('fs'), path = require('path');
const Holidays = require('date-holidays');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const R = require('./src/render.js');
const CARDS = require('./src/cards.js');
const cfg = require('./config.js');
const TR = require('./data/translations.js');
const C = require('./data/countries.js');
const GREET = require('./data/greetings.js');
const FACTS = require('./data/facts.js');
const WISHES = require('./data/wishes.js');

const OUT = path.join(__dirname, 'dist');
const now = process.env.BUILD_DATE ? new Date(process.env.BUILD_DATE + 'T12:00:00Z') : new Date();
const Y = now.getUTCFullYear(), todayKey = R.pad(now.getUTCMonth() + 1) + '-' + R.pad(now.getUTCDate());
const norm = s => s.replace(/[’‘]/g, "'");
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/* ---------- 1. Праздники по странам ---------- */
const byDate = new Map();      // 'YYYY-MM-DD' → Map(название → [страны])
const skipped = new Map(), failed = [], EN = {};
for (const cc of C.HOLIDAY_COUNTRIES) {
  try {
    const hd = new Holidays(cc, { languages: ['en'] });
    for (const y of [Y, Y + 1]) for (const e of hd.getHolidays(y, 'en')) {
      if (!['public', 'observance', 'optional'].includes(e.type) || /substitute/i.test(e.name)) continue;
      const raw = norm(e.name);
      if (!TR[raw]) { skipped.set(raw, (skipped.get(raw) || new Set()).add(cc)); continue; }
      const name = TR[raw][1] || raw;          // второй элемент (необязательный) — английское название-синоним
      EN[name] = EN[name] || TR[raw];
      const d = new Date(e.date.slice(0, 10) + 'T00:00:00Z');
      const key = d.toISOString().slice(0, 10);
      if (!byDate.has(key)) byDate.set(key, new Map());
      const m = byDate.get(key); if (!m.has(name)) m.set(name, []);
      if (!m.get(name).includes(cc)) m.get(name).push(cc);
    }
  } catch (err) { failed.push(cc); }
}

/* ---------- 2. Переходящие праздники (Пасха, Троица, Масленица, День матери) ---------- */
function fmtUtcMmdd(dt) { return R.pad(dt.getUTCMonth() + 1) + '-' + R.pad(dt.getUTCDate()); }
function addDays(dt, days) { return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + days)); }
function westernEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return R.pad(mo) + '-' + R.pad(da);
}
function orthodoxEasterDate(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const mo = Math.floor((d + e + 114) / 31), da = ((d + e + 114) % 31) + 1;
  return new Date(Date.UTC(y, mo - 1, da + 13));
}
function russianMothersDay(y) {
  // Последнее воскресенье ноября
  const nov30 = new Date(Date.UTC(y, 10, 30));
  const dow = nov30.getUTCDay();
  return fmtUtcMmdd(addDays(nov30, -dow));
}

/* ---------- 3. Данные на 366 дней вперёд ---------- */
const names = [], nameIdx = new Map(), days = {};
const idx = n => { if (!nameIdx.has(n)) { nameIdx.set(n, names.length); names.push([n, EN[n][0]]); } return nameIdx.get(n); };
for (const mmdd of R.ALL) {
  let y = mmdd >= todayKey ? Y : Y + 1;                       // ближайшее наступление этой даты
  if (mmdd === '02-29') while (!isLeap(y)) y++;
  const m = byDate.get(y + '-' + mmdd), day = { y, h: [] };
  if (m) day.h = [...m].sort((a, b) => b[1].length - a[1].length).map(([n, ccs]) => [idx(n), ccs]);
  const g = {};
  const oe = orthodoxEasterDate(y);
  for (const l of R.LANGS) {
    if (GREET[l][mmdd]) g[l] = GREET[l][mmdd];
    if (l === 'ru') {
      if (fmtUtcMmdd(addDays(oe, -49)) === mmdd) g.ru = GREET.movableRu.maslenitsa;
      if (fmtUtcMmdd(addDays(oe, -7)) === mmdd) g.ru = GREET.movableRu.palmSunday;
      if (fmtUtcMmdd(oe) === mmdd) g.ru = GREET.easter.ru;
      if (fmtUtcMmdd(addDays(oe, 39)) === mmdd) g.ru = GREET.movableRu.ascension;
      if (fmtUtcMmdd(addDays(oe, 49)) === mmdd) g.ru = GREET.movableRu.trinity;
      if (russianMothersDay(y) === mmdd && !g.ru) g.ru = GREET.movableRu.mothersDay;
    } else if (westernEaster(y) === mmdd) {
      g.en = GREET.easter.en;
    }
  }
  if (Object.keys(g).length) day.g = g;
  days[mmdd] = day;
}
const facts = FACTS.filter(f => !cfg.onlyCheckedFacts || f.ok).map(({ c, ru, en }) => ({ c, ru, en }));
const cmap = {}; for (const k of Object.keys(C)) if (Array.isArray(C[k]) && k.length === 2) cmap[k] = C[k];
const DATA = { built: now.toISOString().slice(0, 10), days, names, c: cmap, facts, wishes: WISHES };

/* ---------- 4. Страницы ---------- */
const host = cfg.url.replace(/^https?:\/\//, '');
const ver = Date.now().toString(36);
function adSlot(code, t) {
  if (code && code.trim()) return `<div class="ad"><span class="lbl" data-t="ad">${t.ad}</span>${code}</div>`;
  return cfg.adPlaceholders ? `<div class="ad ph"><span class="lbl" data-t="ad">${t.ad}</span><span data-t="adTxt">${t.adTxt}</span></div>` : '';
}
function page(lang, mmdd /* null = главная */) {
  const t = R.T[lang], isIndex = !mmdd, day = mmdd || todayKey;
  const rel = isIndex ? R.indexPath(lang) : R.datePath(lang, mmdd);
  const prefix = '../'.repeat(rel.split('/').length - 1);
  const urlOf = l => cfg.url + '/' + (isIndex ? (l === 'ru' ? '' : l + '/') : R.datePath(l, mmdd));
  const title = isIndex ? t.titleIndex(cfg.name[lang]) : t.titleDate(R.fmtDate(lang, mmdd), cfg.name[lang]);
  const desc = isIndex ? t.descIndex : t.descDate(R.fmtDate(lang, mmdd));
  const dayObj = DATA.days[day] || { y: Y };
  const pageDt = isIndex ? now : new Date(Date.UTC(dayObj.y || Y, +day.slice(0, 2) - 1, +day.slice(3)));
  const wdIdx = pageDt.getUTCDay();
  const PAGE = { lang, date: mmdd, rendered: day, prefix, auto: isIndex && lang === 'ru', site: host, url: cfg.url, names: cfg.name };
  const ogImg = `${cfg.url}/assets/og/${lang}-0.jpg?${ver}`;
  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${R.esc(title)}</title>
<meta name="description" content="${R.esc(desc)}">
<link rel="canonical" href="${urlOf(lang)}">
${R.LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${urlOf(l)}">`).join('\n')}
<meta property="og:title" content="${R.esc(title)}">
<meta property="og:description" content="${R.esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${urlOf(lang)}">
<meta property="og:image" content="${ogImg}">
<meta property="og:image:secure_url" content="${ogImg}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1080">
<meta property="og:image:height" content="1080">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${ogImg}">
<link rel="stylesheet" href="${prefix}assets/fonts.css?${ver}">
<link rel="stylesheet" href="${prefix}assets/style.css?${ver}">
${cfg.ads.head || ''}
</head>
<body>
<div class="topbar"><div class="wrap">
  <div class="seg" id="langSeg" role="group" aria-label="Язык">
    <button data-l="ru">🇷🇺 Рус</button>
    <button data-l="en">🇬🇧 Eng</button>
  </div>
  <div class="font-ctrl">
    <span class="font-lbl" data-t="fontLbl">${R.esc(t.fontLbl)}</span>
    <div class="seg" id="fontSeg" role="group" aria-label="Размер шрифта">
      <button data-f="19">А</button>
      <button data-f="22" style="font-size:1.05rem">А+</button>
      <button data-f="25" style="font-size:1.2rem">А++</button>
    </div>
  </div>
</div></div>
<header>
  <svg class="leaf-bg lb-left" viewBox="0 0 180 180" aria-hidden="true"><path d="M12,168 C26,105 72,56 154,18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><ellipse cx="62" cy="112" rx="28" ry="12" transform="rotate(-35 62 112)" fill="currentColor" opacity=".25"/><ellipse cx="98" cy="76" rx="26" ry="11" transform="rotate(-28 98 76)" fill="currentColor" opacity=".22"/><ellipse cx="132" cy="44" rx="20" ry="9" transform="rotate(-22 132 44)" fill="currentColor" opacity=".2"/><circle cx="48" cy="76" r="10" fill="#d96b86" opacity=".22"/><circle cx="96" cy="42" r="8" fill="#d96b86" opacity=".18"/></svg>
  <svg class="leaf-bg lb-right" viewBox="0 0 180 180" aria-hidden="true"><path d="M12,168 C26,105 72,56 154,18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><ellipse cx="62" cy="112" rx="28" ry="12" transform="rotate(-35 62 112)" fill="currentColor" opacity=".25"/><ellipse cx="98" cy="76" rx="26" ry="11" transform="rotate(-28 98 76)" fill="currentColor" opacity=".22"/><ellipse cx="132" cy="44" rx="20" ry="9" transform="rotate(-22 132 44)" fill="currentColor" opacity=".2"/><circle cx="48" cy="76" r="10" fill="#d96b86" opacity=".22"/><circle cx="96" cy="42" r="8" fill="#d96b86" opacity=".18"/></svg>
  <div class="wrap">
    <a class="brand" id="brand" href="${prefix}${R.indexPath(lang)}">🌸 ${R.esc(cfg.name[lang])}</a>
    <p class="tagline" data-t="tagline">${R.esc(t.tagline)}</p>
    <div class="cal-strip" id="calStrip">${R.calStrip(lang, day, DATA, wdIdx)}</div>
    <nav class="quicknav" aria-label="Быстрый переход">
      <a href="#cardSection">💌 <span data-t="navCard">${R.esc(t.navCard)}</span></a>
      <a href="#gallerySection">🖼️ <span data-t="navGal">${R.esc(t.navGal)}</span></a>
      <a href="#holSection">🎉 <span data-t="navHol">${R.esc(t.navHol)}</span></a>
      <a href="#soonSection">📅 <span data-t="navSoon">${R.esc(t.navSoon)}</span></a>
      <a href="#factSection">🕯️ <span data-t="navFact">${R.esc(t.navFact)}</span></a>
    </nav>
  </div>
</header>
<main class="wrap">
  <section class="box card-box" id="cardSection">
    <div class="step-pill" data-t="step1">${R.esc(t.step1)}</div>
    <h2 data-t="main">${R.esc(t.main)}</h2>
    <div class="catbar" id="catBar" role="tablist">
      <button class="cat on" data-cat="today">🎉 <span data-cat-t="today">${R.esc(t.cats.today)}</span></button>
      <button class="cat" data-cat="morning">🌅 <span data-cat-t="morning">${R.esc(t.cats.morning)}</span></button>
      <button class="cat" data-cat="day">☀️ <span data-cat-t="day">${R.esc(t.cats.day)}</span></button>
      <button class="cat" data-cat="night">🌙 <span data-cat-t="night">${R.esc(t.cats.night)}</span></button>
      <button class="cat" data-cat="soul">💐 <span data-cat-t="soul">${R.esc(t.cats.soul)}</span></button>
    </div>
    <div class="card-frame">
      <img id="mainImg" alt="" width="1080" height="1080">
    </div>
    <p class="hint" data-t="hint">${R.esc(t.hint)}</p>

    <div class="card-tools">
      <button type="button" class="tool-btn" id="wishBtn">🎲 <span data-t="nextWish">${R.esc(t.nextWish)}</span></button>
      <div class="sign-wrap">
        <label class="sign-lbl" for="signInput">✍️ <span data-t="signLbl">${R.esc(t.signLbl)}</span></label>
        <div class="sign-row">
          <input type="text" id="signInput" maxlength="42" placeholder="${R.esc(t.signPh)}" autocomplete="off">
          <button type="button" class="sign-ok" id="signOk">✓ <span data-t="signApply">${R.esc(t.signApply)}</span></button>
          <button type="button" class="sign-clr" id="signClr" title="${R.esc(t.signClear)}" aria-label="${R.esc(t.signClear)}">✕</button>
        </div>
      </div>
    </div>

    <div class="gallery-sub" id="gallerySection">
      <h3 class="gal-title" data-t="gallery">${R.esc(t.gallery)}</h3>
      <div class="gallery" id="gallery"></div>
    </div>

    <div class="share-panel">
      <div class="step-pill step-sage" data-t="step2">${R.esc(t.step2)}</div>
      <div class="msgr-head" data-t="msgrTitle">${R.esc(t.msgrTitle)}</div>
      <div class="msgr" id="msgr"></div>
      <div class="quick-actions">
        <button type="button" class="act-btn act-dl" id="dlBtn">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span data-t="download">${R.esc(t.download)}</span>
        </button>
        <button type="button" class="act-btn act-cp" id="copyBtn">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span data-t="copyImg">${R.esc(t.copyImg)}</span>
        </button>
      </div>
      <p class="msgr-note" data-t="note">${R.esc(t.note)}</p>
    </div>
  </section>

  ${adSlot(cfg.ads.slot1, t)}

  <div id="holWrap">${R.holidaysPanel(lang, day, DATA, prefix, isIndex)}</div>

  ${adSlot(cfg.ads.slot2, t)}

  <div id="factWrap">${R.factPanel(lang, day, DATA)}</div>

  ${adSlot(cfg.ads.slot3, t)}
</main>
<footer>
  <div class="foot-ornament">🌹 ❦ 🌹</div>
  <div data-t="foot">${R.esc(t.foot)}</div>
  <div class="foot-langs">${R.LANGS.map(l => `<a href="${prefix}${isIndex ? R.indexPath(l) : R.datePath(l, mmdd)}" hreflang="${l}">${R.esc(cfg.name[l])}</a>`).join(' · ')}</div>
  <div class="small">Holiday data: <a href="https://github.com/commenthol/date-holidays" rel="nofollow noopener">date-holidays</a>, CC BY-SA 4.0</div>
</footer>
<div class="modal" id="modal" role="dialog" aria-modal="true"><div class="card">
  <p data-t="save">${R.esc(t.save)}</p>
  <img id="modalImg" alt="">
  <button type="button" class="modal-dl" id="modalDlBtn">💾 <span data-t="saveBtn">${R.esc(t.saveBtn)}</span></button>
  <button type="button" class="close" id="closeBtn" data-t="close">${R.esc(t.close)}</button>
</div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<canvas id="cv" width="1080" height="1080" style="display:none"></canvas>
<script>window.PAGE=${JSON.stringify(PAGE)};</script>
<script src="${prefix}assets/data.js?${ver}"></script>
<script src="${prefix}assets/render.js?${ver}"></script>
<script src="${prefix}assets/cards.js?${ver}"></script>
<script src="${prefix}assets/app.js?${ver}"></script>
</body>
</html>
`;
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  return urlOf(lang);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets/fonts'), { recursive: true });
const urls = [];
for (const lang of R.LANGS) { urls.push(page(lang, null)); for (const mmdd of R.ALL) urls.push(page(lang, mmdd)); }

/* ---------- 5. Общие файлы и картинки открыток (OpenGraph для Telegram / WhatsApp / MAX) ---------- */
fs.writeFileSync(path.join(OUT, 'assets/data.js'), 'window.DATA=' + JSON.stringify(DATA) + ';');
for (const f of ['render.js', 'cards.js', 'app.js', 'style.css']) fs.copyFileSync(path.join(__dirname, 'src', f), path.join(OUT, 'assets', f));
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF,U+FFFD';
const CYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
let css = '';
for (const [fam, pkg, weights] of [['Lobster', 'lobster', [400]], ['Caveat', 'caveat', [700]], ['Nunito', 'nunito', [600, 800, 900]]])
  for (const w of weights) for (const [sub, range] of [['cyrillic', CYR], ['latin', LATIN]]) {
    const f = `${pkg}-${sub}-${w}-normal.woff2`;
    const srcPath = path.join(__dirname, 'node_modules/@fontsource', pkg, 'files', f);
    fs.copyFileSync(srcPath, path.join(OUT, 'assets/fonts', f));
    GlobalFonts.registerFromPath(srcPath, fam);
    css += `@font-face{font-family:${fam};font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${f}) format("woff2");unicode-range:${range}}\n`;
  }
fs.writeFileSync(path.join(OUT, 'assets/fonts.css'), css);

// Рендерим реальные JPEG-открытки (1080×1080) для каждого из 12 дизайнов, чтобы мессенджеры показывали большую картинку!
const ogDir = path.join(OUT, 'assets/og');
fs.mkdirSync(ogDir, { recursive: true });
const ogCanvas = createCanvas(1080, 1080);
const baseSeed = Y * 1000 + now.getUTCMonth() * 40 + now.getUTCDate();
const todayDayInfo = days[todayKey] || { h: [] };
for (const lang of R.LANGS) {
  const t = R.T[lang];
  const badge = R.fmtDate(lang, todayKey);
  const special = todayDayInfo.g && todayDayInfo.g[lang];
  const dayTitle = special || t.week[now.getUTCDay()];
  const shareDir = path.join(OUT, lang === 'ru' ? 'card' : `${lang}/card`);
  fs.mkdirSync(shareDir, { recursive: true });

  const ogPool = (special && WISHES[lang].holiday) ? WISHES[lang].holiday : WISHES[lang].general;
  CARDS.TPL.forEach((tpl, i) => {
    const wish = ogPool[(i + now.getUTCDate()) % ogPool.length];
    const tt = i % 2 && !special ? t.morning : dayTitle;
    CARDS.drawCardToCanvas(ogCanvas, tpl, tt, wish, baseSeed * 13 + i * 7, badge, '', host);
    const buf = ogCanvas.toBuffer('image/jpeg', 90);
    fs.writeFileSync(path.join(ogDir, `${lang}-${i}.jpg`), buf);

    const cardUrl = `${cfg.url}/${lang === 'ru' ? '' : lang + '/'}card/${i}.html`;
    const imgUrl = `${cfg.url}/assets/og/${lang}-${i}.jpg?${ver}`;
    const targetRel = `../index.html#c=${i}`;
    // Без meta-refresh! Так бот Telegram/WhatsApp/MAX не уходит редиректом и всегда показывает большую картинку og:image,
    // а живых пользователей JS мгновенно переводит на сайт с выбранной открыткой.
    const shareHtml = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<title>${R.esc('🌹 ' + tt + ' — ' + cfg.name[lang])}</title>
<meta name="description" content="${R.esc(wish)}">
<meta property="og:site_name" content="${R.esc(cfg.name[lang])}">
<meta property="og:title" content="${R.esc('🌹 ' + tt)}">
<meta property="og:description" content="${R.esc(wish)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${cardUrl}">
<meta property="og:image" content="${imgUrl}">
<meta property="og:image:secure_url" content="${imgUrl}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1080">
<meta property="og:image:height" content="1080">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${R.esc('🌹 ' + tt)}">
<meta name="twitter:description" content="${R.esc(wish)}">
<meta name="twitter:image" content="${imgUrl}">
<script>location.replace(${JSON.stringify(targetRel)});</script>
</head>
<body style="font-family:sans-serif;text-align:center;padding:40px;background:#f6f2eb">
<p><img src="${imgUrl}" alt="${R.esc(tt)}" style="max-width:420px;width:100%;border-radius:16px"></p>
<p><a href="${targetRel}" style="font-size:20px;font-weight:bold;color:#b52d50">${R.esc(cfg.name[lang])} →</a></p>
</body>
</html>`;
    fs.writeFileSync(path.join(shareDir, `${i}.html`), shareHtml);
  });
}
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => `<url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${cfg.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
if (cfg.adsTxt && cfg.adsTxt.trim()) fs.writeFileSync(path.join(OUT, 'ads.txt'), cfg.adsTxt.trim() + '\n');

/* ---------- 6. Отчёт ---------- */
const withHol = R.ALL.filter(k => days[k].h.length).length;
console.log(`Готово: ${urls.length} страниц, дата сборки ${DATA.built}`);
console.log(`Праздники: ${names.length} названий, дней с праздниками: ${withHol} из 366`);
console.log(`Приметы: ${facts.length}` + (cfg.onlyCheckedFacts ? ' (только проверенные)' : ` (из них проверено: ${FACTS.filter(f => f.ok).length})`));
if (failed.length) console.log('Не удалось загрузить страны:', failed.join(', '));
if (skipped.size) console.log(`Пропущено без перевода (${skipped.size}):\n  ` + [...skipped].map(([n, s]) => `${n} [${[...s].join(',')}]`).join('\n  '));
