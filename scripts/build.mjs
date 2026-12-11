#!/usr/bin/env node
/* Writes dist/index.html from the current prototype (v5-pos-type.html, the :5204 build) as one self-contained file:
   data.js is inlined, so the page needs nothing else. Also writes the no-index headers and robots.txt. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = 'v5-pos-type.html';
let html = fs.readFileSync(path.join(ROOT, SRC), 'utf8');
const data = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
const tag = '<script src="data.js"></script>';
if (!html.includes(tag)) { console.error(`${SRC}: ${tag} not found`); process.exit(1); }
html = html.replace(tag, () => `<script>\n${data}\n</script>`);
html = html.replace(/<title>[^<]*<\/title>/, '<title>XY Retail · Service Menu</title>\n<meta name="robots" content="noindex, nofollow">');
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/index.html'), html);
fs.writeFileSync(path.join(ROOT, 'dist/_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n');
fs.writeFileSync(path.join(ROOT, 'dist/robots.txt'), 'User-agent: *\nDisallow: /\n');
const left = (html.match(/(src|href)="(?!data:|#)[^"]+"/g) || []);
console.log(`dist/index.html — ${(html.length / 1024).toFixed(0)} KB${left.length ? '\nNOT self-contained, external references: ' + [...new Set(left)].join(', ') : ', self-contained'}`);
if (left.length) process.exit(1);
