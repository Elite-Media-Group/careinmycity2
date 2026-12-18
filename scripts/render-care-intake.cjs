'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const skipped = new Set(['.git', '.netlify', 'node_modules', 'netlify', 'scripts']);
let count = 0;

function renderForm(form) {
  const opening = /<form\b[^>]*>/i;
  const notes = /<textarea\b(?=[^>]*\bname="notes")[^>]*>[\s\S]*?<\/textarea>/i;
  const status = /(<div\b(?=[^>]*\bclass="lead-capture-success")[^>]*>)[\s\S]*?(<\/div>)/i;
  if (!notes.test(form) || !status.test(form)) throw new Error('Unexpected Care request template');
  count++;
  return form
    .replace(opening, (tag) => tag.replace(/\s+(?:method|action)="[^"]*"/gi, '')
      .replace(/>$/, ' method="post" action="/.netlify/functions/website-lead-intake">'))
    .replace(notes, '<p class="form-note">Share only contact details and when you need help. Please leave out medical or other private details.</p>' +
      '<p><label><input type="checkbox" name="lead-consent" required> I agree that CareInMyCity may contact me about this request.</label> <a href="/privacy/">Privacy policy</a></p>')
    .replace(status, '$1$2');
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith('.html')) {
      const original = fs.readFileSync(file, 'utf8');
      const rendered = original.replace(/<form\b(?=[^>]*\bdata-lead-form\b)[^>]*>[\s\S]*?<\/form>/gi, renderForm);
      if (original !== rendered) fs.writeFileSync(file, rendered);
    }
  }
}
walk(root);
if (!count) throw new Error('No Care request forms were rendered');
console.log('Rendered ' + count + ' Care request forms.');
