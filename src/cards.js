/* Общий движок рисования открыток (1080×1080): работает и в браузере, и при сборке в Node (@napi-rs/canvas). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CARDS = factory();
})(this, function () {
  // 12 нарядных шаблонов: цветы, садовые узоры и милые зверюшки (котята, зайка, птички, щенок)
  const TPL = [
    { bg: ['#8e1638', '#580a22', '#330414'], glow: 'rgba(255,214,102,.4)', light: false, flower: 'rose',
      petals: ['#d81b4b', '#f24b75', '#ff9eb5', '#ffd766'], leaf: '#2d7a4a', accent: '#ffd55a' },
    { bg: ['#fff9ec', '#fce8c5', '#f5d29a'], glow: 'rgba(255,255,255,.82)', light: true, flower: 'daisy',
      petals: ['#ffffff', '#fff8e8', '#fde6b2', '#f0a500'], leaf: '#3c8c4c', accent: '#c58714' },
    { bg: ['#fff7eb', '#fde4c2', '#f7c994'], glow: 'rgba(255,255,255,.82)', light: true, flower: 'daisy', animal: 'gingerCat',
      petals: ['#ffffff', '#fff6e0', '#fde2a8', '#f0a202'], leaf: '#3c8c4c', accent: '#c57c16' },
    { bg: ['#f2f9f2', '#dfeedf', '#c7e0c8'], glow: 'rgba(255,255,255,.82)', light: true, flower: 'peony',
      petals: ['#c72c5e', '#e85d88', '#ffb3cb', '#ffd970'], leaf: '#2d7a47', accent: '#b07b16' },
    { bg: ['#fff4f7', '#fce0e8', '#f5bfd0'], glow: 'rgba(255,255,255,.82)', light: true, flower: 'rose', animal: 'whiteCat',
      petals: ['#d4265b', '#ef5b88', '#ffaac4', '#ffe184'], leaf: '#37824f', accent: '#b87614' },
    { bg: ['#0e5b46', '#083a2c', '#042119'], glow: 'rgba(255,222,120,.34)', light: false, flower: 'sunflower',
      petals: ['#f59e0b', '#fbbf24', '#fde047', '#5c2d0c'], leaf: '#3d8f4e', accent: '#ffd75e' },
    { bg: ['#f3f8ff', '#ddebfc', '#c2ddf8'], glow: 'rgba(255,255,255,.84)', light: true, flower: 'peony', animal: 'bunny',
      petals: ['#e04f7f', '#f483a7', '#ffc7da', '#ffd86b'], leaf: '#3b8b53', accent: '#b6811d' },
    { bg: ['#fff5f7', '#fce1e8', '#f6c2d0'], glow: 'rgba(255,255,255,.78)', light: true, flower: 'rose',
      petals: ['#c81d4e', '#ea4c7c', '#ff9db8', '#ffe184'], leaf: '#39804e', accent: '#b87614' },
    { bg: ['#f1f9f4', '#d8efdf', '#bce1c9'], glow: 'rgba(255,255,255,.84)', light: true, flower: 'rose', animal: 'birds',
      petals: ['#e5537c', '#f58ca9', '#ffd1df', '#ffe07d'], leaf: '#2e7d4b', accent: '#b88218' },
    { bg: ['#14417a', '#0a254f', '#051530'], glow: 'rgba(180,224,255,.32)', light: false, flower: 'tulip',
      petals: ['#60a5fa', '#93c5fd', '#dbeafe', '#ffd966'], leaf: '#2c8257', accent: '#f8d76b' },
    { bg: ['#fbf4e2', '#f2e0be', '#e5c690'], glow: 'rgba(255,252,240,.84)', light: true, flower: 'daisy', animal: 'puppy',
      petals: ['#ffffff', '#fff7e6', '#fce0a2', '#e89d0c'], leaf: '#3a7a47', accent: '#9e680e' },
    { bg: ['#57227a', '#31104d', '#1c0730'], glow: 'rgba(244,195,255,.34)', light: false, flower: 'peony',
      petals: ['#d95ba8', '#f08cc9', '#ffc7ea', '#ffe082'], leaf: '#317b5b', accent: '#f7d26a' },
  ];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rr = i % 2 ? r * 0.24 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  function heart(ctx, x, y, s, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.55, -s * 1.05, 0, -s * 0.42);
    ctx.bezierCurveTo(s * 0.55, -s * 1.05, s, -s * 0.3, 0, s * 0.35);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }

  function wrap(ctx, text, maxW) {
    const paras = String(text).split('\n'), lines = [];
    for (const para of paras) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      let cur = '';
      for (const w of words) {
        const t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
        else cur = t;
      }
      if (cur) lines.push(cur);
    }
    return lines;
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLeaf(ctx, x, y, len, wid, ang, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.48, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.48, wid, 0, 0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.1, 0);
    ctx.lineTo(len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(ctx, x, y, r, type, cols) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = 'rgba(0,0,0,.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    if (type === 'daisy' || type === 'sunflower') {
      const n = type === 'sunflower' ? 16 : 12;
      for (let layer = 0; layer < 2; layer++) {
        ctx.fillStyle = layer === 0 ? cols[0] : cols[1];
        const rot = layer * (Math.PI / n);
        const plen = r * (layer === 0 ? 1.05 : 0.88);
        const pwid = r * (type === 'sunflower' ? 0.24 : 0.28);
        for (let i = 0; i < n; i++) {
          ctx.save();
          ctx.rotate(rot + (i * Math.PI * 2) / n);
          ctx.beginPath();
          ctx.ellipse(plen * 0.56, 0, plen * 0.48, pwid, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = cols[3];
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.08, -r * 0.08, r * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,245,200,.45)';
      ctx.fill();
    } else if (type === 'tulip') {
      const petals = [[-0.42, 0.92, cols[0]], [0.42, 0.92, cols[0]], [0, 1.04, cols[1]]];
      for (const [ang, sc, col] of petals) {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.45);
        ctx.bezierCurveTo(-r * 0.55, r * 0.1, -r * 0.45, -r * sc, 0, -r * sc);
        ctx.bezierCurveTo(r * 0.45, -r * sc, r * 0.55, r * 0.1, 0, r * 0.45);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.12, r * 0.22, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = cols[2];
      ctx.fill();
    } else {
      const rings = type === 'peony' ? [
        { n: 9, dist: 0.46, pr: 0.54, col: cols[0], off: 0 },
        { n: 8, dist: 0.34, pr: 0.44, col: cols[1], off: 0.4 },
        { n: 6, dist: 0.20, pr: 0.32, col: cols[2], off: 0.8 },
      ] : [
        { n: 6, dist: 0.44, pr: 0.54, col: cols[0], off: 0 },
        { n: 5, dist: 0.28, pr: 0.40, col: cols[1], off: 0.5 },
        { n: 5, dist: 0.14, pr: 0.26, col: cols[2], off: 1.0 },
      ];
      for (const rg of rings) {
        ctx.fillStyle = rg.col;
        for (let i = 0; i < rg.n; i++) {
          const a = rg.off + (i * Math.PI * 2) / rg.n;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * rg.dist, Math.sin(a) * r * rg.dist, r * rg.pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = cols[3];
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCornerOrnament(ctx, cx, cy, sx, sy, tpl) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = tpl.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.bezierCurveTo(6, 56, 56, 6, 128, 0);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, 98);
    ctx.bezierCurveTo(22, 52, 52, 22, 98, 16);
    ctx.stroke();

    drawLeaf(ctx, 22, 34, 68, 18, 0.95, tpl.leaf);
    drawLeaf(ctx, 34, 22, 68, 18, 0.52, tpl.leaf);
    drawLeaf(ctx, 42, 42, 56, 15, 0.78, '#4c9c5c');
    drawFlower(ctx, 38, 38, 30, tpl.flower, tpl.petals);
    drawFlower(ctx, 84, 24, 17, tpl.flower, tpl.petals);
    drawFlower(ctx, 24, 84, 17, tpl.flower, tpl.petals);
    ctx.restore();
  }

  function drawBow(ctx, x, y, col, col2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-24, -22, -46, -12, -38, 8);
    ctx.bezierCurveTo(-30, 22, -10, 14, 0, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(24, -22, 46, -12, 38, 8);
    ctx.bezierCurveTo(30, 22, 10, 14, 0, 4);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.quadraticCurveTo(-18, 22, -24, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, 6); ctx.quadraticCurveTo(18, 22, 24, 34); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fillStyle = col2; ctx.fill();
    ctx.restore();
  }

  function drawCuteEye(ctx, x, y, r, irisCol) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#241612'; ctx.fill();
    if (irisCol) {
      ctx.beginPath(); ctx.arc(x, y + r * 0.22, r * 0.72, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fillStyle = irisCol; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.28, y + r * 0.24, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    ctx.restore();
  }

  function drawFloralMedallionBack(ctx, tpl) {
    const halo = ctx.createRadialGradient(0, 0, 20, 0, 0, 175);
    halo.addColorStop(0, 'rgba(255,255,255,.92)');
    halo.addColorStop(0.68, 'rgba(255,248,232,.48)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 175, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(184,122,22,.42)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 215, 118, 0, 0, Math.PI * 2); ctx.stroke();

    const sideLeaves = [
      [-92, 16, 112, 26, Math.PI + 0.12], [92, 16, 112, 26, -0.12],
      [-82, -16, 96, 22, Math.PI - 0.36], [82, -16, 96, 22, 0.36],
      [-86, 46, 90, 20, Math.PI + 0.5], [86, 46, 90, 20, -0.5],
    ];
    for (const [lx, ly, len, wid, ang] of sideLeaves) drawLeaf(ctx, lx, ly, len, wid, ang, tpl.leaf);
    drawFlower(ctx, -148, -10, 36, tpl.flower, tpl.petals);
    drawFlower(ctx, 148, -10, 36, tpl.flower, tpl.petals);
    drawFlower(ctx, -132, 54, 28, tpl.flower, tpl.petals);
    drawFlower(ctx, 132, 54, 28, tpl.flower, tpl.petals);
  }

  function drawKitten(ctx, cx, cy, tpl, isWhite) {
    ctx.save();
    ctx.translate(cx, cy);
    drawFloralMedallionBack(ctx, tpl);

    const bodyG = ctx.createRadialGradient(0, 62, 12, 0, 74, 84);
    if (isWhite) { bodyG.addColorStop(0, '#ffffff'); bodyG.addColorStop(1, '#ede1d4'); }
    else { bodyG.addColorStop(0, '#f9ba6b'); bodyG.addColorStop(1, '#d97b28'); }
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.ellipse(0, 74, 72, 46, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = isWhite ? '#fff8f2' : '#ffdfad';
    ctx.beginPath(); ctx.ellipse(-34, 96, 22, 14, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, 96, 22, 14, 0.15, 0, Math.PI * 2); ctx.fill();

    const furMain = isWhite ? '#fffdf9' : '#f29f46';
    const furEdge = isWhite ? '#e2d2c3' : '#c96b1c';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.beginPath();
      ctx.moveTo(22, -52);
      ctx.quadraticCurveTo(64, -106, 74, -44);
      ctx.quadraticCurveTo(68, -20, 44, -18);
      ctx.closePath();
      ctx.fillStyle = furMain; ctx.fill();
      ctx.strokeStyle = furEdge; ctx.lineWidth = 3; ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(32, -48);
      ctx.quadraticCurveTo(56, -84, 62, -45);
      ctx.quadraticCurveTo(56, -32, 42, -30);
      ctx.closePath();
      ctx.fillStyle = '#f8a9bc'; ctx.fill();
      ctx.restore();
    }

    const headG = ctx.createRadialGradient(-14, -22, 14, 0, -4, 92);
    if (isWhite) { headG.addColorStop(0, '#ffffff'); headG.addColorStop(0.75, '#f9f2ea'); headG.addColorStop(1, '#e6d6c6'); }
    else { headG.addColorStop(0, '#fcc478'); headG.addColorStop(0.72, '#ee9438'); headG.addColorStop(1, '#ca6b1d'); }
    ctx.shadowColor = 'rgba(70,35,15,.18)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    ctx.fillStyle = headG;
    ctx.beginPath(); ctx.ellipse(0, -4, 82, 68, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    if (!isWhite) {
      ctx.strokeStyle = 'rgba(164,74,14,.55)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(0, -44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, -64); ctx.lineTo(-12, -45); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, -64); ctx.lineTo(12, -45); ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,220,.82)';
      ctx.beginPath(); ctx.ellipse(-18, 22, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, 22, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawCuteEye(ctx, -31, -8, 15, isWhite ? '#58b4e8' : '#56b868');
    drawCuteEye(ctx, 31, -8, 15, isWhite ? '#58b4e8' : '#56b868');

    ctx.fillStyle = 'rgba(245,126,154,.42)';
    ctx.beginPath(); ctx.ellipse(-52, 14, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(52, 14, 15, 9, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#e86888';
    ctx.beginPath();
    ctx.moveTo(-10, 10); ctx.lineTo(10, 10); ctx.quadraticCurveTo(0, 22, -10, 10);
    ctx.fill();

    ctx.strokeStyle = '#6c3822';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(-8, 30, -20, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(8, 30, 20, 24); ctx.stroke();

    ctx.strokeStyle = isWhite ? 'rgba(130,100,90,.55)' : 'rgba(120,62,22,.55)';
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 42, 14); ctx.quadraticCurveTo(s * 78, 8, s * 102, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 44, 22); ctx.quadraticCurveTo(s * 80, 22, s * 104, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 42, 30); ctx.quadraticCurveTo(s * 76, 36, s * 96, 42); ctx.stroke();
    }

    drawBow(ctx, 0, 62, isWhite ? '#d6336c' : '#c81d4e', '#ff8fb1');
    drawFlower(ctx, 56, -56, 22, tpl.flower, tpl.petals);
    heart(ctx, -84, -68, 16, '#e84a76');
    heart(ctx, 94, -56, 13, '#f27298');
    ctx.restore();
  }

  function drawBunny(ctx, cx, cy, tpl) {
    ctx.save();
    ctx.translate(cx, cy);
    drawFloralMedallionBack(ctx, tpl);

    for (const [ang, ox] of [[-0.22, -32], [0.28, 32]]) {
      ctx.save();
      ctx.translate(ox, -48);
      ctx.rotate(ang);
      ctx.fillStyle = '#fff9f0';
      ctx.strokeStyle = '#d8c5b2';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -34, 20, 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8b2c4';
      ctx.beginPath(); ctx.ellipse(0, -30, 10, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const bg = ctx.createRadialGradient(0, 68, 10, 0, 74, 72);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#e8d7c5');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 72, 64, 46, 0, 0, Math.PI * 2); ctx.fill();

    const hg = ctx.createRadialGradient(-10, -14, 14, 0, 2, 78);
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.75, '#fcf3e8'); hg.addColorStop(1, '#e4d1be');
    ctx.shadowColor = 'rgba(70,40,20,.16)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(0, 4, 72, 62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    drawCuteEye(ctx, -26, -2, 13, '#8c5a38');
    drawCuteEye(ctx, 26, -2, 13, '#8c5a38');

    ctx.fillStyle = 'rgba(246,134,162,.45)';
    ctx.beginPath(); ctx.ellipse(-44, 18, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(44, 18, 14, 9, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ea6b8c';
    ctx.beginPath(); ctx.ellipse(0, 16, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6c4232'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.quadraticCurveTo(-8, 34, -18, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.quadraticCurveTo(8, 34, 18, 28); ctx.stroke();

    drawLeaf(ctx, -18, 82, 48, 13, -0.4, tpl.leaf);
    drawLeaf(ctx, 18, 82, 48, 13, Math.PI + 0.4, tpl.leaf);
    drawFlower(ctx, 0, 78, 26, tpl.flower, tpl.petals);
    drawFlower(ctx, -28, 86, 18, tpl.flower, tpl.petals);
    drawFlower(ctx, 28, 86, 18, tpl.flower, tpl.petals);

    ctx.fillStyle = '#fff9f2';
    ctx.beginPath(); ctx.ellipse(-42, 82, 18, 13, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(42, 82, 18, 13, -0.3, 0, Math.PI * 2); ctx.fill();

    heart(ctx, -96, -58, 15, '#e85a82');
    heart(ctx, 96, -54, 13, '#f282a4');
    ctx.restore();
  }

  function drawPuppy(ctx, cx, cy, tpl) {
    ctx.save();
    ctx.translate(cx, cy);
    drawFloralMedallionBack(ctx, tpl);

    ctx.fillStyle = '#dfa056';
    ctx.beginPath(); ctx.ellipse(0, 74, 68, 44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2d9';
    ctx.beginPath(); ctx.ellipse(0, 78, 34, 28, 0, 0, Math.PI * 2); ctx.fill();

    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.fillStyle = '#9e5a20';
      ctx.beginPath();
      ctx.moveTo(52, -46);
      ctx.bezierCurveTo(98, -36, 108, 36, 76, 52);
      ctx.bezierCurveTo(54, 58, 46, 22, 52, -46);
      ctx.fill();
      ctx.restore();
    }

    const hg = ctx.createRadialGradient(-10, -20, 14, 0, -4, 84);
    hg.addColorStop(0, '#f8cb86'); hg.addColorStop(0.75, '#e29e4c'); hg.addColorStop(1, '#bd7529');
    ctx.shadowColor = 'rgba(70,38,14,.18)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(0, -6, 76, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fff5e2';
    ctx.beginPath(); ctx.ellipse(0, 22, 40, 30, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#7c4314'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-28, -28, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(28, -28, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    drawCuteEye(ctx, -28, -10, 14, '#7d4b22');
    drawCuteEye(ctx, 28, -10, 14, '#7d4b22');

    ctx.fillStyle = 'rgba(240,120,136,.35)';
    ctx.beginPath(); ctx.ellipse(-48, 14, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(48, 14, 13, 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#3b1f14';
    ctx.beginPath(); ctx.ellipse(0, 10, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-4, 7, 4, 2.5, -0.3, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f26d8a';
    ctx.beginPath(); ctx.ellipse(0, 33, 10, 12, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#4f2814'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(-9, 32, -22, 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(9, 32, 22, 26); ctx.stroke();

    drawBow(ctx, 0, 62, '#c81d4e', '#ff99b8');
    drawFlower(ctx, -64, -56, 22, tpl.flower, tpl.petals);
    heart(ctx, 84, -64, 15, '#e84a76');
    ctx.restore();
  }

  function drawOneBird(ctx, x, y, dir, bodyCol, bellyCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);

    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-42, 10); ctx.lineTo(-88, 28); ctx.lineTo(-78, 42); ctx.lineTo(-34, 24);
    ctx.closePath(); ctx.fill();

    ctx.shadowColor = 'rgba(40,40,40,.18)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(0, 6, 48, 38, -0.18, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = bellyCol;
    ctx.beginPath(); ctx.ellipse(16, 14, 30, 24, 0.15, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.26)';
    ctx.beginPath(); ctx.ellipse(-10, 6, 28, 16, -0.25, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.arc(26, -24, 28, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.88)';
    ctx.beginPath(); ctx.ellipse(32, -16, 14, 10, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(50, -28); ctx.lineTo(68, -22); ctx.lineTo(50, -16); ctx.closePath(); ctx.fill();

    drawCuteEye(ctx, 36, -28, 6.5);
    ctx.fillStyle = 'rgba(244,114,142,.45)';
    ctx.beginPath(); ctx.ellipse(38, -16, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBirds(ctx, cx, cy, tpl) {
    ctx.save();
    ctx.translate(cx, cy);
    drawFloralMedallionBack(ctx, tpl);

    ctx.strokeStyle = '#7a4b2a';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-185, 62);
    ctx.bezierCurveTo(-70, 32, 70, 32, 185, 58);
    ctx.stroke();

    drawLeaf(ctx, -110, 48, 52, 14, -2.5, tpl.leaf);
    drawLeaf(ctx, 110, 48, 52, 14, -0.6, tpl.leaf);
    drawLeaf(ctx, 0, 44, 48, 13, 1.2, tpl.leaf);
    drawFlower(ctx, -140, 48, 22, tpl.flower, tpl.petals);
    drawFlower(ctx, 142, 46, 22, tpl.flower, tpl.petals);
    drawFlower(ctx, 0, 56, 24, tpl.flower, tpl.petals);

    drawOneBird(ctx, -64, 4, 1, '#3b82c4', '#fde068');
    drawOneBird(ctx, 64, 4, -1, '#3a88c8', '#fda4b8');

    heart(ctx, 0, -56, 22, '#e11d5a');
    heart(ctx, -28, -82, 12, '#f57aa0');
    heart(ctx, 28, -82, 12, '#f57aa0');
    ctx.restore();
  }

  function drawCenterBouquet(ctx, cx, cy, tpl) {
    if (tpl.animal === 'gingerCat') { drawKitten(ctx, cx, cy, tpl, false); return; }
    if (tpl.animal === 'whiteCat') { drawKitten(ctx, cx, cy, tpl, true); return; }
    if (tpl.animal === 'bunny') { drawBunny(ctx, cx, cy, tpl); return; }
    if (tpl.animal === 'puppy') { drawPuppy(ctx, cx, cy, tpl); return; }
    if (tpl.animal === 'birds') { drawBirds(ctx, cx, cy, tpl); return; }

    ctx.save();
    ctx.translate(cx, cy);

    const halo = ctx.createRadialGradient(0, 0, 18, 0, 0, 170);
    halo.addColorStop(0, tpl.light ? 'rgba(255,255,255,.85)' : 'rgba(255,226,138,.36)');
    halo.addColorStop(0.65, tpl.light ? 'rgba(255,245,215,.35)' : 'rgba(255,205,110,.12)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 170, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = tpl.light ? 'rgba(184,122,22,.45)' : 'rgba(255,218,108,.48)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 210, 108, 0, 0, Math.PI * 2); ctx.stroke();

    const leaves = [
      [-40, 10, 145, 32, Math.PI + 0.12], [40, 10, 145, 32, -0.12],
      [-32, -8, 128, 28, Math.PI - 0.38], [32, -8, 128, 28, 0.38],
      [-26, 22, 118, 26, Math.PI + 0.55], [26, 22, 118, 26, -0.55],
      [0, -18, 102, 24, -Math.PI / 2 - 0.35], [0, -18, 102, 24, -Math.PI / 2 + 0.35],
      [0, 20, 96, 22, Math.PI / 2 - 0.35], [0, 20, 96, 22, Math.PI / 2 + 0.35],
    ];
    for (const [lx, ly, len, wid, ang] of leaves) drawLeaf(ctx, lx, ly, len, wid, ang, tpl.leaf);

    ctx.fillStyle = tpl.accent;
    [[-148, -32], [148, -32], [-156, 26], [156, 26], [-95, -62], [95, -62], [-96, 62], [96, 62]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
    });

    drawFlower(ctx, -112, 6, 44, tpl.flower, tpl.petals);
    drawFlower(ctx, 112, 6, 44, tpl.flower, tpl.petals);
    drawFlower(ctx, -58, -32, 48, tpl.flower, tpl.petals);
    drawFlower(ctx, 58, -32, 48, tpl.flower, tpl.petals);
    drawFlower(ctx, 0, 4, 62, tpl.flower, tpl.petals);

    ctx.fillStyle = '#fff9d6';
    [[-165, -54, 15], [168, -48, 16], [0, -86, 18], [-128, 66, 12], [132, 64, 12]].forEach(([sx, sy, sr]) => star(ctx, sx, sy, sr));
    ctx.restore();
  }

  function drawCardToCanvas(cv, tpl, title, wish, seed, dateBadge, signature, siteHost) {
    const ctx = cv.getContext('2d'), W = 1080, Rn = rng(seed);
    ctx.clearRect(0, 0, W, W);

    let g = ctx.createLinearGradient(0, 0, W, W);
    g.addColorStop(0, tpl.bg[0]);
    g.addColorStop(0.55, tpl.bg[1]);
    g.addColorStop(1, tpl.bg[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, W);

    g = ctx.createRadialGradient(W / 2, W * 0.43, 30, W / 2, W * 0.43, W * 0.62);
    g.addColorStop(0, tpl.glow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, W);

    for (let i = 0; i < 42; i++) {
      const bx = 70 + Rn() * (W - 140), by = 70 + Rn() * (W - 140), br = 12 + Rn() * 38;
      ctx.fillStyle = tpl.light
        ? `rgba(255,255,255,${0.18 + Rn() * 0.28})`
        : `rgba(255,${205 + (Rn() * 45 | 0)},${110 + (Rn() * 100 | 0)},${0.06 + Rn() * 0.14})`;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 75; i++) {
      const sx = 65 + Rn() * (W - 130), sy = 65 + Rn() * (W - 130);
      ctx.fillStyle = tpl.light
        ? `rgba(210,148,30,${0.25 + Rn() * 0.45})`
        : `rgba(255,${220 + (Rn() * 35 | 0)},${130 + (Rn() * 110 | 0)},${0.35 + Rn() * 0.6})`;
      const r = 2.5 + Rn() * (Rn() < 0.2 ? 15 : 5);
      if (r > 7.5) star(ctx, sx, sy, r);
      else { ctx.beginPath(); ctx.arc(sx, sy, r / 2, 0, Math.PI * 2); ctx.fill(); }
    }

    const gold = ctx.createLinearGradient(0, 0, W, W);
    if (tpl.light) {
      gold.addColorStop(0, '#b5740d');
      gold.addColorStop(0.35, '#e8b53a');
      gold.addColorStop(0.65, '#9d6208');
      gold.addColorStop(1, '#d99e26');
    } else {
      gold.addColorStop(0, '#fff4b8');
      gold.addColorStop(0.32, '#ffd652');
      gold.addColorStop(0.62, '#c88708');
      gold.addColorStop(1, '#ffe894');
    }
    ctx.strokeStyle = gold;
    ctx.lineWidth = 18;
    rrect(ctx, 28, 28, W - 56, W - 56, 36);
    ctx.stroke();

    ctx.lineWidth = 3.5;
    rrect(ctx, 54, 54, W - 108, W - 108, 24);
    ctx.stroke();

    ctx.fillStyle = tpl.light ? 'rgba(180,120,20,.45)' : 'rgba(255,232,150,.55)';
    for (let p = 136; p <= W - 136; p += 28) {
      ctx.beginPath(); ctx.arc(p, 68, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p, W - 68, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(68, p, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W - 68, p, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    drawCornerOrnament(ctx, 56, 56, 1, 1, tpl);
    drawCornerOrnament(ctx, W - 56, 56, -1, 1, tpl);
    drawCornerOrnament(ctx, 56, W - 56, 1, -1, tpl);
    drawCornerOrnament(ctx, W - 56, W - 56, -1, -1, tpl);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (dateBadge) {
      ctx.font = '800 28px Nunito';
      const label = '❦  ' + dateBadge + '  ❦';
      const tw = ctx.measureText(label).width;
      const pw = Math.min(540, tw + 54);
      ctx.fillStyle = tpl.light ? 'rgba(124,16,40,.08)' : 'rgba(255,232,150,.14)';
      rrect(ctx, W / 2 - pw / 2, 92, pw, 48, 24);
      ctx.fill();
      ctx.strokeStyle = tpl.light ? 'rgba(180,118,18,.42)' : 'rgba(255,218,108,.48)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = tpl.light ? '#7c142c' : '#ffebb0';
      ctx.fillText(label, W / 2, 117);
    }

    let fs = 94, lines;
    do {
      ctx.font = fs + 'px Lobster';
      lines = wrap(ctx, title, 820);
      fs -= 8;
    } while (lines.length > 2 && fs > 52);
    const lh = fs + 20;
    let y = 240 - ((lines.length - 1) * lh) / 2;

    const tg = ctx.createLinearGradient(0, 150, 0, 320);
    if (tpl.light) {
      tg.addColorStop(0, '#9e1336');
      tg.addColorStop(0.55, '#780c27');
      tg.addColorStop(1, '#520619');
    } else {
      tg.addColorStop(0, '#fff9d6');
      tg.addColorStop(0.5, '#ffd752');
      tg.addColorStop(1, '#e39b08');
    }

    lines.forEach(l => {
      if (tpl.light) {
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(255,252,244,.92)';
        ctx.strokeText(l, W / 2, y);
        ctx.fillStyle = tg;
        ctx.shadowColor = 'rgba(122,13,34,.18)';
        ctx.shadowBlur = 12;
        ctx.fillText(l, W / 2, y);
        ctx.shadowBlur = 0;
      } else {
        ctx.lineWidth = 12;
        ctx.strokeStyle = 'rgba(34,2,12,.78)';
        ctx.strokeText(l, W / 2, y);
        ctx.fillStyle = tg;
        ctx.shadowColor = 'rgba(255,215,90,.65)';
        ctx.shadowBlur = 22;
        ctx.fillText(l, W / 2, y);
        ctx.shadowBlur = 0;
      }
      y += lh;
    });

    drawCenterBouquet(ctx, W / 2, 466, tpl);

    const hasSign = !!(signature && signature.trim());
    let wfs = hasSign ? 54 : 58, wl;
    do {
      ctx.font = '700 ' + wfs + 'px Caveat';
      wl = wrap(ctx, '«' + wish + '»', 800);
      wfs -= 4;
    } while (wl.length > (hasSign ? 3 : 4) && wfs > 36);
    const wlh = wfs + 12;
    const signExtra = hasSign ? 66 : 0;
    const bh = Math.min(340, wl.length * wlh + 52 + signExtra);
    const by = hasSign ? Math.min(620, W - 126 - bh) : 632;

    ctx.fillStyle = tpl.light ? 'rgba(255,253,247,.88)' : 'rgba(20,4,10,.46)';
    rrect(ctx, 102, by, W - 204, bh, 34);
    ctx.fill();
    ctx.strokeStyle = tpl.light ? 'rgba(188,128,24,.58)' : 'rgba(255,216,96,.62)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = tpl.light ? '#3d161f' : '#fff6d8';
    const wishAreaH = bh - signExtra;
    const textStartY = by + (wishAreaH - (wl.length - 1) * wlh) / 2 + 4;
    wl.forEach((l, i) => ctx.fillText(l, W / 2, textStartY + i * wlh));

    if (hasSign) {
      const divY = by + wishAreaH - 6;
      ctx.strokeStyle = tpl.light ? 'rgba(188,128,24,.4)' : 'rgba(255,216,96,.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 180, divY);
      ctx.lineTo(W / 2 + 180, divY);
      ctx.stroke();

      ctx.font = '700 46px Caveat';
      ctx.fillStyle = tpl.light ? '#a31b42' : '#ffe38a';
      ctx.fillText('— ' + signature.trim() + ' ❤️', W / 2, divY + 38);
    }

    ctx.font = '800 26px Nunito';
    ctx.fillStyle = tpl.light ? 'rgba(122,30,48,.68)' : 'rgba(255,236,176,.78)';
    ctx.fillText('✦  ' + siteHost + '  ✦', W / 2, W - 92);
  }

  return { TPL, drawCardToCanvas };
});
