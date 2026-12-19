// Prints how many hours ago a store's prices were last checked: node tools/price-age.mjs nordicpure
import { readFileSync } from 'node:fs';
let hours = 999;
try {
  const { offers } = JSON.parse(readFileSync(`data/offers/${process.argv[2]}.json`, 'utf8'));
  hours = Math.round((Date.now() - Math.max(...offers.map((o) => Date.parse(o.checkedAt)))) / 36e5);
} catch { /* missing or unreadable counts as old */ }
console.log(Number.isFinite(hours) ? hours : 999);
