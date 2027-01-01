// Erzeugt App-Icon, Startbild, Store-Grafiken und Screenshots aus der echten App.
// Aufruf (braucht Playwright): node build.mjs && node scripts/grafiken.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), www = path.join(root, 'www'), store = path.join(root, 'store');
const res = path.join(root, 'android/app/src/main/res'), ios = path.join(root, 'ios/App/App/Assets.xcassets');

// Motiv: zwei Karteikarten, vorne „Aa“, mit Haken. Zeichenfläche 100 × 100.
const art = `
  <g transform="rotate(-13 50 50)"><rect x="25" y="22" width="44" height="56" rx="9" fill="#ffc53d"/></g>
  <g transform="rotate(7 50 50)"><rect x="29" y="22" width="44" height="56" rx="9" fill="#3b1fb0" opacity=".22" transform="translate(1.2 2)"/><rect x="29" y="22" width="44" height="56" rx="9" fill="#fff"/>
  <text x="51" y="52" text-anchor="middle" font-family="Nunito" font-weight="800" font-size="24" fill="#6c4cf5">Aa</text><rect x="38" y="61" width="26" height="4.5" rx="2.25" fill="#efeaff"/></g>
  <circle cx="71" cy="73" r="12.5" fill="#1fbf8f" stroke="#fff" stroke-width="3"/><path d="M65.3 73.4l4 4 7.2-8" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const grad = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6c4cf5"/><stop offset="1" stop-color="#ff5fa2"/></linearGradient></defs>`;
