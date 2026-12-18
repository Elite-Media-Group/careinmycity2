const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const guide = '/services/final-expense/';
const { finalExpenseTelHref } = require('../assets/data/owned_listings_config.json').consumerSupportHelp;

const sources = {
  'california/san-jose': '<p>Santa Clara County’s Medical Examiner-Coroner documents an indigent program for some cases. Ask the county about eligibility and application steps before assuming costs will be covered. <a href="https://files.santaclaracounty.gov/migrated/Interaction%20and%20Reporting%20Guidelines%20for%20MEC%20-%20PDF.pdf#page=16">County program guidance</a>.</p>',
  'south-carolina/charleston': '<p>For a death under county investigation, the <a href="https://www.charlestoncounty.gov/departments/coroner/">Charleston County Coroner</a> is a local public contact. Confirm which office serves the address and what help, if any, is available before relying on it for funeral costs.</p>',
};

const date = '2026-12-10';
const updated = new Set([guide]);

function update(file, transform) {
  const location = path.join(root, file);
  if (!fs.existsSync(location)) return;
  const before = fs.readFileSync(location, 'utf8');
  const after = transform(before);
  if (after !== before) fs.writeFileSync(location, after);
}

function insertBeforeMainEnd(html, section) {
  if (html.includes('id="final-expense-next-steps"')) return html;
  return html.replace('</main>', section + '</main>');
}

for (const state of fs.readdirSync(path.join(root, 'State'), { withFileTypes: true })) {
  if (!state.isDirectory()) continue;
  const stateDir = 'State/' + state.name;
  update(stateDir + '/index.html', html => insertBeforeMainEnd(html,
    `<section class="section" id="final-expense-next-steps"><div class="container"><h2>Planning for funeral or burial costs?</h2><p>Start with an itemized local price and check existing coverage before buying anything new.</p><p><a href="${guide}">Read the funeral cost and burial insurance guide</a> · <a href="${finalExpenseTelHref}">Call (833) 691-5024 about final expense coverage</a></p></div></section>`));
  updated.add('/state/' + state.name + '/');
  for (const city of fs.readdirSync(path.join(root, stateDir), { withFileTypes: true })) {
    if (!city.isDirectory()) continue;
    const key = state.name + '/' + city.name;
    const file = stateDir + '/' + city.name + '/final-expense-support/index.html';
    update(file, html => {
      const linked = html.replace(/href="(?:\.\.\/)+services\/final-expense-support\/index\.html"/g, 'href="' + guide + '"');
      if (!sources[key]) return linked;
      updated.add('/state/' + key + '/final-expense-support/');
      return insertBeforeMainEnd(linked, `<section class="section" id="final-expense-next-steps"><div class="container"><h2>Where can families ask about local help with funeral costs?</h2>${sources[key]}<p>Ask a funeral provider for itemized prices and bring those estimates when comparing options. <a href="${guide}">See the funeral planning checklist</a>.</p></div></section>`);
    });
  }
}

update('index.html', html => html.replace(/href="(?:\.\/)?services\/final-expense-support\/index\.html"/g, 'href="' + guide + '"'));
update('sitemap.xml', xml => xml.replace(/\s*<url>\s*<loc>https:\/\/careinmycity\.com\/services\/final-expense-support\/<\/loc>[\s\S]*?<\/url>/g, '')
  .replace(/<url>\s*<loc>https:\/\/careinmycity\.com([^<]*)<\/loc>[\s\S]*?<\/url>/g, (entry, route) => {
    if (!updated.has(route)) return entry;
    return entry.includes('<lastmod>') ? entry.replace(/<lastmod>[^<]*<\/lastmod>/, '<lastmod>' + date + '</lastmod>')
      : entry.replace('</loc>', '</loc>\n    <lastmod>' + date + '</lastmod>');
  }));

// Check the published sitemap after removing the legacy service alias.
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const locations = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1]);
if (locations.filter(url => url === 'https://careinmycity.com' + guide).length !== 1 ||
    locations.includes('https://careinmycity.com/services/final-expense-support/')) {
  throw new Error('Expected one canonical final expense guide and no redirected alias in sitemap.xml');
}
