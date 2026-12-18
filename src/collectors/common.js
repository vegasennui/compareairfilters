// Shared helpers for the price collectors. Every collector identifies itself,
// waits between requests, and backs off when a site asks it to slow down.

export const UA = 'Mozilla/5.0 (compatible; CompareAirFiltersBot/0.1; +https://compareairfilters.com/about/)';
export const DELAY_MS = 2000;

export const pause = (ms = DELAY_MS) => new Promise((r) => setTimeout(r, ms));

export const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

// Returns the page text, or null if it could not be fetched.
export async function fetchPage(url, { tries = 2 } = {}) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' } });
      if (res.ok) return await res.text();
      if (res.status === 404) return null;
      console.warn(`${url}: HTTP ${res.status}`);
      if (res.status === 429 || res.status >= 500) { await pause(15000 * attempt); continue; }
      return null;
    } catch (e) {
      console.warn(`${url}: ${e.message}`);
      await pause(5000);
    }
  }
  return null;
}
