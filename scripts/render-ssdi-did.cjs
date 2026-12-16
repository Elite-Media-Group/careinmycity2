'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const { ssdiDid, ssdiTelHref } = require('../assets/data/owned_listings_config.json').consumerSupportHelp;
if (!/^1\d{10}$/.test(ssdiDid) || ssdiTelHref !== 'tel:' + ssdiDid) throw Error('Invalid SSDI number');
const marker = 'REPLACE_WITH_SSDI_DID';
const display = '(' + ssdiDid.slice(1,4) + ') ' + ssdiDid.slice(4,7) + '-' + ssdiDid.slice(7);
let pages = 0;
for (const rel of fs.readdirSync(root, {recursive:true})) {
  if (rel.split(path.sep).some(p=>p.startsWith('.') || p === 'node_modules')) continue;
  if (!rel.endsWith('.html') && !rel.endsWith('/assets/site.js') && rel !== 'assets/site.js') continue;
  const file = path.join(root,rel);
  const original = fs.readFileSync(file,'utf8');
  const html = rel.endsWith('.html');
  if (html && !original.includes(marker) && !original.includes('data-ssdi-did') && !rel.endsWith('/ssdi/index.html')) continue;
  // Remove the pre-launch warning before replacing its comparison literal.
  const out = original.replace(/if \(link\.getAttribute\('href'\) === 'tel:REPLACE_WITH_SSDI_DID'\) \{[^}]*\}/g,'')
    .replaceAll('tel:' + marker, ssdiTelHref)
    .replaceAll('>' + marker + '</a>', '>' + display + '</a>')
    .replace(/<a\b[^>]*\bdata-ssdi-did\b[^>]*>/gi, a=>a.replace(/href="tel:[^"]*"/, 'href="'+ssdiTelHref+'"'));
  if (out.includes(marker) || out.includes('Add SSDI DID before launch') || !out.includes(ssdiTelHref)) throw Error('Check SSDI links in ' + rel);
  if (html) pages++;
  if (out !== original) fs.writeFileSync(file,out);
}
if (!pages) throw Error('No SSDI pages found');
console.log('Verified SSDI links on '+pages+' HTML pages and search assets.');
