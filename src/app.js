/* Работает в браузере: рендер открыток через CARDS, отправка в мессенджеры, подпись, язык, шрифт. */
(function () {
  const P = window.PAGE, D = window.DATA, T = R.T, C = window.CARDS;
  const $ = id => document.getElementById(id);
  let lang = P.lang, sel = 0, cat = 'today', wishShift = 0, imgs = [], titles = [], wishesUsed = [], toastTimer = null;
  let currentFile = null;

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) { return null; }
  }

  const now = new Date();
  const todayKey = R.pad(now.getMonth() + 1) + '-' + R.pad(now.getDate());
  const mmdd = P.date || todayKey;
  const dayInfo = D.days[mmdd] || { h: [] };
  const pageDate = P.date ? new Date(dayInfo.y || now.getFullYear(), +mmdd.slice(0, 2) - 1, +mmdd.slice(3)) : now;

  function drawCard(tpl, title, wish, seed, dateBadge, signature) {
    const cv = $('cv');
    C.drawCardToCanvas(cv, tpl, title, wish, seed, dateBadge, signature, P.site);
    return cv.toDataURL('image/jpeg', 0.92);
  }

  function dayTitle(t) {
    if (cat === 'morning') return t.morning;
    if (cat === 'day') return t.day;
    if (cat === 'night') return t.night;
    if (cat === 'soul') return t.soulTitle;
    if (dayInfo.g && dayInfo.g[lang]) return dayInfo.g[lang];
    const hr = now.getHours(), wd = t.week[pageDate.getDay()];
    if (!P.date && hr >= 4 && hr < 11) return t.morning + ' ' + wd;
    if (!P.date && (hr >= 22 || hr < 4)) return t.night;
    return wd;
  }

  function wishPool(t) {
    const bank = D.wishes && D.wishes[lang];
    if (bank) {
      if (cat === 'today') {
        const special = dayInfo.g && dayInfo.g[lang];
        if (special && bank.holiday && bank.holiday.length) return bank.holiday.concat(bank.general || []);
        return bank.general || t.wishes;
      }
      if (bank[cat] && bank[cat].length) return bank[cat];
    }
    if (cat !== 'today' && t.wishesByCat && t.wishesByCat[cat]) return t.wishesByCat[cat];
    return t.wishes;
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function currentDateBadge(t) {
    return P.date
      ? R.fmtDate(lang, mmdd)
      : now.toLocaleDateString(t.locale, { day: 'numeric', month: 'long' });
  }

  function dataUrlToFile(dataUrl, filename) {
    try {
      const parts = dataUrl.split(',');
      const bin = atob(parts[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], filename, { type: 'image/jpeg' });
    } catch (e) { return null; }
  }

  function render(panelsToo) {
    const t = T[lang];
    document.documentElement.lang = lang;
    if (panelsToo) {
      if ($('holWrap')) $('holWrap').innerHTML = R.holidaysPanel(lang, mmdd, D, P.prefix, !P.date);
      if ($('factWrap')) $('factWrap').innerHTML = R.factPanel(lang, mmdd, D);
      document.querySelectorAll('[data-t]').forEach(el => { if (t[el.dataset.t] !== undefined) el.textContent = t[el.dataset.t]; });
      document.querySelectorAll('[data-cat-t]').forEach(el => { if (t.cats[el.dataset.catT]) el.textContent = t.cats[el.dataset.catT]; });
      const si = $('signInput'); if (si) si.placeholder = t.signPh;
      const sc = $('signClr'); if (sc) { sc.title = t.signClear; sc.setAttribute('aria-label', t.signClear); }
      $('brand').textContent = '🌸 ' + P.names[lang];
      document.title = P.date ? t.titleDate(R.fmtDate(lang, mmdd), P.names[lang]) : t.titleIndex(P.names[lang]);
    }
    const calEl = $('calStrip');
    if (calEl) calEl.innerHTML = R.calStrip(lang, mmdd, D, pageDate.getDay());

    const base = pageDate.getFullYear() * 1000 + pageDate.getMonth() * 40 + pageDate.getDate();
    const title = dayTitle(t);
    const special = cat === 'today' && dayInfo.g && dayInfo.g[lang];
    const pool = wishPool(t);
    const badge = currentDateBadge(t);
    const sig = ($('signInput') && $('signInput').value) || '';

    imgs = []; titles = []; wishesUsed = [];
    const dayOffset = pageDate.getMonth() * 31 + pageDate.getDate();
    C.TPL.forEach((tpl, i) => {
      const w = pool[(dayOffset + i + wishShift) % pool.length];
      const tt = cat === 'today' && i % 2 && !special
        ? (P.date || now.getHours() >= 12 ? t.day : t.morning)
        : title;
      titles.push(tt);
      wishesUsed.push(w);
      imgs.push(drawCard(tpl, tt, w, base * 13 + i * 7, badge, sig));
    });
    $('gallery').innerHTML = imgs.map((s, i) =>
      `<button type="button" class="gal-item${i === sel ? ' on' : ''}" data-i="${i}" aria-label="${R.esc(titles[i])} #${i + 1}"><img src="${s}" alt="${R.esc(titles[i])}"></button>`
    ).join('');
    pick(Math.min(sel, imgs.length - 1));
    document.querySelectorAll('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
    document.querySelectorAll('#catBar .cat').forEach(b => b.classList.toggle('on', b.dataset.cat === cat));
  }

  function pick(i) {
    sel = i;
    $('mainImg').src = imgs[i];
    $('mainImg').alt = titles[i];
    currentFile = dataUrlToFile(imgs[i], `otkrytka-${mmdd}.jpg`);
    document.querySelectorAll('#gallery .gal-item').forEach(btn => btn.classList.toggle('on', +btn.dataset.i === i));
    renderMsgr();
  }

  /* ----- Официальные SVG-иконки мессенджеров ----- */
  const SVG = {
    whatsapp: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.08c-.24.69-1.42 1.31-1.97 1.39-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.28-5.06-4.48-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.47.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.67-.15.27.1 1.73.82 2.03.96.3.15.49.22.57.35.07.12.07.72-.17 1.41z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M21.93 4.65c.26-1.1-.41-1.54-1.36-1.19L2.88 10.28c-1.21.48-1.19 1.16-.22 1.46l4.53 1.41 10.52-6.63c.5-.3.95-.14.58.19l-8.52 7.69-.31 4.67c.46 0 .66-.21.92-.46l2.21-2.14 4.59 3.39c.85.47 1.46.23 1.67-.78l3.08-14.43z"/></svg>',
    max: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12.2 2.5C6.84 2.5 2.5 6.66 2.5 11.8c0 2.13.73 4.1 1.98 5.69l-.82 3.34c-.16.65.43 1.21 1.07 1.01l3.46-1.08c1.24.54 2.6.84 4.01.84 5.36 0 9.7-4.16 9.7-9.8 0-5.14-4.34-9.3-9.7-9.3zm0 4.3a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 2.5a4.75 4.75 0 1 0 0 9.5 4.75 4.75 0 0 0 0-9.5zm0 2.6a2.15 2.15 0 1 1 0 4.3 2.15 2.15 0 0 1 0-4.3zm5.26 8.37a1.3 1.3 0 0 0-1.78-.34 6.53 6.53 0 0 1-6.96 0 1.3 1.3 0 1 0-1.44 2.16 9.1 9.1 0 0 0 3.45 1.34l-3.03 3.04a1.3 1.3 0 1 0 1.84 1.84L12 18.84l2.66 2.67a1.3 1.3 0 0 0 1.84-1.84l-3.03-3.04a9.1 9.1 0 0 0 3.45-1.34 1.3 1.3 0 0 0 .34-1.82z"/></svg>',
    vk: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12.78 17.5c-5.93 0-9.31-4.06-9.45-10.82h2.97c.1 4.96 2.29 7.06 4.02 7.49V6.68h2.8v4.28c1.71-.18 3.51-2.13 4.12-4.28h2.8c-.47 2.65-2.42 4.6-3.81 5.4 1.39.65 3.61 2.35 4.46 5.42h-3.08c-.66-2.06-2.31-3.65-4.51-3.87v3.87h-.32z"/></svg>',
    viber: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12.1 2C6.8 2 2.5 5.8 2.5 10.9c0 2.5 1.1 4.7 2.9 6.3V22l4.3-2.4c.8.2 1.6.3 2.4.3 5.3 0 9.6-3.8 9.6-8.9S17.4 2 12.1 2zm4.8 12.8c-.2.6-1.1 1.1-1.6 1.2-.4.1-.9.1-1.5-.1-1.9-.6-3.7-1.9-5-3.5-1.1-1.3-1.9-2.9-2.2-4.5-.1-.6.3-1.4.9-1.7.4-.2.8-.2 1.1.1l1.2 1.6c.2.3.2.7 0 1l-.5.6c-.2.2-.2.5 0 .8.6 1 1.5 1.9 2.5 2.4.3.2.6.1.8-.1l.6-.5c.3-.2.7-.2 1 0l1.6 1.2c.3.3.3.9.1 1.5zM12.3 5.6c2.7.2 4.9 2.4 5.1 5.1h-1.1c-.2-2.1-1.9-3.8-4-4V5.6zm0 2.1c1.6.2 2.8 1.4 3 3h-1.1c-.1-1-.9-1.8-1.9-1.9V7.7z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.33-.04-1.56-.14-2.86-.14-2.72 0-4.64 1.66-4.64 4.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
    email: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><polyline points="3 7 12 13 21 7"/></svg>',
  };

  // Ссылка на страницу-превью именно выбранной открытки (с большим og:image этой открытки!)
  function shareUrl() {
    return P.url + '/' + (lang === 'ru' ? '' : lang + '/') + 'card/' + sel + '.html';
  }

  function greetingBody() {
    const sig = ($('signInput') && $('signInput').value.trim()) || '';
    let txt = `🌹 ${titles[sel]}\n${wishesUsed[sel]}`;
    if (sig) txt += `\n— ${sig} ❤️`;
    return txt;
  }

  function fullShareMessage() {
    return `${greetingBody()}\n\n💌 ${T[lang].shareInvite}\n${shareUrl()}`;
  }

  const M = {
    whatsapp: { n: 'WhatsApp', cls: 'm-wa', u: (u, full) => `https://api.whatsapp.com/send?text=${full}` },
    // В Telegram url всегда ставится в начало, поэтому кладём поздравление в url, а приглашение+ссылку в text — ссылка оказывается красиво в самом низу, и подтягивается большая картинка og:image!
    telegram: { n: 'Telegram', cls: 'm-tg', u: (u, full, head, tail) => `https://t.me/share/url?url=${head}&text=${tail}` },
    max: { n: 'MAX', cls: 'm-max', u: (u, full) => `https://max.ru/:share?text=${full}` },
    ok: { n: 'Одноклассники', cls: 'm-ok', u: (u, full, head) => `https://connect.ok.ru/offer?url=${u}&title=${head}` },
    vk: { n: 'ВКонтакте', cls: 'm-vk', u: (u, full, head) => `https://vk.com/share.php?url=${u}&title=${head}` },
    viber: { n: 'Viber', cls: 'm-vb', u: (u, full) => `viber://forward?text=${full}` },
    facebook: { n: 'Facebook', cls: 'm-fb', u: u => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    email: { n: 'Почта', nEn: 'E-mail', cls: 'm-em', u: (u, full) => `mailto:?subject=${encodeURIComponent('🌹 ' + titles[sel])}&body=${full}` },
  };

  function renderMsgr() {
    const u = encodeURIComponent(shareUrl());
    const full = encodeURIComponent(fullShareMessage());
    const head = encodeURIComponent(greetingBody());
    const tail = encodeURIComponent(`\n💌 ${T[lang].shareInvite}\n${shareUrl()}`);
    $('msgr').innerHTML = T[lang].msgr.map(k => {
      const m = M[k];
      const label = (lang === 'en' && m.nEn) ? m.nEn : m.n;
      return `<a class="msgr-btn ${m.cls}" data-m="${k}" href="${m.u(u, full, head, tail)}" target="_blank" rel="noopener"><span class="ic">${SVG[k]}</span><span class="mn">${label}</span></a>`;
    }).join('');
  }

  function showModal() {
    $('modalImg').src = imgs[sel];
    $('modal').classList.add('show');
  }

  function downloadImage() {
    const a = document.createElement('a');
    a.href = imgs[sel];
    a.download = `otkrytka-${mmdd}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(T[lang].toastSaved);
  }

  function makePngBlobPromise() {
    return new Promise((res, rej) => {
      const imgEl = new Image();
      imgEl.onload = () => {
        const tmp = document.createElement('canvas');
        tmp.width = 1080; tmp.height = 1080;
        tmp.getContext('2d').drawImage(imgEl, 0, 0);
        tmp.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/png');
      };
      imgEl.onerror = rej;
      imgEl.src = imgs[sel];
    });
  }

  async function copyPngToClipboard() {
    if (!navigator.clipboard || !window.ClipboardItem) return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': makePngBlobPromise() })]);
      return true;
    } catch (e) {
      try {
        const blob = await makePngBlobPromise();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        return true;
      } catch (e2) { return false; }
    }
  }

  async function copyImage() {
    if (await copyPngToClipboard()) {
      showToast(T[lang].toastCopiedImg);
      return;
    }
    const txt = fullShareMessage();
    try {
      await navigator.clipboard.writeText(txt);
      showToast(T[lang].toastCopiedTxt);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(T[lang].toastCopiedTxt); } catch (err) { showModal(); }
      ta.remove();
    }
  }

  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /MacIntel/.test(navigator.platform || ''));
  const isMobile = /Android|Mobile/i.test(ua) || isIOS;

  function canNativeShareFile() {
    try {
      return !!(isMobile && currentFile && navigator.canShare && navigator.canShare({ files: [currentFile] }));
    } catch (e) { return false; }
  }

  $('msgr').addEventListener('click', e => {
    const a = e.target.closest('a[data-m]');
    if (!a) return;
    const k = a.dataset.m;
    if (k !== 'email' && canNativeShareFile()) {
      e.preventDefault();
      // На iOS Telegram Share Extension теряет картинку, если одновременно передать files + text со ссылкой.
      // Поэтому для Telegram на iPhone передаём чистый файл-картинку (а текст копируем в буфер),
      // а для WhatsApp / MAX / Android передаём сразу картинку + текст!
      const payload = (k === 'telegram' && isIOS)
        ? { files: [currentFile] }
        : { files: [currentFile], title: titles[sel], text: fullShareMessage() };
      if (k === 'telegram' && isIOS && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullShareMessage()).catch(() => { });
      }
      navigator.share(payload).then(() => showToast(T[lang].toastShared)).catch(err => {
        if (!err || err.name !== 'AbortError') window.open(a.href, '_blank', 'noopener');
      });
      return;
    }
    if (k !== 'email') {
      copyPngToClipboard().then(ok => {
        if (ok) showToast(T[lang].toastMsgrCopy);
      });
    }
  });

  $('gallery').addEventListener('click', e => {
    const btn = e.target.closest('[data-i]');
    if (btn) {
      pick(+btn.dataset.i);
      $('cardSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  $('catBar').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (b && b.dataset.cat !== cat) {
      cat = b.dataset.cat;
      wishShift = 0;
      render(false);
    }
  });

  $('wishBtn').onclick = () => { wishShift++; render(false); };
  $('dlBtn').onclick = downloadImage;
  $('modalDlBtn').onclick = downloadImage;
  $('copyBtn').onclick = copyImage;
  $('mainImg').onclick = showModal;
  $('closeBtn').onclick = () => $('modal').classList.remove('show');
  $('modal').addEventListener('click', e => { if (e.target === $('modal')) $('modal').classList.remove('show'); });

  let signTimer = null;
  function applySignature(notify) {
    const val = $('signInput').value;
    store('sign', val);
    clearTimeout(signTimer);
    render(false);
    if (notify) {
      showToast(val.trim() ? T[lang].toastSigned : T[lang].toastSignCleared);
      $('mainImg').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  $('signInput').addEventListener('input', () => {
    store('sign', $('signInput').value);
    clearTimeout(signTimer);
    signTimer = setTimeout(() => render(false), 120);
  });
  $('signInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); applySignature(true); }
  });
  if ($('signOk')) $('signOk').onclick = () => applySignature(true);
  $('signClr').onclick = () => {
    $('signInput').value = '';
    applySignature(true);
  };

  $('holWrap').addEventListener('change', e => {
    if (e.target && e.target.id === 'dateJump' && e.target.value) {
      const val = e.target.value;
      const pickedMmdd = val.slice(5, 10);
      if (R.ALL.includes(pickedMmdd)) {
        window.location.href = P.prefix + R.datePath(lang, pickedMmdd);
      }
    }
  });

  $('langSeg').onclick = e => {
    const b = e.target.closest('[data-l]');
    const l = b && b.dataset.l;
    if (l && l !== lang) { lang = l; store('lang', l); render(true); }
  };

  function setFont(f) {
    document.documentElement.style.fontSize = f + 'px';
    document.documentElement.dataset.font = String(f);
    document.querySelectorAll('#fontSeg button').forEach(b => b.classList.toggle('on', b.dataset.f == f));
    store('font', f);
  }
  $('fontSeg').onclick = e => { const b = e.target.closest('button'); if (b) setFont(b.dataset.f); };

  (async function init() {
    const saved = store('lang');
    if (saved && T[saved]) lang = saved;
    else if (P.auto) {
      const nav = (navigator.language || '').slice(0, 2);
      if (T[nav]) lang = nav;
    }
    const m = (location.hash || '').match(/c=(\d+)/);
    if (m) {
      const idx = +m[1];
      if (idx >= 0 && idx < C.TPL.length) sel = idx;
    }
    const savedSign = store('sign');
    if (savedSign && $('signInput')) $('signInput').value = savedSign;
    setFont(store('font') || 19);
    try {
      await Promise.all([
        document.fonts.load('94px Lobster', 'Аб'),
        document.fonts.load('700 58px Caveat', 'Аб'),
        document.fonts.load('800 28px Nunito', 'Аб'),
      ]);
    } catch (e) { }
    render(lang !== P.lang || mmdd !== P.rendered);
  })();
})();
