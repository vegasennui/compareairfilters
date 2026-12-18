// Size search on the home page.
(() => {
  const input = document.getElementById('size-q');
  if (!input) return;
  const sizes = [...document.querySelectorAll('[data-size]')].map((a) => a.dataset.size);
  const msg = document.getElementById('size-msg');
  const go = () => {
    const m = input.value.match(/(\d{1,2}(?:\.\d+)?)\D+(\d{1,2}(?:\.\d+)?)\D+(\d(?:\.\d+)?)/);
    if (!m) { msg.textContent = 'Enter three numbers, like 16x25x1.'; return; }
    let [a, b, d] = [m[1], m[2], m[3]].map((n) => Math.ceil(Number(n)));
    if (a > b) [a, b] = [b, a];
    const size = `${a}x${b}x${d}`;
    if (sizes.includes(size)) location.href = `/sizes/${size}/`;
    else msg.innerHTML = `We don't track ${size} yet. <a href="/sizes/">See all sizes</a>.`;
  };
  document.getElementById('size-go').addEventListener('click', go);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
})();

// Safety net: if the site has not been rebuilt for a while, hide prices
// older than 72 hours in the browser rather than show stale ones.
(() => {
  const rows = [...document.querySelectorAll('.offers tbody tr')];
  const stale = rows.filter((r) => (Date.now() - new Date(r.querySelector('time')?.dateTime)) / 36e5 > 72);
  if (!stale.length) return;
  stale.forEach((r) => r.remove());
  const table = document.querySelector('.offers');
  const note = document.createElement('p');
  note.className = 'empty';
  note.textContent = stale.length === rows.length
    ? 'These prices are more than 72 hours old, so we have hidden them. Please check back soon.'
    : `${stale.length} older prices were hidden.`;
  table.closest('.table-wrap').before(note);
  if (stale.length === rows.length) {
    table.closest('.table-wrap').remove();
    document.querySelectorAll('.best-cards, .filter-tabs').forEach((el) => el.remove());
    const lede = document.querySelector('[data-price-lede]');
    if (lede) lede.textContent = 'Compare packs for this size by price per filter.';
  }
})();

// Rating filter on size pages.
document.querySelectorAll('.filter-tabs').forEach((bar) => {
  const rows = document.querySelectorAll('.offers tbody tr');
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const f = btn.dataset.filter;
    let first = true;
    rows.forEach((r) => {
      const show = f === 'all' || r.dataset.group === f;
      r.hidden = !show;
      const badge = r.querySelector('.c-rank');
      if (badge) badge.innerHTML = show && first ? '<span class="badge">Cheapest</span>' : '';
      if (show) first = false;
    });
  });
});

// "Checked 3 hours ago" from the exact time.
document.querySelectorAll('time[data-ago]').forEach((t) => {
  const h = (Date.now() - new Date(t.dateTime)) / 36e5;
  if (h < 0 || Number.isNaN(h)) return;
  t.textContent = h < 1 ? 'under an hour ago' : h < 24 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} d ago`;
  t.title = new Date(t.dateTime).toLocaleString();
});

// Count clicks through to stores, by store and filter size (no-op without analytics).
document.addEventListener('click', (e) => {
  const link = e.target.closest?.('a[data-store]');
  if (!link || !window.gtag) return;
  gtag('event', 'store_click', { store: link.dataset.store, filter_size: location.pathname.match(/^\/sizes\/([^/]+)/)?.[1] });
});
