import { parseSize, typicalActual } from './sizes.js';

// Simple drawings, written as .svg files so image search can find them too.
const INK = '#15202b', MUTED = '#4a5866', ACCENT = '#0b6e63', SOFT = '#e3f2ef', LINE = '#9fb3ad';
const text = (x, y, s, { size = 15, fill = INK, anchor = 'middle', weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${s}</text>`;
const open = (w, h, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" role="img"><title>${title}</title><rect width="${w}" height="${h}" fill="#fff"/>`;

// A filter drawn to scale, with the nominal sides and the typical actual size.
export function sizeSvg(size) {
  const { w, h, d } = parseSize(size);
  const scale = 190 / Math.max(w, h);
  const fw = w * scale, fh = h * scale, dep = 8 + d * 5;
  const x = 180 - fw / 2, y = 52 + (190 - fh) / 2;
  const pleats = [];
  for (let px = x + 14; px < x + fw - 8; px += 11) pleats.push(`<path d="M${px.toFixed(1)} ${(y + 10).toFixed(1)}V${(y + fh - 10).toFixed(1)}" stroke="${LINE}" stroke-width="2"/>`);
  return `${open(360, 320, `${size} air filter size: ${w} inches wide, ${h} inches high, ${d} inch deep`)}
${text(180, 26, `${w} × ${h} × ${d} air filter`, { size: 18, weight: 700 })}
<path d="M${x} ${y}l${dep} ${-dep / 2}h${fw}l${-dep} ${dep / 2}z" fill="${SOFT}" stroke="${ACCENT}" stroke-width="2" stroke-linejoin="round"/>
<path d="M${x + fw} ${y}l${dep} ${-dep / 2}v${fh}l${-dep} ${dep / 2}z" fill="#cfe6e1" stroke="${ACCENT}" stroke-width="2" stroke-linejoin="round"/>
<rect x="${x}" y="${y}" width="${fw}" height="${fh}" fill="#fff" stroke="${ACCENT}" stroke-width="5"/>
${pleats.join('')}
${text(x + fw / 2, y + fh + 22, `${w} in`, { weight: 600 })}
${text(x - 12, y + fh / 2 + 5, `${h} in`, { weight: 600, anchor: 'end' })}
${text(x + fw + dep + 8, y + 4, `${d} in deep`, { weight: 600, anchor: 'start', size: 14 })}
${text(180, 300, `Typical actual size: ${typicalActual(size)} in`, { size: 14, fill: MUTED })}
</svg>`;
}

// Which way the arrow points: from the return air, through the filter, to the blower.
export function directionSvg() {
  const arrow = (x1, x2, y) => `<path d="M${x1} ${y}H${x2 - 10}" stroke="${ACCENT}" stroke-width="5"/><path d="M${x2} ${y}l-16 -9v18z" fill="${ACCENT}"/>`;
  return `${open(640, 300, 'Air filter direction: the arrow points toward the furnace or air handler')}
${text(320, 30, 'The arrow points toward the furnace', { size: 19, weight: 700 })}
<rect x="24" y="80" width="150" height="150" rx="8" fill="${SOFT}" stroke="${ACCENT}" stroke-width="2"/>
${text(99, 145, 'Return air', { weight: 700 })}${text(99, 167, 'from your rooms', { size: 13, fill: MUTED })}
<rect x="294" y="70" width="36" height="170" fill="#fff" stroke="${INK}" stroke-width="3"/>
${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M298 ${78 + i * 20}l28 10l-28 10" fill="none" stroke="${LINE}" stroke-width="2"/>`).join('')}
${text(312, 264, 'Filter', { weight: 700 })}
<rect x="452" y="80" width="164" height="150" rx="8" fill="#eef1f3" stroke="${INK}" stroke-width="2"/>
${text(534, 145, 'Furnace or', { weight: 700 })}${text(534, 167, 'air handler', { weight: 700 })}
${arrow(190, 280, 155)}${arrow(346, 436, 155)}
</svg>`;
}
