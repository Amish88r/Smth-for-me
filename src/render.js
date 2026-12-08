/* Общий код: работает и при сборке (Node), и в браузере. Рисует панель праздников и примету дня. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.R = factory();
})(this, function () {
  const LANGS = ['ru', 'en'];
  const LI = { ru: 1, en: 0 };   // позиция языка в названиях праздников [en, ru]
  const CI = { ru: 0, en: 1 };   // позиция языка в названиях стран [ru, en]

  function pluralRu(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  const T = {
    ru: {
      todayQ: 'Какой сегодня праздник?',
      dateQ: d => `Какой праздник ${d}?`,
      world: 'Праздники в мире',
      none: 'Больших государственных праздников сегодня нет — зато отличный повод подарить близким тёплую открытку!',
      soon: 'Скоро праздники',
      inDays: n => n === 1 ? 'Завтра' : n === 2 ? 'Послезавтра' : `Через ${n} ${pluralRu(n, 'день', 'дня', 'дней')}`,
      specialLbl: 'Памятная дата',
      pickDate: 'Узнать праздники на любую дату:',
      more: n => ` и ещё ${n}`,
      fact: 'Примета дня',
      main: 'Открытка на сегодня',
      gallery: 'Выберите узор — цветы и зверюшки',
      download: 'Скачать открытку',
      copyImg: 'Скопировать',
      msgrTitle: 'Нажмите на нужный мессенджер:',
      hint: 'Нажмите на открытку, чтобы увеличить, или выберите другой узор ниже',
      note: 'На телефоне отправится сразу картинка открытки вместе с поздравлением и ссылкой. На компьютере откроется чат с текстом, а картинка скопируется — просто вставьте её (Ctrl+V).',
      shareInvite: 'Сделать свою открытку и отправить близким можно здесь:',
      toastMsgrCopy: '✅ Картинка скопирована! Вставьте её в чат (Ctrl+V / ⌘V)',
      save: 'Нажмите на картинку и подержите палец 2 секунды, затем выберите «Сохранить» или «Поделиться»',
      saveBtn: 'Скачать на телефон / компьютер',
      close: 'Закрыть',
      ad: 'Реклама',
      adTxt: 'Здесь будет рекламный блок',
      foot: 'Все открытки бесплатны. Дарите тепло и радость родным каждый день! ❤️',
      today: 'Сегодня',
      home: 'На главную',
      tagline: 'Тёплые открытки и праздники на каждый день',
      step1: 'Шаг 1 · Выберите открытку',
      step2: 'Шаг 2 · Отправьте в мессенджер',
      calMore: 'Все праздники и что будет скоро →',
      calNoHol: 'Отличный день, чтобы порадовать близких тёплыми словами!',
      fontLbl: 'Размер:',
      navCard: 'Открытка',
      navGal: 'Все узоры',
      navHol: 'Праздники',
      navSoon: 'Скоро',
      navFact: 'Примета',
      cats: { today: 'Повод дня', morning: 'Доброе утро', day: 'Добрый день', night: 'Спокойной ночи', soul: 'От души' },
      nextWish: 'Другое пожелание',
      signLbl: 'Подписать открытку (по желанию):',
      signPh: 'Например: От бабушки Тани',
      signApply: 'Подписать',
      signClear: 'Очистить подпись',
      toastSigned: '✅ Подпись добавлена на открытку!',
      toastSignCleared: 'Подпись убрана',
      toastSaved: '✅ Открытка сохранена!',
      toastCopiedImg: '✅ Картинка скопирована! Вставьте её в чат',
      toastCopiedTxt: '✅ Поздравление и ссылка скопированы!',
      toastShared: '✅ Открытка готова к отправке!',
      titleIndex: n => `${n}: какой сегодня праздник, приметы и красивые открытки на каждый день`,
      titleDate: (d, n) => `Какой праздник ${d} — праздники в мире, приметы и открытки | ${n}`,
      descIndex: 'Какой сегодня праздник в России и мире, ближайшие праздники, примета дня и душевные бесплатные открытки для WhatsApp, Telegram и Одноклассников.',
      descDate: d => `Какие праздники отмечают ${d} в мире, что будет скоро, примета дня и красивые бесплатные открытки для родных и друзей.`,
      morning: 'С добрым утром!',
      day: 'Доброго дня!',
      night: 'Спокойной ночи!',
      soulTitle: 'От всей души!',
      week: [
        'Доброго воскресенья!',
        'Хорошего понедельника!',
        'Доброго вторника!',
        'Прекрасной среды!',
        'Чудесного четверга!',
        'С пятницей! Добрых выходных!',
        'Уютной субботы!',
      ],
      wishes: [
        'Желаю крепкого здоровья, душевного тепла и радости в каждом дне!',
        'Пусть этот день будет светлым, добрым, а на сердце — спокойно и радостно!',
        'Пусть в доме всегда будет уют, достаток, а рядом — любимые и родные люди!',
        'Улыбнитесь! Вы — самое дорогое, что есть у ваших близких!',
        'Ароматного чая, вкусных пирогов, добрых новостей и солнечного настроения!',
        'Пусть каждый день дарит маленькие чудеса и повод для тёплой улыбки!',
        'Берегите себя! Пусть ангел-хранитель всегда оберегает вас и ваш дом!',
        'Желаю мира, согласия, ласкового солнышка и неиссякаемых сил!',
      ],
      wishesByCat: {
        morning: [
          'Просыпайтесь с улыбкой! Пусть утро подарит бодрость, ароматный чай и добрые вести!',
          'Пусть утреннее солнышко согреет душу, а весь день сложится легко и радостно!',
          'Доброго утречка! Желаю крепкого здоровья, хорошего настроения и тёплого дня!',
          'Пусть новый день начнётся с приятных мелочей, ласковых слов и светлых мыслей!',
          'Вкусного завтрака, душевного покоя и самых добрых встреч сегодня!',
          'Пусть это утро принесёт в дом свет, уют и тихое семейное счастье!',
        ],
        day: [
          'Пусть день пройдёт легко, спокойно и принесёт только приятные новости!',
          'Желаю светлого дня, удачи во всех делах и тёплых звонков от любимых!',
          'Пусть на душе цветёт весна, а рядом всегда будут добрые и отзывчивые люди!',
          'Чашечку горячего чая, уютной минутки отдыха и прекрасного настроения!',
          'Пусть сегодня всё ладится, здоровье не подводит, а сердце радуется!',
          'Дарите миру улыбку, и она обязательно вернётся к вам вдвойне!',
        ],
        night: [
          'Пусть вечер будет тихим и уютным, а ночь подарит крепкий и сладкий сон!',
          'Отдохните от всех забот! Пусть ангел-хранитель бережёт ваш покой до утра!',
          'Тёплого одеяла, добрых снов и лёгкого, радостного пробуждения завтра!',
          'Пусть все тревоги уйдут, а ночь наполнит вас силами и здоровьем!',
          'Спокойной, доброй ночи! Пусть во сне приснится что-нибудь очень хорошее!',
          'Мира вашему дому, тишины в душе и самых нежных сновидений!',
        ],
        soul: [
          'Спасибо, что вы есть! Желаю долгих, счастливых лет в окружении любви и заботы!',
          'Крепкого-крепкого здоровья, бодрости духа и радости от детей и внуков!',
          'Пусть беды обходят ваш порог стороной, а в доме всегда звучит добрый смех!',
          'Обнимаю всей душой! Пусть каждый день приносит тепло, свет и благополучие!',
          'Пусть сердце никогда не устаёт радоваться, а глаза всегда светятся счастьем!',
          'Мира, добра, Божьей благодати и самого крепкого здоровья вам и вашим близким!',
        ],
      },
      locale: 'ru-RU',
      msgr: ['whatsapp', 'telegram', 'max', 'ok', 'vk', 'email'],
    },
    en: {
      todayQ: 'What is celebrated today?',
      dateQ: d => `What is celebrated on ${d}?`,
      world: 'Holidays around the world',
      none: 'No major public holidays today — still a wonderful reason to send a warm card to loved ones!',
      soon: 'Coming up soon',
      inDays: n => n === 1 ? 'Tomorrow' : `In ${n} days`,
      specialLbl: 'Special day',
      pickDate: 'Check holidays on another date:',
      more: n => ` and ${n} more`,
      fact: 'Tradition of the day',
      main: 'Today\'s card',
      gallery: 'Choose a design — flowers & cute animals',
      download: 'Download card',
      copyImg: 'Copy',
      msgrTitle: 'Tap your messenger:',
      hint: 'Tap the card to view full size, or choose another design below',
      note: 'On mobile, tapping a messenger sends the card picture with your greeting and link. On desktop, the chat opens with your greeting and the picture is copied so you can paste it (Ctrl+V).',
      shareInvite: 'Make and send your own free card here:',
      toastMsgrCopy: '✅ Picture copied! Paste it into the chat (Ctrl+V / ⌘V)',
      save: 'Press and hold the picture, then choose "Save" or "Share"',
      saveBtn: 'Download card to device',
      close: 'Close',
      ad: 'Advertisement',
      adTxt: 'Ad space',
      foot: 'All cards are free. Share warmth and joy with family and friends every day! ❤️',
      today: 'Today',
      home: 'Home',
      tagline: 'Warm greeting cards and holidays for every day',
      step1: 'Step 1 · Choose a card',
      step2: 'Step 2 · Send via messenger',
      calMore: 'All holidays & upcoming dates →',
      calNoHol: 'A lovely day to send warm wishes to family and friends!',
      fontLbl: 'Text:',
      navCard: 'Card',
      navGal: 'Designs',
      navHol: 'Holidays',
      navSoon: 'Upcoming',
      navFact: 'Tradition',
      cats: { today: 'Today', morning: 'Good Morning', day: 'Lovely Day', night: 'Good Night', soul: 'Warm Wishes' },
      nextWish: 'Another wish',
      signLbl: 'Sign your card (optional):',
      signPh: 'e.g. Love, Grandma Mary',
      signApply: 'Apply',
      signClear: 'Clear signature',
      toastSigned: '✅ Signature added to your card!',
      toastSignCleared: 'Signature removed',
      toastSaved: '✅ Card saved!',
      toastCopiedImg: '✅ Picture copied! Paste it into your chat',
      toastCopiedTxt: '✅ Greeting & link copied!',
      toastShared: '✅ Card ready to share!',
      titleIndex: n => `${n}: today's holidays, traditions and free greeting cards`,
      titleDate: (d, n) => `What is celebrated on ${d} — holidays around the world and free cards | ${n}`,
      descIndex: 'Today\'s holidays around the world, upcoming celebrations, tradition of the day and beautiful free greeting cards to send with one tap.',
      descDate: d => `Holidays celebrated on ${d} around the world, upcoming dates, tradition of the day and free greeting cards for family and friends.`,
      morning: 'Good Morning!',
      day: 'Have a Lovely Day!',
      night: 'Good Night!',
      soulTitle: 'With All My Heart!',
      week: [
        'Happy Sunday!',
        'Happy Monday!',
        'Have a Lovely Tuesday!',
        'Happy Wednesday!',
        'Wonderful Thursday!',
        'Happy Friday!',
        'Cosy Saturday!',
      ],
      wishes: [
        'Wishing you good health, warmth and joy in every single day!',
        'May your day be bright, gentle and your heart full of peace!',
        'May your home be cosy and your loved ones always near!',
        'Smile! You are the greatest treasure in your family\'s life!',
        'A warm cup of tea, sweet treats and wonderful news today!',
        'May every day bring you little joys and reasons to smile!',
      ],
      wishesByCat: {
        morning: [
          'Wake up with a smile! Wishing you fragrant tea, sunshine and good news!',
          'May the morning light warm your heart and bring a gentle, happy day!',
          'Good morning! Sending you health, peace and warm hugs!',
          'May today begin with sweet little joys and kind words!',
        ],
        day: [
          'May your day go smoothly and bring only happy news!',
          'Wishing you sunshine, warmth and lovely calls from family!',
          'Take a cosy moment for tea and enjoy this beautiful day!',
          'Sending you bright thoughts and good health all day long!',
        ],
        night: [
          'May your evening be peaceful and your night filled with sweet dreams!',
          'Rest well and leave all worries behind — sweet dreams until morning!',
          'Warm blankets, quiet peace and a bright, joyful morning ahead!',
          'Good night! May angels watch over you and your cosy home!',
        ],
        soul: [
          'So grateful for you! Wishing you many healthy, happy years surrounded by love!',
          'Sending you a big warm hug and wishes for endless health and joy!',
          'May your home always be filled with laughter, comfort and blessings!',
          'Thinking of you warmly today — stay well and keep smiling!',
        ],
      },
      locale: 'en-GB',
      msgr: ['whatsapp', 'telegram', 'facebook', 'viber', 'email'],
    },
  };

  const MON = {
    ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };
  const MON_NOM = {
    ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };
  const WD = {
    ru: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };
  const SLUG = {
    ru: ['yanvarya', 'fevralya', 'marta', 'aprelya', 'maya', 'iyunya', 'iyulya', 'avgusta', 'sentyabrya', 'oktyabrya', 'noyabrya', 'dekabrya'],
    en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  };
  const DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const ALL = []; DIM.forEach((n, m) => { for (let d = 1; d <= n; d++) ALL.push(pad(m + 1) + '-' + pad(d)); });

  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parts(mmdd) { return [+mmdd.slice(0, 2), +mmdd.slice(3)]; }
  function fmtDate(lang, mmdd) { const [m, d] = parts(mmdd); return lang === 'en' ? `${d} ${MON.en[m - 1]}` : `${d} ${MON.ru[m - 1]}`; }
  // Путь страницы от корня сайта
  function indexPath(lang) { return lang === 'ru' ? 'index.html' : lang + '/index.html'; }
  function datePath(lang, mmdd) {
    const [m, d] = parts(mmdd);
    if (lang === 'en') return `en/holidays/${SLUG.en[m - 1]}-${d}.html`;
    return `prazdniki/${d}-${SLUG.ru[m - 1]}.html`;
  }
  function shift(mmdd, n) { const i = ALL.indexOf(mmdd); return ALL[(i + n + ALL.length) % ALL.length]; }
  function flag(cc) { return String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)); }
  function country(D, lang, cc) { return flag(cc) + '\u00A0' + (D.c[cc] ? D.c[cc][CI[lang]] : cc); }

  function holidayLines(D, lang, mmdd, max) {
    const day = D.days[mmdd]; if (!day || !day.h.length) return [];
    return day.h.map(([ni, ccs]) => {
      const shown = ccs.slice(0, max).map(cc => country(D, lang, cc)).join(', ');
      return { name: D.names[ni][LI[lang]], where: shown + (ccs.length > max ? T[lang].more(ccs.length - max) : ''), n: ccs.length };
    });
  }
  function factOf(D, mmdd) { return D.facts.length ? D.facts[ALL.indexOf(mmdd) % D.facts.length] : null; }

  // HTML панели праздников и приметы по отдельности (чтобы между ними можно было поставить рекламу).
  function holidaysPanel(lang, mmdd, D, prefix, isIndex) {
    const t = T[lang], day = D.days[mmdd] || { h: [] }, lines = holidayLines(D, lang, mmdd, 6);
    let h = `<section class="box hol-box" id="holSection"><div class="ornament">❦ ✿ ❦</div><h1>${esc(isIndex ? t.todayQ : t.dateQ(fmtDate(lang, mmdd)))}</h1>`;
    if (day.g && day.g[lang]) h += `<div class="holiday"><span>💐</span> ${esc(day.g[lang])} <span>💐</span></div>`;
    h += `<h2 class="sub">🌍 ${esc(t.world)}</h2>`;
    h += lines.length
      ? '<ul class="world">' + lines.map(l => `<li><b>${esc(l.name)}</b><span>${l.where}</span></li>`).join('') + '</ul>'
      : `<p class="none">${esc(t.none)}</p>`;

    const soon = [];
    for (let i = 1; i < ALL.length && soon.length < 5; i++) {
      const k = shift(mmdd, i);
      const l = holidayLines(D, lang, k, 2);
      const g = D.days[k] && D.days[k].g && D.days[k].g[lang];
      if (g || l.length) {
        const title = g ? g.replace(/!$/, '') : l[0].name;
        const where = l.length ? (g && l[0].name !== title ? `${l[0].name} — ${l[0].where}` : l[0].where) : t.specialLbl;
        soon.push({ k, i, title, where });
      }
    }
    if (soon.length) {
      h += `<h2 class="sub" id="soonSection">📅 ${esc(t.soon)}</h2><ul class="upcoming">` + soon.map(s =>
        `<li><a href="${prefix + datePath(lang, s.k)}"><span class="up-top"><span class="up-date">${esc(fmtDate(lang, s.k))}</span><span class="up-badge">${esc(t.inDays(s.i))}</span></span><b class="up-title">${esc(s.title)}</b><span class="up-where">${s.where}</span></a></li>`
      ).join('') + '</ul>';
    }

    const p = shift(mmdd, -1), n = shift(mmdd, 1);
    const jumpYear = day.y || new Date().getFullYear();
    h += `<nav class="daynav"><a href="${prefix + datePath(lang, p)}">← ${esc(fmtDate(lang, p))}</a>` +
      (isIndex ? '' : `<a class="today-btn" href="${prefix + indexPath(lang)}">🌹 ${esc(t.today)}</a>`) +
      `<a href="${prefix + datePath(lang, n)}">${esc(fmtDate(lang, n))} →</a></nav>`;
    h += `<label class="datejump"><span>🗓️ ${esc(t.pickDate)}</span><input type="date" id="dateJump" value="${jumpYear}-${mmdd}"></label></section>`;
    return h;
  }

  function factPanel(lang, mmdd, D) {
    const t = T[lang], f = factOf(D, mmdd);
    if (!f) return '';
    return `<section class="box fact" id="factSection"><h2>🕯️ ${esc(t.fact)}</h2><p>${f.c ? `<span class="fc">${country(D, lang, f.c)}</span> ` : ''}${esc(f[lang])}</p></section>`;
  }

  function panels(lang, mmdd, D, prefix, isIndex) {
    return holidaysPanel(lang, mmdd, D, prefix, isIndex) + factPanel(lang, mmdd, D);
  }

  function calStrip(lang, mmdd, D, weekdayIdx) {
    const t = T[lang], [m, d] = parts(mmdd);
    const day = D.days[mmdd] || { h: [] };
    const lines = holidayLines(D, lang, mmdd, 2);
    const headline = (day.g && day.g[lang])
      ? '💐 ' + day.g[lang]
      : (lines.length ? '🎉 ' + lines[0].name : '☀️ ' + t.calNoHol);
    const wdName = (typeof weekdayIdx === 'number' && WD[lang][weekdayIdx]) ? WD[lang][weekdayIdx] : fmtDate(lang, mmdd);
    return `<div class="cal-leaf" aria-hidden="true"><span class="cal-mon">${esc(MON_NOM[lang][m - 1])}</span><strong class="cal-num">${d}</strong></div>` +
      `<div class="cal-info"><div class="cal-wd">${esc(wdName)}, ${esc(fmtDate(lang, mmdd))}</div>` +
      `<div class="cal-hol">${esc(headline)}</div>` +
      `<a class="cal-link" href="#holSection">${esc(t.calMore)}</a></div>`;
  }

  return { LANGS, T, ALL, pad, esc, fmtDate, indexPath, datePath, shift, panels, holidaysPanel, factPanel, calStrip, holidayLines, factOf };
});
