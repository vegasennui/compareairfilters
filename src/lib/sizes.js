// Common residential HVAC filter sizes (nominal, in inches).
// Each size gets its own page, which is where most search traffic lands. Only add a
// size that people search for and at least two of our stores sell.
export const SIZES = [
  '8x8x1', '8x20x1', '8x24x1', '8x30x1', '10x10x1', '10x20x1', '10x24x1', '10x25x1', '10x30x1',
  '12x12x1', '12x14x1', '12x16x1', '12x18x1', '12x20x1', '12x24x1', '12x25x1', '12x30x1', '12x36x1',
  '13x20x1', '13x21x1', '13x25x1', '14x14x1', '14x16x1', '14x18x1', '14x20x1', '14x22x1', '14x24x1',
  '14x25x1', '14x28x1', '14x30x1', '14x36x1', '15x20x1', '15x25x1', '15x30x1', '16x16x1', '16x18x1',
  '16x20x1', '16x21x1', '16x22x1', '16x24x1', '16x25x1', '16x30x1', '16x36x1', '17x17x1', '17x20x1',
  '17x21x1', '17x22x1', '17x25x1', '18x18x1', '18x20x1', '18x22x1', '18x24x1', '18x25x1', '18x30x1',
  '18x36x1', '19x19x1', '20x20x1', '20x21x1', '20x22x1', '20x23x1', '20x24x1', '20x25x1', '20x30x1',
  '20x36x1', '21x21x1', '21x22x1', '21x23x1', '22x22x1', '22x24x1', '24x24x1', '24x25x1', '24x30x1',
  '24x36x1', '25x25x1', '25x28x1', '25x32x1', '30x30x1', '12x24x2', '14x20x2', '14x25x2',
  '15x20x2', '16x16x2', '16x20x2', '16x24x2', '16x25x2', '18x18x2', '18x20x2', '18x24x2',
  '18x25x2', '20x20x2', '20x24x2', '20x25x2', '20x30x2', '24x24x2', '24x30x2', '25x25x2', '28x30x2',
  '30x32x2', '30x36x2', '12x24x4', '16x20x4', '16x24x4', '16x25x4', '18x24x4', '20x20x4', '20x24x4',
  '20x25x4', '24x24x4', '16x25x5', '20x20x5', '20x25x5',
];

// The most searched sizes, shown first on the home page.
export const POPULAR = ['20x20x1', '16x25x1', '20x25x1', '16x20x1', '14x25x1', '20x30x1', '16x25x4', '20x25x4', '16x25x5', '20x25x5'];

export function parseSize(size) {
  const [w, h, d] = size.split('x').map(Number);
  return { w, h, d };
}

// 5-inch filters sit in a cabinet, and three styles share each nominal size without
// fitting each other. We price only the Honeywell style (4-3/8 inches deep), which
// all our stores sell. Dimensions are the ones the stores publish.
export const MEDIA = {
  '16x25x5': {
    part: 'FC100A1029', actual: '15-3/4 x 24-3/4 x 4-3/8', fits: 'Honeywell FC100A1029, Lennox X6670, Carrier and Bryant FILXXCAR0016',
    others: [['Trion Air Bear 255649-105', '15-5/8 x 24-1/8 x 4-7/8'], ['Goodman and Amana M1-1056', '15-3/8 x 25-1/2 x 5-1/4']],
    filterbuy: '16x25x5/15-75x24-75x4-38', discountfilters: 'airx-16x25x5hw-allergy-2-pack/p181109',
  },
  '20x20x5': {
    part: 'FC100A1011', actual: '19-5/8 x 19-7/8 x 4-3/8', fits: 'Honeywell FC100A1011, Lennox X0585',
    others: [['Trion Air Bear 255649-103', '19-11/16 x 20-11/16 x 4-7/8'], ['Goodman and Amana M2-1056', '20-1/4 x 20-3/4 x 5-1/4']],
    filterbuy: null, discountfilters: 'airx-20x20x5hw-allergy-2-pack/p176060',
  },
  '20x25x5': {
    part: 'FC100A1037', actual: '19-7/8 x 24-3/4 x 4-3/8', fits: 'Honeywell FC100A1037, Lennox X6673, Carrier and Bryant FILXXCAR0020',
    others: [['Trion Air Bear 255649-102', '19-3/4 x 24-1/4 x 4-7/8'], ['Goodman and Amana M8-1056', '20-1/8 x 25-1/4 x 5-1/4']],
    filterbuy: '20x25x5/19-88x24-75x4-38', discountfilters: 'airx-20x25x5hw-allergy/p199856',
  },
};

// Typical actual dimensions. Manufacturers differ, so pages tell people to
// check the numbers printed on the filter they have now.
export function typicalActual(size) {
  if (MEDIA[size]) return MEDIA[size].actual;
  const { w, h, d } = parseSize(size);
  const depth = { 1: 0.75, 2: 1.75, 4: 3.75, 5: 4.75 }[d] ?? d;
  return `${w - 0.5} x ${h - 0.5} x ${depth}`;
}

// Typical months between changes, by filter depth (see the how-often guide).
export function changeMonths(size) {
  return { 1: 3, 2: 4, 4: 6, 5: 6 }[parseSize(size).d] ?? 3;
}

// Normalise any written size ("25 x 16 x 1", "16X25X1") to "16x25x1",
// with the smaller face dimension first, as filters are usually labelled.
export function normaliseSize(text) {
  // Accepts 16x25x1, 16" x 25" x 1" and 16 in. x 25 in. x 1 in.
  const u = '\\s*(?:["”]|in\\.?)?\\s*';
  const re = new RegExp(`(\\d{1,2}(?:\\.\\d+)?)${u}[x×X]\\s*(\\d{1,2}(?:\\.\\d+)?)${u}[x×X]\\s*(\\d(?:\\.\\d+)?)`);
  const m = String(text).replace(/​/g, '').match(re);
  if (!m) return null;
  // Actual sizes (15.5 x 24.5 x 0.75) round up to the nominal size.
  let [a, b, d] = [m[1], m[2], m[3]].map((n) => Math.ceil(Number(n)));
  if (a > b) [a, b] = [b, a];
  return `${a}x${b}x${d}`;
}
