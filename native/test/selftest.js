// Automatischer Funktionstest in der echten App (Android-Emulator / iPhone-Simulator).
// Scannt ein selbst gezeichnetes Vokabelblatt, speichert, prüft Datei-Sicherung und Backup, schreibt selftest.json.
(async () => {
  const out = { platform: PLATFORM, native: NATIVE, steps: [], ok: false };
  const need = (c, what) => { if (!c) throw new Error(what); out.steps.push(what); };
  const until = async (f, what, ms = 240000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('Zeit abgelaufen: ' + what + ' | ' + ($('#ocr') || {}).textContent); await new Promise(r => setTimeout(r, 200)); } };
  addEventListener('error', e => (out.errors ||= []).push(e.message));
  try {
    await document.fonts.load('800 20px Nunito');
    need(document.fonts.check('800 20px Nunito'), 'Schrift lokal geladen');
    for (const l of ['deu', ...Object.keys(LANGS)]) need((await (await fetch(`tess/lang/${l}.traineddata`)).arrayBuffer()).byteLength > 500000, 'Sprachdaten ' + l);

    const W = [['el puente', 'die Brücke'], ['la playa', 'der Strand'], ['el bosque', 'der Wald'], ['la ciudad', 'die Stadt'], ['el camino', 'der Weg'], ['la iglesia', 'die Kirche'], ['el pueblo', 'das Dorf'], ['la calle', 'die Straße']];
    const c = document.createElement('canvas'); c.width = 1400; c.height = 1100;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1400, 1100); x.fillStyle = '#111'; x.font = '52px Georgia, serif';
    W.forEach(([f, d], i) => { x.fillText(f, 130, 160 + i * 110); x.fillText(d, 820, 160 + i * 110); });
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));

    viewEditor(null); $('#lang').value = 'spa'; $('#lang').onchange({ target: $('#lang') });
    draft.name = 'Selbsttest';
    const t0 = Date.now(), scan = scanImage(new File([blob], 't.png', { type: 'image/png' }));
    await until(() => $('#cOk'), 'Zuschneiden'); $('#cAll').click(); $('#cOk').click();
    await scan; await until(() => $('#colsGo'), 'Spalten');
    out.scanSeconds = Math.round((Date.now() - t0) / 1000);
    $('#colsGo').click();
    out.words = draft.words.map(w => `${w.tgt} = ${w.src}`);
    const hits = W.filter(([f, d]) => draft.words.some(w => w.tgt === f && w.src === d)).length;
    need(hits >= 6, `Scan offline: ${hits} von ${W.length} Paaren richtig`);
    await saveDraft(); await mirroring;
    const saved = JSON.parse((await Files.readFile(MIRROR)).data);
    need(saved.lists.some(l => l.name === 'Selbsttest'), 'Liste als Datei gesichert');
    const before = JSON.stringify(db); localStorage.removeItem(KEY); db = { lists: [] };
    await restoreMirror();
    need(JSON.stringify(db) === before, 'Liste nach geleertem Speicher wiederhergestellt');
    const sharer = Capacitor.registerPlugin('Share');
    need((await sharer.canShare()).value, 'Teilen-Menü verfügbar');
    const bk = await Files.writeFile({ path: 'probe.json', data: before, directory: 'CACHE', encoding: 'utf8' });
    need(/^file:/.test(bk.uri), 'Backup-Datei geschrieben');
    viewHome();
    await new Promise(r => setTimeout(r, 500));
    const dock = $('#dock').getBoundingClientRect(), head = document.querySelector('header');
    const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe);
    out.layout = { safe: getComputedStyle(probe).padding, screen: screen.width + 'x' + screen.height, w: innerWidth, h: innerHeight, scrollW: document.documentElement.scrollWidth, headerPadTop: getComputedStyle(head).paddingTop, titleTop: Math.round($('#title').getBoundingClientRect().top), dockBottom: Math.round(dock.bottom), dockPadBottom: getComputedStyle($('#dock')).paddingBottom };
    const sr = parseFloat(getComputedStyle(probe).paddingRight), nb = $('#new').getBoundingClientRect();
    need(nb.right <= innerWidth - sr, 'Knöpfe frei von der Kamera-Aussparung');
    need(out.layout.scrollW <= out.layout.w, 'Kein seitliches Scrollen');
    out.ok = !out.errors;
  } catch (e) { out.error = String(e && e.message || e); }
  window.SELFTEST = out;
  if (NATIVE) await Files.writeFile({ path: 'selftest.json', data: JSON.stringify(out), directory: 'DATA', encoding: 'utf8' });
})();
