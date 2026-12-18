/* Preview a draft fragment inside the live input-gallery template, in Prism Night or Day.
   Writes a standalone HTML page and screenshots it with headless Chrome. It uses no
   DevTools port and a throwaway profile, so several writers can run it at once.

     node catalog/_preview_fragment.mjs <fragment.html> <night|day> <out.png> [--all] [--width 1440] [--height 2400]

   By default every pre-existing section is hidden, so only the fragment's tiles show.
   --all keeps the whole gallery. Env: PRISM_HTML (alternate Prism.html), PRISM_CHROME.
   Also writes <out>.html beside the PNG, so the page can be opened by hand for hover/focus checks.
   Batch intake rules: docs/adr/ADR-0001-inspiration-only-intake.md, docs/sop-element-intake.md.
   Zero deps. */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveChrome } from './_chrome.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const all = args.includes('--all'); if (all) args.splice(args.indexOf('--all'), 1);
const width = Number(flag('--width', 1440)), height = Number(flag('--height', 2400));
const [fragPath, mode, outPng] = args;
if (!fragPath || !/^(night|day)$/.test(mode || '') || !outPng) {
  console.error('Usage: node catalog/_preview_fragment.mjs <fragment.html> <night|day> <out.png> [--all] [--width N] [--height N]');
  process.exit(1);
}

const HTML = process.env.PRISM_HTML ? resolve(process.env.PRISM_HTML) : resolve(HERE, '../Prism.html');
const src = readFileSync(HTML, 'utf8').replace(/\r\n/g, '\n');

const open = '<script type="text/html" id="pg-input">';
const a = src.indexOf(open);
if (a < 0) { console.error('pg-input template not found'); process.exit(1); }
const b = src.indexOf('</script>', a + open.length);
let tpl = src.slice(a + open.length, b).replace(/<\\\/script>/g, '</script>');

// The wrap's closing </div> sits right before the copyViz script. (_splice.mjs's older `input` anchor no
// longer matches: a past batch left a trailing script before the wrap closes.)
const ANCHOR = '\n</div>\n\n<script>\nfunction copyViz(btn){';
const at = tpl.indexOf(ANCHOR);
if (at < 0 || tpl.indexOf(ANCHOR, at + 1) >= 0) { console.error('input anchor not found exactly once'); process.exit(1); }

const frag = readFileSync(resolve(fragPath), 'utf8');
const marker = '<div id="pvw-batch-start" hidden></div>\n';
tpl = tpl.slice(0, at + 1) + marker + frag + '\n' + tpl.slice(at + 1); // inside the wrap, after the last section

const themeVar = mode === 'night' ? 'PRISM_DARK_CSS' : 'PRISM_LIGHT_CSS';
const m = src.match(new RegExp('var ' + themeVar + '=("(?:[^"\\\\]|\\\\.)*");'));
if (!m) { console.error('theme css not found: ' + themeVar); process.exit(1); }
const themeCss = JSON.parse(m[1]);
const themeId = mode === 'night' ? 'prism-dark' : 'prism-light';

const hide = all ? '' : `<script>addEventListener('DOMContentLoaded',function(){var s=document.getElementById('pvw-batch-start');for(var e=s&&s.previousElementSibling;e;e=e.previousElementSibling){if(e.matches('h3.sec,.gallery,.grid'))e.style.display='none'}})<\/script>`;
tpl = tpl.replace('<html', `<html data-theme="${themeId}" data-rf-mode="${mode === 'night' ? 'night' : 'day'}"`)
         .replace('</head>', `<style id="pvw-theme">${themeCss}</style>${hide}</head>`);

const outHtml = resolve(outPng).replace(/\.png$/i, '') + '.html';
writeFileSync(outHtml, tpl);

const profile = mkdtempSync(resolve(tmpdir(), 'pvw-chrome-'));
execFileSync(resolveChrome(), [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--virtual-time-budget=3000',
  `--screenshot=${resolve(outPng)}`, pathToFileURL(outHtml).href,
], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 });
console.log(`preview ${mode}: ${resolve(outPng)}  (page: ${outHtml})`);
