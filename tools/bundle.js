// Bündelt alles zu einer einzigen, lesbaren HTML-Datei: quizzlings.html (läuft auch per Doppelklick).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
const root = new URL('..', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const done = new Set(), out = [];
function add(file) {
  if (done.has(file)) return;
  done.add(file);
  let src = read(file);
  const names = [];
  src = src.replace(/^import \{([^}]+)\} from '([^']+)';$/gm, (_, n, p) => { const f = normalize(join(dirname(file), p)); add(f); return `const {${n}} = modules['${f}'];`; })
    .replace(/^export (const|class|function|async function) (.+)$/gm, (_, k, rest) => {
      if (k === 'const' && !/=>/.test(rest) && rest.includes(', ')) for (const m of rest.matchAll(/(\w+) = /g)) names.push(m[1]); else names.push(rest.match(/^\w+/)[0]);
      return `${k} ${rest}`;
    });
  out.push(`// ===== ${file} =====\nmodules['${file}'] = (() => {\n${src}${names.length ? `return { ${names.join(', ')} };\n` : ''}})();`);
}
add('main.js');
const js = `const modules = {};\nwindow.QUIZZLINGS_DATA = ${read('data/levels.json').trim()};\nwindow.QUIZZLINGS_SPRITES = ${JSON.stringify(JSON.parse(read('data/sprites/index.json')).map(s => ({ ...s, src: 'data:image/png;base64,' + readFileSync(new URL(s.src, root)).toString('base64') })))};\nwindow.QUIZZLINGS_MUSIC = ${read('data/music.json').trim()};\n${out.join('\n\n')}`.replace(/<\/script/g, '<\\/script');
const html = read('index.html').replace(/<!-- app -->[^]*?<!-- \/app -->\n/, '').replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}</style>`).replace('<script type="module" src="main.js"></script>', () => `<script>\n${js}\n</script>`);
writeFileSync(new URL('quizzlings.html', root), html);
console.log('quizzlings.html', Math.round(html.length / 1024), 'KB,', done.size, 'Module');
