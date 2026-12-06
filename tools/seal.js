#!/usr/bin/env node
/* Seals your ASCII art so only the passphrase can open it.

   node tools/seal.js <art.txt> "<passphrase>" [--title "TEXT"] [--note "TEXT"] [--out file]

   Writes assets/secret/sealed.json (AES-256-GCM, key from PBKDF2-SHA256, 250k rounds).
   The art file itself is never copied anywhere: keep it OUT of the repo (secret-source/ is git-ignored). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const argv = process.argv.slice(2), pos = [], opt = {};
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[++i]; } else pos.push(argv[i]);
}
if (pos.length < 2) {
  console.error('Usage: node tools/seal.js <art.txt> "<passphrase>" [--title "TEXT"] [--note "TEXT"] [--out file]');
  process.exit(1);
}
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');   /* same rule as js/secret.js */
const art = fs.readFileSync(pos[0], 'utf8').replace(/\r\n?/g, '\n').replace(/\s+$/, '');
if (!art) { console.error('That art file is empty.'); process.exit(1); }
const pass = norm(pos[1]);
if (pass.length < 4) { console.error('Use a passphrase of at least 4 characters. Longer is safer.'); process.exit(1); }

const payload = JSON.stringify({ art, title: opt.title || '', note: opt.note || '' });
const iter = 250000, salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(pass, salt, iter, 32, 'sha256');
const c = crypto.createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([c.update(payload, 'utf8'), c.final()]);
const data = Buffer.concat([ct, c.getAuthTag()]);          /* WebCrypto expects the tag at the end */

const out = opt.out || path.join(__dirname, '..', 'assets', 'secret', 'sealed.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ v: 1, iter, salt: salt.toString('base64'), iv: iv.toString('base64'), data: data.toString('base64') }));

/* prove it opens before you rely on it */
const j = JSON.parse(fs.readFileSync(out, 'utf8'));
const d = crypto.createDecipheriv('aes-256-gcm', crypto.pbkdf2Sync(pass, Buffer.from(j.salt, 'base64'), j.iter, 32, 'sha256'), Buffer.from(j.iv, 'base64'));
const raw = Buffer.from(j.data, 'base64'); d.setAuthTag(raw.subarray(raw.length - 16));
const back = JSON.parse(Buffer.concat([d.update(raw.subarray(0, raw.length - 16)), d.final()]).toString('utf8'));
if (back.art !== art) { console.error('Round trip failed.'); process.exit(1); }
const lines = art.split('\n');
console.log('Sealed ' + lines.length + ' lines (widest ' + Math.max(...lines.map(l => l.length)) + ' characters) into ' + path.relative(process.cwd(), out));
if (Math.max(...lines.map(l => l.length)) > 140) console.log('Heads up: that is very wide. Under about 110 characters stays readable on phones.');
