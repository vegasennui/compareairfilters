// Tells search engines that use IndexNow (Bing, Yandex, Seznam and others) about
// the site's pages. Needs no account: the key file in public/ proves ownership.
//
//   node src/indexnow.js            submit every URL in the live sitemap
import { readdirSync } from 'node:fs';
import { SITE } from './site.js';

const keyFile = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error('No IndexNow key file in public/.'); process.exit(1); }
const key = keyFile.slice(0, -4);
const sitemap = await (await fetch(`${SITE.url}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) { console.log('Sitemap is empty; nothing to submit.'); process.exit(0); }

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE.url).host, key, keyLocation: `${SITE.url}/${keyFile}`, urlList }),
});
console.log(`IndexNow: HTTP ${res.status} for ${urlList.length} URLs`);
if (res.status >= 400) process.exit(1);
