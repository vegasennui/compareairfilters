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

// Dehumidifier size calculator: what covers the space, cheapest first. AlorAir prices are
// left out if the page is stale (the marker is removed with the old prices above).
document.querySelectorAll('[data-dehu-size]').forEach((form) => {
  const models = JSON.parse(form.dataset.models);
  const fresh = Boolean(form.querySelector('[data-live]'));
  const { area, seal, pump } = form.elements;
  const out = form.querySelector('[data-out]');
  const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const priceOf = (m) => (m.live && !fresh ? null : m.price);
  const run = () => {
    const need = Number(area.value);
    if (!(need > 0)) { out.textContent = 'Enter your square feet to see what fits.'; return; }
    const fits = models.filter((m) => m.covers[seal.value] >= need && (!pump.value || m.pump))
      .sort((a, b) => (priceOf(a) ?? 1e9) - (priceOf(b) ?? 1e9) || a.pints - b.pints);
    if (!fits.length) { out.textContent = 'No single model here covers that. Use two units, or seal the space better first.'; return; }
    const list = document.createElement('ol');
    for (const m of fits.slice(0, 3)) {
      const li = document.createElement('li');
      const a = Object.assign(el('a', `View at ${m.store}`), { href: m.url, target: '_blank', rel: 'sponsored nofollow noopener' });
      a.dataset.store = m.store; a.dataset.product = m.id;
      const price = priceOf(m);
      li.append(el('strong', m.name), `: ${price ? `${usd(price)}, ` : ''}${m.pints} pints a day, covers about ${m.covers[seal.value].toLocaleString('en-US')} sq ft${m.pump ? ', built-in pump' : ''}. `, a);
      list.append(li);
    }
    out.replaceChildren(el('b', fits.length === 1 ? '1 model fits' : `${fits.length} models fit`), el('span', fits.length > 3 ? '. The 3 cheapest:' : fits.length > 1 ? ', cheapest first:' : ':'), list);
  };
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
});

// Dehumidifier running cost.
document.querySelectorAll('[data-dehu-cost]').forEach((form) => {
  const { model, pints, months, rate } = form.elements;
  const out = form.querySelector('[data-out]');
  const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const run = () => {
    const most = Number(model.selectedOptions[0].dataset.most);
    const p = Number(pints.value), n = Math.min(12, Number(months.value)), r = Number(rate.value) / 100;
    if (!(p > 0 && n > 0 && r > 0)) { out.textContent = 'Fill in every box to see the cost.'; return; }
    const used = Math.min(p, most);
    const month = used * 0.473176 / Number(model.value) * r * 365 / 12;
    const total = document.createElement('b');
    total.textContent = `About ${usd(month)} a month`;
    out.replaceChildren(total, `, or ${usd(month * n)} a year.${p > most ? ` This model removed at most ${most} pints a day in its test, so that is the cost of running non-stop.` : ''}`);
  };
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

// Count clicks through to stores, by store and filter size or product (no-op without analytics).
document.addEventListener('click', (e) => {
  const link = e.target.closest?.('a[data-store]');
  if (!link || !window.gtag) return;
  gtag('event', 'store_click', { store: link.dataset.store, filter_size: location.pathname.match(/^\/sizes\/([^/]+)/)?.[1], product: link.dataset.product });
});

// DIY air cleaner: filters plus fan, the cost per unit of clean air, and a year of filters.
document.querySelectorAll('[data-cleaner]').forEach((form) => {
  const builds = JSON.parse(form.dataset.builds);
  if (!builds.length) return;
  const { design, store, fan, changes } = form.elements;
  const out = form.querySelector('[data-out]');
  const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const line = (text) => Object.assign(document.createElement('span'), { textContent: text, className: 'calc-line' });
  const run = () => {
    const b = builds.find((x) => x.id === design.value), d = b.by[store.value];
    if (!d) { out.replaceChildren(line(`We have no current price at ${store.value} for the filters this design needs.`)); return; }
    const f = Math.min(300, Math.max(0, Number(fan.value) || 0)), n = Math.min(24, Math.max(0, Math.round(Number(changes.value)) || 0));
    const total = Object.assign(document.createElement('b'), { textContent: `${usd(d.filters + f)} to build` });
    out.replaceChildren(total,
      line(`${usd(d.filters)} for filters from ${d.from}${d.spare ? ` (${d.spare} left over)` : ''} and ${usd(f)} for the fan. Cardboard and tape are extra.`),
      line(`Cleans about ${b.rate} cubic feet of air a minute, enough for a room of about ${b.room} square feet.`),
      ...(n ? [line(`New filters ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`} a year: up to ${usd(d.filters * n)} at today's prices.`)] : []));
  };
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
});
