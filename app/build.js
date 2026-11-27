// Unisce i sorgenti numerati in app/dist/: index.html (script e stile in linea), sw.js, manifest, font, icone.
// Uso: node app/build.js   (nessuna dipendenza)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const QUI = __dirname, SRC = path.join(QUI, 'src'), DIST = path.join(QUI, 'dist');
const leggi = f => fs.readFileSync(f, 'utf8');
const par = JSON.parse(leggi(path.join(QUI, '..', 'raccoglitore', 'parametri.json'))).app;

const js = `const PARAMETRI = ${JSON.stringify(par)};\n` +
  fs.readdirSync(SRC).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => `/* ${f} */\n` + leggi(path.join(SRC, f))).join('\n');
const famiglie = [['Newsreader', 'newsreader', [400, 500, 600]], ['Space Grotesk', 'space-grotesk', [400, 500, 600]],
  ['Space Mono', 'space-mono', [400]], ['Poppins', 'poppins', [600]]];
const RANGE = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
};
const font = famiglie.flatMap(([nome, file, pesi]) => pesi.flatMap(p => ['latin-ext', 'latin'].map(s =>
  `@font-face{font-family:'${nome}';font-style:normal;font-weight:${p};font-display:swap;src:url(font/${file}-${s}-${p}-normal.woff2) format('woff2');unicode-range:${RANGE[s]}}`))).join('\n');
const css = font + '\n' + leggi(path.join(SRC, 'style.css'));
const hash = crypto.createHash('sha256').update(js).digest('base64');
const csp = `default-src 'self'; script-src 'self' 'sha256-${hash}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`;
const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="theme-color" content="#F9FBFA">
<meta name="description" content="scia mette in ordine da sola le notizie serie, lungo una linea del tempo.">
<title>scia</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<style>
${css}
</style>
</head>
<body>
<div id="avvio" hidden></div>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'font'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
for (const f of fs.readdirSync(path.join(QUI, 'font'))) fs.copyFileSync(path.join(QUI, 'font', f), path.join(DIST, 'font', f));
const icone = ['favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
icone.forEach(f => fs.copyFileSync(path.join(QUI, 'marchio', f), path.join(DIST, f)));
fs.writeFileSync(path.join(DIST, 'manifest.webmanifest'), JSON.stringify({
  name: 'scia', short_name: 'scia', lang: 'it', start_url: './', scope: './', display: 'standalone',
  background_color: '#0E1D2A', theme_color: '#0E1D2A', description: 'Le notizie serie, in ordine, lungo una linea del tempo.',
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
}, null, 1));
const versione = crypto.createHash('sha1').update(html).digest('hex').slice(0, 10);
const guscio = ['./', 'index.html', 'manifest.webmanifest', ...icone, ...fs.readdirSync(path.join(QUI, 'font')).filter(f => f.endsWith('.woff2')).map(f => 'font/' + f)];
fs.writeFileSync(path.join(DIST, 'sw.js'), leggi(path.join(SRC, 'sw.js')).replace('__VERSIONE__', versione).replace('__GUSCIO__', JSON.stringify(guscio)));
console.log(`app/dist pronta: index.html ${(html.length / 1024).toFixed(1)} kB, versione ${versione}`);