const svg = (px, { bg = true, shape = 'full', scale = 1 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100" style="display:block">${grad}
  ${bg ? (shape === 'round' ? '<circle cx="50" cy="50" r="50" fill="url(#g)"/>' : `<rect width="100" height="100" rx="${shape === 'square' ? 20 : 0}" fill="url(#g)"/>`) : ''}
  <g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${art}</g></svg>`;

const W = { spa: [['die Brücke', 'el puente'], ['der Strand', 'la playa'], ['der Wald', 'el bosque'], ['die Stadt', 'la ciudad'], ['der Weg', 'el camino'], ['die Kirche', 'la iglesia'], ['das Dorf', 'el pueblo'], ['die Straße', 'la calle']] };
const mk = (id, name, date, lang, words, known, last) => ({ id, name, date, lang, lastLearned: last, words: words.map(([src, tgt], i) => ({ id: id + i, src, tgt, known: i < known })) });
const db = { lists: [
  mk('a1', 'Unidad 1: En la ciudad', '2026-12-28', 'spa', W.spa, 5, '2026-12-30'),
  mk('k2', 'Unit 3: Food', '2026-12-21', 'eng', [['der Apfel', 'apple'], ['das Brot', 'bread'], ['der Käse', 'cheese'], ['das Ei', 'egg']], 0, null),
  mk('k4', 'Unità 2: La famiglia', '2026-12-14', 'ita', [['die Mutter', 'la madre'], ['der Bruder', 'il fratello'], ['die Tante', 'la zia']], 1, '2026-12-16'),
  mk('k3', 'Unité 2: Les animaux', '2026-12-07', 'fra', [['die Katze', 'le chat'], ['der Hund', 'le chien'], ['das Pferd', 'le cheval']], 3, '2026-12-12')] };

// Plattform-Attrappe, damit die Bilder die Texte der Store-App zeigen
const stub = ([data]) => {
  localStorage.setItem('vokabeltrainer.v1', JSON.stringify(data));
  const P = { Filesystem: { writeFile: async () => ({}) } };
  Object.defineProperty(window, 'Capacitor', { get: () => ({ isNativePlatform: () => true, getPlatform: () => 'ios', registerPlugin: n => P[n] }), set() {} });
};
// Selbst gezeichnete Buchseite (keine fremden Inhalte)
const bookPage = rows => {
  const c = document.createElement('canvas'); c.width = 1500; c.height = 2000;
  const x = c.getContext('2d'); x.fillStyle = '#f4efe4'; x.fillRect(0, 0, 1500, 2000);
  x.fillStyle = '#6c4cf5'; x.font = '800 84px Nunito'; x.fillText('Vocabulario', 130, 220);
  x.fillStyle = '#26223a'; x.font = '60px Georgia, serif';
  rows.forEach(([d, f], i) => { const y = 420 + i * 175; x.fillText(f, 150, y); x.fillText(d, 850, y); x.fillRect(130, y + 62, 1240, 3); });
  return new Promise(r => c.toBlob(r));
};

const SHOTS = [
  ['aufdecken', 'Ziehen, aufdecken,\nmerken'],
  ['scannen', 'Buchseite einfach\nfotografieren'],
  ['spalten', 'Die App erkennt\ndie Vokabeln'],
  ['schreiben', 'Schreiben üben\nmit Sofort-Check'],
  ['uebersicht', 'Alle Listen und\nFortschritte im Blick'],
];
const SIZES = [
  { dir: 'apple-iphone', w: 440, h: 956, s: 3, vw: 390, vh: 800 },   // 1320 × 2868
  { dir: 'apple-ipad', w: 1032, h: 1376, s: 2, vw: 820, vh: 1060 },  // 2064 × 2752
  { dir: 'google-handy', w: 360, h: 720, s: 3, vw: 390, vh: 720 },   // 1080 × 2160
];

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(www, decodeURIComponent(q.url === '/' ? '/index.html' : q.url.split('?')[0]));
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream';
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': type }); r.end(d); });
  }).listen(0);
  const base = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  try {
    const pg = await b.newPage();
    const shoot = async (w, h, body, file, { s = 1, alpha = false } = {}) => {
      const c = s === 1 ? pg : await b.newPage({ deviceScaleFactor: s });
      await c.setViewportSize({ width: w, height: h });
      await c.goto(base + 'fonts.css');
      await c.setContent(`<base href="${base}"><link rel="stylesheet" href="fonts.css"><style>*{box-sizing:border-box}body{margin:0;font-family:Nunito;font-weight:800}</style>${body}`);
      await c.evaluate(() => Promise.all([document.fonts.load('800 20px Nunito'), ...[...document.images].map(i => i.decode())]));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await c.screenshot({ path: file, omitBackground: alpha });
      if (c !== pg) await c.close();
    };
    // Icons
    await shoot(1024, 1024, svg(1024, { scale: 1.12 }), path.join(ios, 'AppIcon.appiconset/AppIcon-512@2x.png'));
    await shoot(512, 512, svg(512, { scale: 1.12 }), path.join(store, 'google-icon-512.png'));
    for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
      const m = path.join(res, 'mipmap-' + d);
      await shoot(48 * k, 48 * k, svg(48 * k, { shape: 'square', scale: 1.1 }), path.join(m, 'ic_launcher.png'), { alpha: true });
      await shoot(48 * k, 48 * k, svg(48 * k, { shape: 'round' }), path.join(m, 'ic_launcher_round.png'), { alpha: true });
      await shoot(108 * k, 108 * k, svg(108 * k, { bg: false, scale: .68 }), path.join(m, 'ic_launcher_foreground.png'), { alpha: true });
    }
    // Startbild iPhone/iPad
    const splash = `<div style="width:2732px;height:2732px;background:linear-gradient(135deg,#6c4cf5,#ff5fa2);display:grid;place-items:center">${svg(900, { bg: false })}</div>`;
    for (const n of ['', '-1', '-2']) await shoot(2732, 2732, splash, path.join(ios, `Splash.imageset/splash-2732x2732${n}.png`));
    // Banner Google Play
    await shoot(1024, 500, `<div style="width:1024px;height:500px;background:linear-gradient(120deg,#6c4cf5,#ff5fa2);display:flex;align-items:center;gap:20px;padding:0 60px 0 30px;color:#fff">
      ${svg(400, { bg: false, scale: 1.25 })}<div><div style="font-size:66px;line-height:1.05">Vokabeltrainer</div><div style="font-size:33px;font-weight:700;margin-top:16px;line-height:1.25">Buchseite fotografieren.<br>Vokabeln lernen.</div></div></div>`, path.join(store, 'google-banner-1024x500.png'));

    // Screenshots
    for (const z of SIZES) {
      const p = await b.newPage({ viewport: { width: z.vw, height: z.vh }, deviceScaleFactor: z.s });
      p.on('pageerror', e => { throw e; });
      await p.addInitScript(stub, [db]);
      const raw = {}, snap = async n => { await p.waitForTimeout(350); raw[n] = (await p.screenshot()).toString('base64'); };
      await p.goto(base); await p.evaluate(() => document.fonts.ready); await snap('uebersicht');
      await p.evaluate(() => { startLearn('a1', 'reveal'); S.queue = ['a15', 'a16', 'a17']; S.i = 0; renderLearn(); });
      const r = await p.locator('#vs').boundingBox();
      await p.mouse.move(r.x + 32, r.y + 32); await p.mouse.down(); await p.mouse.move(r.x + 32, r.y + 155, { steps: 4 }); await snap('aufdecken'); await p.mouse.up();
      await p.evaluate(() => { S.i = 1; S.mode = 'write'; renderLearn(); S.right = ['a15']; renderLearn(); $('#ans').value = 'el pueblo'; $('#ans').classList.add('ok'); $('#fb').className = 'feedback ok'; $('#fb').textContent = '✓ Richtig!'; $('#ans').blur(); });
      await snap('schreiben');
      await p.evaluate(`viewEditor(null); $('#lang').value='spa'; $('#lang').onchange({target:$('#lang')}); $('#name').value = draft.name = 'Unidad 1: En la ciudad';
        (${bookPage})(${JSON.stringify(W.spa)}).then(bl => { window.scan = scanImage(new File([bl], 'seite.png', {type:'image/png'})); })`);
      await p.waitForSelector('#cOk');
      const box = await p.locator('#cw').boundingBox(), h = await p.locator('.h.nw').boundingBox();
      await p.mouse.move(h.x + 22, h.y + 22); await p.mouse.down(); await p.mouse.move(h.x + 22 + box.width * .03, h.y + 22 + box.height * .12, { steps: 4 }); await p.mouse.up();
      await snap('scannen'); await p.click('#cOk');
      await p.waitForSelector('#colsGo', { timeout: 120000 });
      await p.evaluate(() => scrollTo(0, $('#ocr').getBoundingClientRect().top + scrollY - 90)); await snap('spalten');
      await p.close();
      const fw = Math.min(z.w * .84, (z.h * .775) * z.vw / z.vh), fs1 = Math.round(z.w * (z.w > 800 ? .062 : .088));
      let i = 0;
      for (const [n, text] of SHOTS) await shoot(z.w, z.h, `<div style="width:${z.w}px;height:${z.h}px;overflow:hidden;background:linear-gradient(${150 + i * 12}deg,#6c4cf5,#ff5fa2);display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;color:#fff">
          <div style="font-size:${fs1}px;line-height:1.15;text-align:center;white-space:pre-line">${text}</div>
          <img src="data:image/png;base64,${raw[n]}" style="width:${fw}px;border-radius:${z.w * .07}px;border:${z.w * .016}px solid #2b2540;box-shadow:0 14px 40px rgba(43,37,64,.4)"></div>`,
        path.join(store, z.dir, `${++i}-${n}.png`), { s: z.s });
    }
    console.log('Grafiken fertig');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
