import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { normaliseOffer, priceJumpProblem } from './offers.js';
import { sampleOffers } from './sample.js';

// Reads every imported feed, normalises each offer, and splits them into
// offers safe to publish and offers held back with the reasons why.
export function loadOffers({ dataDir = 'data', sample = false, now = new Date() } = {}) {
  let raws = [];
  const dir = join(dataDir, 'offers');
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      raws.push(...JSON.parse(readFileSync(join(dir, f), 'utf8')).offers);
    }
  }
  if (sample) raws = raws.concat(sampleOffers(now));

  const prevFile = join(dataDir, 'published.json');
  const previous = existsSync(prevFile) ? JSON.parse(readFileSync(prevFile, 'utf8')) : {};

  const published = [];
  const held = [];
  const seen = new Set();
  for (const raw of raws) {
    const { offer, problems } = normaliseOffer(raw, now);
    if (seen.has(offer.id)) problems.push('duplicate id');
    seen.add(offer.id);
    const jump = offer.sample ? null : priceJumpProblem(offer, previous);
    if (jump) problems.push(jump);
    if (problems.length) held.push({ ...offer, problems });
    else published.push(offer);
  }
  return { published, held };
}
