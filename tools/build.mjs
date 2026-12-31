import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const out = 'docs', V = new Date().toISOString().slice(0, 10).split('-').reverse().join('.');
await rm(out, { recursive: true, force: true }); await mkdir(out + '/fonts', { recursive: true });
await build({ entryPoints: ['src/app.jsx'], bundle: true, minify: true, format: 'iife', target: ['safari16', 'chrome109'], jsx: 'automatic', jsxImportSource: 'preact', outfile: out + '/app.js', define: { VERSAO: JSON.stringify(V), TESTE: 'false' }, legalComments: 'none' });
await build({ entryPoints: ['src/style.css'], bundle: true, minify: true, outfile: out + '/app.css', external: ['*.woff2'], target: ['safari16'] });
await build({ entryPoints: ['src/instala.js'], minify: true, target: ['safari16'], outfile: out + '/instala.js' });
for (const [p, n] of [['geist', 'geist-latin-wght-normal'], ['geist', 'geist-latin-ext-wght-normal'], ['geist-mono', 'geist-mono-latin-wght-normal']]) await cp(`node_modules/@fontsource-variable/${p}/files/${n}.woff2`, `${out}/fonts/${n}.woff2`);
await cp('public', out, { recursive: true });
let html = await readFile('src/index.html', 'utf8'), start = []; try { start = (await readdir('public/aberturas')).filter((f) => f.endsWith('.png')); } catch { /* sem imagens de abertura */ }
html = html.replace('<!--ABERTURAS-->', start.map((f) => { const [, w, h, r, o] = f.match(/^(\d+)x(\d+)@(\d)-(\w+)\.png$/); return `<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: ${o})" href="aberturas/${f}">`; }).join('\n'));
await writeFile(out + '/index.html', html);
await writeFile(out + '/manifest.webmanifest', JSON.stringify({ id: './', name: 'Suíça', short_name: 'Suíça', description: 'Faculdade, dinheiro, treino e metas em um lugar só.', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', background_color: '#0B0716', theme_color: '#0D1012', icons: [{ src: 'icons/icone-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icone-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
const walk = async (d) => (await Promise.all((await readdir(join(out, d), { withFileTypes: true })).map((e) => (e.isDirectory() ? walk(join(d, e.name)) : join(d, e.name))))).flat();
const files = (await walk('')).filter((f) => !f.startsWith('aberturas/')), h = createHash('sha256'); for (const f of files.sort()) h.update(f).update(await readFile(join(out, f)));
await writeFile(out + '/sw.js', (await readFile('src/sw.js', 'utf8')).replace('__VERSAO__', h.digest('hex').slice(0, 10)).replace('__LISTA__', JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])));
console.log('pronto em docs/,', files.length, 'arquivos');

// o GitHub Pages serve a pasta docs do jeito que está
await writeFile(out + '/.nojekyll', '');
await cp('node_modules/@fontsource-variable/geist/LICENSE', out + '/fonts/LICENSE.txt');
// versão de teste: tudo em um arquivo só, para abrir sem instalar
const t = (await build({ entryPoints: ['src/app.jsx'], bundle: true, minify: true, write: false, format: 'iife', target: ['safari16'], jsx: 'automatic', jsxImportSource: 'preact', define: { VERSAO: JSON.stringify(V + ' teste'), TESTE: 'true' }, legalComments: 'none' })).outputFiles[0].text, svg = 'data:image/svg+xml;base64,' + (await readFile('public/abertura.svg')).toString('base64');
let css = await readFile(out + '/app.css', 'utf8'); for (const f of await readdir(out + '/fonts')) css = css.replaceAll('fonts/' + f, 'data:font/woff2;base64,' + (await readFile(join(out, 'fonts', f))).toString('base64'));
const page = (await readFile('src/index.html', 'utf8')).replace(/<meta name="(referrer|robots|mobile-web-app-capable|apple-[^"]*)"[^>]*>\n|<meta http-equiv[^>]*>\n|<link [^>]*>\n|<!--ABERTURAS-->\n|<script[^>]*><\/script>\n/g, '').replace('</title>', '</title>\n<meta name="claude:search" content="App pessoal de organização para estudante, versão de teste. Junta grade de aulas, estudo, provas, dinheiro, treino, comida e metas em cinco abas. Visual escuro com números feitos de pixels e um bulldog de óculos na abertura.">').replace('</head>', () => '<style>' + css + '</style>\n</head>').replace('</body>', () => '<script>' + t.replace(/<\/script/g, '<\\/script') + '</script>\n</body>').replaceAll('src="abertura.svg"', 'src="' + svg + '"').replace('"abertura.svg"', '"' + svg + '"');
await mkdir('teste', { recursive: true }); await writeFile('teste/index.html', page); console.log('versão de teste:', Math.round(page.length / 1024), 'KB');
