// Baut aus der einen index.html im Hauptordner den Inhalt der Store-App (Ordner www):
// gleiche App, aber Schrift, Texterkennung und Sprachdaten liegen lokal dabei (offline).
// Mit "--selftest" kommt ein automatischer Funktionstest dazu (nur für die Prüfung auf GitHub, nie für den Store).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const nm = join(here, 'node_modules'), www = join(here, 'www');
let html = readFileSync(join(here, '..', 'index.html'), 'utf8');

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'tess', 'lang'), { recursive: true });
mkdirSync(join(www, 'fonts'));

// Schrift lokal statt Google Fonts
const RANGES = {
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
let css = '';
for (const [subset, range] of Object.entries(RANGES)) for (const weight of [400, 600, 700, 800]) {
  const file = `nunito-${subset}-${weight}-normal.woff2`;
  cpSync(join(nm, '@fontsource/nunito/files', file), join(www, 'fonts', file));
  css += `@font-face{font-family:"Nunito";font-weight:${weight};font-display:block;src:url(fonts/${file}) format("woff2");unicode-range:${range}}\n`;
}
cpSync(join(nm, '@fontsource/nunito/LICENSE'), join(www, 'fonts/LICENSE.txt'));
writeFileSync(join(www, 'fonts.css'), css);

const links = /<link[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/g;
if (!links.test(html)) throw new Error('Google-Fonts-Zeilen in index.html nicht gefunden');
html = html.replace(links, '').replace('<title>', '<link href="fonts.css" rel="stylesheet">\n<script src="capacitor.js"></script>\n<title>');
cpSync(join(nm, '@capacitor/core/dist/capacitor.js'), join(www, 'capacitor.js'));

// Texterkennung und alle Sprachen, die die App anbietet
for (const f of ['tesseract.min.js', 'worker.min.js']) cpSync(join(nm, 'tesseract.js/dist', f), join(www, 'tess', f));
for (const f of ['tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js']) cpSync(join(nm, 'tesseract.js-core', f), join(www, 'tess', f));
cpSync(join(nm, 'tesseract.js-core/LICENSE'), join(www, 'tess/LICENSE.txt'));
const langs = Object.keys(Function(`return ${html.match(/const LANGS = (\{.*?\});/)[1]}`)());
for (const l of ['deu', ...langs])
  writeFileSync(join(www, 'tess/lang', `${l}.traineddata`), gunzipSync(readFileSync(join(nm, '@tesseract.js-data', l, '4.0.0_best_int', `${l}.traineddata.gz`))));

if (process.argv.includes('--selftest')) {
  cpSync(join(here, 'test/selftest.js'), join(www, 'selftest.js'));
  html = html.replace('</body>', '<script src="selftest.js"></script>\n</body>');
}
writeFileSync(join(www, 'index.html'), html);

const rest = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="https?:[^"]+"/g)];
if (rest.length) throw new Error('Externe Dateien in der Store-App: ' + rest.map(m => m[0]).join(' '));
console.log(`www fertig: ${langs.length} Fremdsprachen + Deutsch${process.argv.includes('--selftest') ? ' (Testversion)' : ''}`);
