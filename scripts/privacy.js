// Gizlilik politikasının tek kaynağı src/i18n/{tr,en}.json (uygulama içindeki ekran da onu gösterir).
// Metin değişince `npm run privacy` PRIVACY.md ve docs/privacy/index.html dosyalarını yeniden üretir.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SECTIONS = ['noCollection', 'access', 'recordings', 'backup', 'delete', 'responsibility', 'contact'];

// Yalnızca iPhone sürümünde farklı olan bölümler ("….ios" anahtarları); kayıt sorumluluğu orada yoktur.
const IOS_SECTIONS = ['access', 'recordings', 'backup', 'delete'];

const load = lang => {
  const texts = JSON.parse(fs.readFileSync(path.join(root, `src/i18n/${lang}.json`), 'utf8'));
  const get = key => texts[key].replaceAll('{appName}', texts['app.name']);
  return {
    lang,
    title: `${get('app.name')}: ${get('privacy.title')}`,
    updated: get('privacy.updated'),
    sections: [
      ...SECTIONS.map(s => ({ title: get(`privacy.${s}Title`), body: get(`privacy.${s}`) })),
      ...IOS_SECTIONS.map(s => ({
        title: `iPhone: ${texts[`privacy.${s}Title.ios`] ?? get(`privacy.${s}Title`)}`,
        body: get(`privacy.${s}.ios`),
      })),
    ],
  };
};
const policies = [load('tr'), load('en')];

const markdown = p =>
  [`# ${p.title}`, `_${p.updated}_`, ...p.sections.flatMap(s => [`## ${s.title}`, s.body.replaceAll('• ', '- ')])].join('\n\n');
fs.writeFileSync(path.join(root, 'PRIVACY.md'), `${policies.map(markdown).join('\n\n---\n\n')}\n`);

const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const article = p => `<article lang="${p.lang}" id="${p.lang}">
<h1>${escape(p.title)}</h1>
<p class="meta">${escape(p.updated)}</p>
${p.sections.map(s => `<h2>${escape(s.title)}</h2>\n<p>${escape(s.body).replaceAll('\n', '<br>\n')}</p>`).join('\n')}
</article>`;
fs.writeFileSync(
  path.join(root, 'docs/privacy/index.html'),
  `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dialwise / Rehberim: Gizlilik politikası, Privacy policy</title>
<style>
:root { color-scheme: light dark; }
body { font: 16px/1.6 system-ui, sans-serif; max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { font-size: 1.6rem; } h2 { font-size: 1.15rem; margin-top: 2rem; } .meta { opacity: .7; }
article + article { margin-top: 4rem; border-top: 1px solid #8886; padding-top: 2rem; }
</style>
</head>
<body>
<nav><a href="#tr">Türkçe</a> · <a href="#en">English</a></nav>
${policies.map(article).join('\n')}
</body>
</html>
`,
);
