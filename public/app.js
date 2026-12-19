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
  document.querySelectorAll('[data-checked]').forEach((c) => {
    if ((Date.now() - new Date(c.dataset.checked)) / 36e5 > 72) c.remove();
  });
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
    document.querySelectorAll('.best-cards, .filter-tabs, .show-all').forEach((el) => el.remove());
    const lede = document.querySelector('[data-price-lede]');
    if (lede) lede.textContent = 'Compare packs for this size by price per filter.';
  }
})();

// Rating tabs on size pages. Each tab shows its 10 cheapest rows until "Show all".
document.querySelectorAll('.filter-tabs').forEach((bar) => {
  const rows = [...document.querySelectorAll('.offers tbody tr')];
  const buttons = [...bar.querySelectorAll('button')];
  const more = document.querySelector('.show-all');
  const moreBtn = more.querySelector('button');
  const first = Number(moreBtn.dataset.first);
  const inTab = (r, tab) => tab === 'all' || (tab === 'pleated' ? 'pleated' in r.dataset : r.dataset.group === tab);
  const show = (tab, all) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === tab)));
    const list = rows.filter((r) => inTab(r, tab));
    const shown = new Set(all ? list : list.slice(0, first));
    rows.forEach((r) => {
      r.hidden = !shown.has(r);
      r.querySelector('.c-rank').innerHTML = r === list[0] ? '<span class="badge">Cheapest</span>' : '';
    });
    more.hidden = list.length <= shown.size;
    moreBtn.textContent = `Show all ${list.length}`;
    return list;
  };
  const current = () => buttons.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.filter;
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn) show(btn.dataset.filter, false);
  });
  moreBtn.addEventListener('click', () => {
    const list = show(current(), true);
    list[first]?.querySelector('a').focus({ preventScroll: true }); // keep keyboard users in place
  });
  // Old prices may have been removed above, so recount and refill the first rows.
  buttons.forEach((b) => {
    const n = rows.filter((r) => inTab(r, b.dataset.filter)).length;
    b.querySelector('[data-count]').textContent = n;
    if (!n) b.hidden = true;
  });
  const start = buttons.find((b) => b.dataset.filter === current() && !b.hidden) ?? buttons.find((b) => !b.hidden);
  if (start) show(start.dataset.filter, false);
});

// Cost calculator.
document.querySelectorAll('[data-calc]').forEach((form) => {
  const prices = JSON.parse(form.dataset.prices);
  const { size, group, count, months } = form.elements;
  const out = form.querySelector('[data-out]');
  const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const run = () => {
    const each = prices[size.value]?.[group.value];
    const n = Math.min(20, Math.max(1, Math.round(Number(count.value)) || 1));
    if (!each) { out.textContent = 'We have no current price for that rating in this size. Try another rating.'; return; }
    const perYear = n * 12 / Number(months.value);
    const total = document.createElement('b');
    total.textContent = `About ${usd(each * perYear)} a year`;
    const link = document.createElement('a');
    link.href = `/sizes/${size.value}/`;
    link.textContent = `Compare ${size.value} prices`;
    out.replaceChildren(total, `: ${Math.round(perYear * 10) / 10} filters at ${usd(each)} each, the cheapest pack today. `, link);
  };
  size.addEventListener('change', () => { months.value = size.selectedOptions[0].dataset.months; });
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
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
