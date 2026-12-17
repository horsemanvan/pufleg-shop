/* Pufleg design engine — shared by the static build (Node) and the browser.
   Fonts, editor element specs, original templates, SVG renderers, frame
   mounting and illustrated room scenes. Everything is drawn here as SVG:
   no photos, no external services. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PF = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- helpers ---------- */
  var counter = 0;
  function uid() { counter += 1; return 'pf' + counter.toString(36); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function seed(str) {
    var h = 2166136261; str = String(str || 'pufleg');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = (h + 0x6D2B79F5) | 0; var t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hexRgb(hex) { var h = String(hex || '#000000').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); var n = parseInt(h.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(hex) { var c = hexRgb(hex); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function mix(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * t); return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function rect(x, y, w, h, fill, extra) { return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(0, w)) + '" height="' + r1(Math.max(0, h)) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function circ(cx, cy, r, fill, extra) { return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(Math.max(0, r)) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function ell(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy) + '" rx="' + r1(rx) + '" ry="' + r1(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function ln(x1, y1, x2, y2, extra) { return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '"' + (extra || '') + '/>'; }
  function pth(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }

  /* ---------- fonts, colours, dates ---------- */
  var FONTS = [
    { id: 'DM Serif Display', w: 0.5, css: "'DM Serif Display', Georgia, serif" },
    { id: 'Playfair Display', w: 0.53, css: "'Playfair Display', Georgia, serif" },
    { id: 'Lora', w: 0.52, css: 'Lora, Georgia, serif' },
    { id: 'Inter', w: 0.55, css: 'Inter, Arial, sans-serif' },
    { id: 'Montserrat', w: 0.62, css: 'Montserrat, Arial, sans-serif' },
    { id: 'Bebas Neue', w: 0.42, css: "'Bebas Neue', Impact, sans-serif", caps: true },
    { id: 'Great Vibes', w: 0.42, css: "'Great Vibes', cursive" },
    { id: 'Caveat', w: 0.44, css: 'Caveat, cursive' },
  ];
  var FONTS_URL = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Caveat:wght@400;600&family=DM+Serif+Display:ital@0;1&family=Great+Vibes&family=Inter:wght@400;500;600;700;800&family=Lora:wght@400;600&family=Montserrat:wght@400;600;700&family=Playfair+Display:wght@400;600;700&display=swap';
  function fontOf(id) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i]; return FONTS[3]; }

  var SWATCHES = ['#FFFFFF', '#FAF7F2', '#F3E6D8', '#FFE7E1', '#F3D5CC', '#E3ECE9', '#DCE6E6', '#D9B26F', '#B07D4F', '#FF6B5A', '#C8553D', '#8FA98F', '#2E6E4E', '#0F4C5C', '#3A6EA5', '#1E2A4A', '#0C1430', '#1B1B1F'];

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DATE_FORMATS = [
    { id: 'long', label: 'Day Month Year' },
    { id: 'us', label: 'Month Day, Year' },
    { id: 'dots', label: 'DD.MM.YYYY' },
    { id: 'roman', label: 'Roman numerals' },
  ];
  function roman(n) { var m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], out = ''; for (var i = 0; i < m.length; i++) while (n >= m[i][0]) { out += m[i][1]; n -= m[i][0]; } return out; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function formatDate(v, fmt, time) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return v || '';
    var y = +m[1], mo = clamp(+m[2], 1, 12), d = +m[3], out;
    if (fmt === 'us') out = MONTHS[mo - 1] + ' ' + d + ', ' + y;
    else if (fmt === 'dots') out = pad2(d) + '.' + pad2(mo) + '.' + y;
    else if (fmt === 'roman') out = roman(d) + ' · ' + roman(mo) + ' · ' + roman(y);
    else out = d + ' ' + MONTHS[mo - 1] + ' ' + y;
    if (time) out += ' · ' + time;
    return out;
  }

  /* ---------- product element specs (what the editor offers per product) ---------- */
  var STEP_TPL = { id: 'templates', label: 'Templates', kind: 'templates' };
  var STEP_COL = { id: 'colours', label: 'Colours', kind: 'colours' };
  var TYPES = {
    'photo-canvas': {
      defaultSize: '40x30', photo: 'scene',
      colours: [['bg', 'Background'], ['art', 'Card & shapes'], ['accent', 'Accent']],
      slots: [
        { id: 'caption', label: 'Caption', kind: 'text', max: 40 },
        { id: 'date', label: 'Date', kind: 'date' },
      ],
      steps: [
        STEP_TPL,
        { id: 'photo', label: 'Photo', kind: 'photo', required: true },
        { id: 'text', label: 'Text & date', kind: 'slots', slots: ['caption', 'date'] },
        { id: 'edge', label: 'Edge', kind: 'option', opt: 'edge', options: [['wrap', 'Wrapped photo'], ['white', 'White edge'], ['black', 'Black edge']] },
        STEP_COL,
      ],
    },
    'song-lyrics': {
      defaultSize: '30x40',
      colours: [['bg', 'Background'], ['art', 'Artwork'], ['accent', 'Accent']],
      slots: [
        { id: 'title', label: 'Song title', kind: 'text', max: 40, required: true },
        { id: 'lyrics', label: 'Lyrics', kind: 'long', max: 600, required: true },
        { id: 'names', label: 'Names', kind: 'text', max: 40 },
        { id: 'date', label: 'Date', kind: 'date' },
      ],
      steps: [
        STEP_TPL,
        { id: 'lyrics', label: 'Song lyrics', kind: 'slots', slots: ['title', 'lyrics'] },
        { id: 'names', label: 'Names & date', kind: 'slots', slots: ['names', 'date'] },
        STEP_COL,
      ],
    },
    'star-map': {
      defaultSize: '30x40',
      colours: [['bg', 'Background'], ['art', 'Night sky'], ['accent', 'Lines & ring']],
      slots: [
        { id: 'place', label: 'Place name', kind: 'place', max: 40, required: true },
        { id: 'coords', label: 'Coordinates line', kind: 'coords', max: 40 },
        { id: 'date', label: 'Date', kind: 'date', time: true, required: true },
        { id: 'line1', label: 'Headline', kind: 'text', max: 32, required: true },
        { id: 'line2', label: 'Second line', kind: 'text', max: 44 },
      ],
      steps: [
        STEP_TPL,
        { id: 'location', label: 'Location', kind: 'slots', slots: ['place', 'coords'] },
        { id: 'date', label: 'Date & time', kind: 'slots', slots: ['date'] },
        { id: 'text', label: 'Text', kind: 'slots', slots: ['line1', 'line2'] },
        { id: 'sky', label: 'Sky style', kind: 'option', opt: 'sky', options: [['lines', 'Constellations'], ['grid', 'Star grid'], ['plain', 'Stars only']] },
        STEP_COL,
      ],
    },
    'custom-map': {
      defaultSize: '30x40',
      colours: [['bg', 'Background'], ['art', 'Land'], ['accent', 'Streets & outline']],
      slots: [
        { id: 'place', label: 'City or place', kind: 'place', max: 40, required: true },
        { id: 'coords', label: 'Coordinates line', kind: 'coords', max: 40 },
        { id: 'title', label: 'Title', kind: 'text', max: 30, required: true },
        { id: 'date', label: 'Date', kind: 'date' },
      ],
      steps: [
        STEP_TPL,
        { id: 'location', label: 'Location', kind: 'slots', slots: ['place', 'coords'] },
        { id: 'text', label: 'Title & date', kind: 'slots', slots: ['title', 'date'] },
        { id: 'shape', label: 'Shape', kind: 'option', opt: 'shape', options: [['heart', 'Heart'], ['circle', 'Circle'], ['square', 'Square']] },
        STEP_COL,
      ],
    },
    'photo-collage': {
      defaultSize: '40x30', photo: 'scene',
      colours: [['bg', 'Background'], ['art', 'Empty spaces'], ['accent', 'Accent']],
      slots: [
        { id: 'title', label: 'Title', kind: 'text', max: 24 },
        { id: 'date', label: 'Date', kind: 'date' },
      ],
      steps: [
        STEP_TPL,
        { id: 'photos', label: 'Photos', kind: 'photos', required: true },
        { id: 'grid', label: 'Layout', kind: 'option', opt: 'grid', options: [['2', '2 photos'], ['3', '3 photos'], ['4', '4 photos'], ['6', '6 photos'], ['9', '9 photos']] },
        { id: 'text', label: 'Title & date', kind: 'slots', slots: ['title', 'date'] },
        STEP_COL,
      ],
    },
    'soundwave': {
      defaultSize: '40x30',
      colours: [['bg', 'Background'], ['art', 'Soundwave'], ['accent', 'Accent']],
      slots: [
        { id: 'line1', label: 'Main line', kind: 'text', max: 32 },
        { id: 'line2', label: 'Second line', kind: 'text', max: 44 },
        { id: 'date', label: 'Date', kind: 'date' },
      ],
      steps: [
        STEP_TPL,
        { id: 'audio', label: 'Voice or sound', kind: 'audio', required: true },
        { id: 'text', label: 'Text & date', kind: 'slots', slots: ['line1', 'line2', 'date'] },
        STEP_COL,
      ],
    },
    'pet-portrait': {
      defaultSize: '30x40', photo: 'pet',
      colours: [['bg', 'Background'], ['art', 'Shapes'], ['accent', 'Paw icon']],
      slots: [
        { id: 'name', label: 'Pet name', kind: 'text', max: 16, required: true },
        { id: 'line', label: 'Short line', kind: 'text', max: 40 },
      ],
      steps: [
        STEP_TPL,
        { id: 'photo', label: 'Pet photo', kind: 'photo', required: true },
        { id: 'name', label: 'Pet name', kind: 'slots', slots: ['name', 'line'] },
        { id: 'paw', label: 'Paw icon', kind: 'option', opt: 'paw', options: [['dog', 'Dog paw'], ['cat', 'Cat paw'], ['none', 'No icon']] },
        STEP_COL,
      ],
    },
    'ready-made': { defaultSize: '40x30', colours: [], slots: [], steps: [] },
  };
  function typeSpec(type) { return TYPES[type] || TYPES['ready-made']; }
  function slotDef(type, id) { var s = typeSpec(type).slots; for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i]; return { id: id, label: id, kind: 'text', max: 40 }; }

  /* ---------- original templates (4 per personalized product) ---------- */
  var TEMPLATES = [];
  function T(id, type, name, layout, colors, opts, slots, blurb) { TEMPLATES.push({ id: id, type: type, name: name, layout: layout, colors: colors, opts: opts || {}, slots: slots, blurb: blurb || '' }); }
  function S(v, f, s, c, y, extra) { var o = { v: v, f: f, s: s, c: c, a: 'center', y: y }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }
  var LYRIC = 'You are the morning light on a slow Sunday,\nthe tune I hum without thinking,\nthe place my heart calls home.\nEvery road I wander leads me back to you,\nand every year I would choose you again.';

  T('photo-canvas-full', 'photo-canvas', 'Full Bleed', 'pcFull', { bg: '#1B1B1F', art: '#FFFFFF', accent: '#FF6B5A' }, { edge: 'wrap' }, {
    caption: S('', 'DM Serif Display', 28, '#FFFFFF', 0.88),
    date: S('', 'Inter', 10, '#FFFFFF', 0.94, { ls: 3, caps: true }),
  }, 'Your photo edge to edge, with an optional caption.');
  T('photo-canvas-gallery', 'photo-canvas', 'Gallery Caption', 'pcGallery', { bg: '#FAF7F2', art: '#FFFFFF', accent: '#0F4C5C' }, { edge: 'wrap' }, {
    caption: S('Summer in Porto', 'DM Serif Display', 26, '#1B1B1F', 0.865),
    date: S('2024-08-14', 'Inter', 10, '#6B6F73', 0.925, { ls: 3, caps: true }),
  }, 'A clean museum-style margin with a caption and date.');
  T('photo-canvas-instant', 'photo-canvas', 'Instant Snap', 'pcInstant', { bg: '#E8D5C4', art: '#FFFFFF', accent: '#FF6B5A' }, { edge: 'wrap' }, {
    caption: S('Best day ever', 'Caveat', 34, '#1B1B1F', 0.8, { x0: 0.16, x1: 0.84 }),
    date: S('2023-07-02', 'Caveat', 20, '#6B6F73', 0.86, { x0: 0.16, x1: 0.84, fmt: 'dots' }),
  }, 'An instant-camera card with a handwritten note.');
  T('photo-canvas-arch', 'photo-canvas', 'Sunlit Arch', 'pcArch', { bg: '#F3E6D8', art: '#FF6B5A', accent: '#0F4C5C' }, { edge: 'wrap' }, {
    caption: S('Our little family', 'Playfair Display', 28, '#0F4C5C', 0.82),
    date: S('2022-05-21', 'Montserrat', 10, '#0F4C5C', 0.885, { ls: 3, caps: true, fmt: 'roman' }),
  }, 'Your photo in a soft arch with a warm sun behind it.');

  T('song-lyrics-vinyl', 'song-lyrics', 'Vinyl Night', 'lyVinyl', { bg: '#0F4C5C', art: '#1B1B1F', accent: '#FF6B5A' }, {}, {
    title: S('Our Song', 'Playfair Display', 30, '#FAF7F2', 0.55),
    lyrics: S(LYRIC, 'Inter', 11, '#DCE6E6', 0.59, { h: 0.25 }),
    names: S('Alex & Sam', 'Great Vibes', 30, '#FF6B5A', 0.885),
    date: S('2019-06-12', 'Inter', 9, '#DCE6E6', 0.94, { ls: 3, caps: true }),
  }, 'A drawn record above your words.');
  T('song-lyrics-heart', 'song-lyrics', 'Lyric Heart', 'lyHeart', { bg: '#FAF7F2', art: '#F3D5CC', accent: '#C8553D' }, {}, {
    title: S('First Dance', 'Playfair Display', 26, '#1B1B1F', 0.82),
    lyrics: S(LYRIC, 'Lora', 9, '#C8553D', 0.1, { custom: true }),
    names: S('Alex & Sam', 'DM Serif Display', 17, '#C8553D', 0.875),
    date: S('2021-09-18', 'Inter', 9, '#6B6F73', 0.93, { ls: 3, caps: true }),
  }, 'Your lyrics set in the shape of a heart.');
  T('song-lyrics-paper', 'song-lyrics', 'Paper & Ink', 'lyPaper', { bg: '#FFFFFF', art: '#1B1B1F', accent: '#FF6B5A' }, {}, {
    title: S('Morning Light', 'Playfair Display', 34, '#1B1B1F', 0.16, { a: 'left', x0: 0.1, x1: 0.9 }),
    lyrics: S(LYRIC, 'Lora', 13, '#44474B', 0.25, { a: 'left', x0: 0.1, x1: 0.9, h: 0.5 }),
    names: S('Alex & Sam', 'DM Serif Display', 20, '#1B1B1F', 0.86, { a: 'left', x0: 0.1, x1: 0.9 }),
    date: S('2020-02-14', 'Inter', 9, '#6B6F73', 0.91, { a: 'left', x0: 0.1, x1: 0.9, ls: 2, caps: true }),
  }, 'A quiet, editorial page with a coral rule.');
  T('song-lyrics-golden', 'song-lyrics', 'Golden Hour', 'lyGolden', { bg: '#C8553D', art: '#FFB088', accent: '#FAF7F2' }, {}, {
    title: S('Back to You', 'Bebas Neue', 46, '#FAF7F2', 0.52, { ls: 3 }),
    lyrics: S(LYRIC, 'Inter', 11, '#FFE7E1', 0.555, { h: 0.26 }),
    names: S('Alex & Sam', 'Great Vibes', 32, '#FAF7F2', 0.88),
    date: S('2018-08-25', 'Montserrat', 9, '#FFE7E1', 0.94, { ls: 3, caps: true }),
  }, 'A striped retro sun over warm terracotta.');

  T('star-map-midnight', 'star-map', 'Midnight Classic', 'smCircle', { bg: '#0C1430', art: '#0A1024', accent: '#9FB3D8' }, { sky: 'lines', ring: 'single' }, {
    place: S('Lisbon, Portugal', 'Montserrat', 9, '#8EA0C4', 0.875, { ls: 3, caps: true }),
    coords: S('38.7223° N, 9.1393° W', 'Inter', 8, '#8EA0C4', 0.945, { ls: 2 }),
    date: S('2020-02-14', 'Montserrat', 9, '#8EA0C4', 0.91, { ls: 3, caps: true }),
    line1: S('The night we met', 'DM Serif Display', 28, '#FFFFFF', 0.77),
    line2: S('and everything began', 'Inter', 12, '#CDD7EA', 0.82),
  }, 'Deep navy sky in a circle, with constellation lines.');
  T('star-map-poster', 'star-map', 'Poster Edition', 'smCircle', { bg: '#F3EDE4', art: '#0F4C5C', accent: '#B07D4F' }, { sky: 'grid', ring: 'double' }, {
    place: S('Paris, France', 'Inter', 9, '#1B1B1F', 0.875, { ls: 3, caps: true }),
    coords: S('48.8566° N, 2.3522° E', 'Inter', 8, '#6B6F73', 0.945, { ls: 2 }),
    date: S('2017-05-06', 'Inter', 9, '#1B1B1F', 0.91, { ls: 3, caps: true, fmt: 'dots' }),
    line1: S('Under the same stars', 'Bebas Neue', 40, '#0F4C5C', 0.775, { ls: 3 }),
    line2: S('forever starts here', 'Lora', 13, '#44474B', 0.82),
  }, 'Cream paper, teal sky and a gold double ring.');
  T('star-map-fullsky', 'star-map', 'Full Sky', 'smFull', { bg: '#FAF7F2', art: '#101A30', accent: '#FF6B5A' }, { sky: 'lines' }, {
    place: S('Kyoto, Japan', 'Montserrat', 9, '#1B1B1F', 0.89, { ls: 3, caps: true }),
    coords: S('35.0116° N, 135.7681° E', 'Inter', 8, '#6B6F73', 0.958, { ls: 2 }),
    date: S('2022-11-03', 'Montserrat', 9, '#1B1B1F', 0.925, { ls: 3, caps: true, fmt: 'us' }),
    line1: S('Our first night', 'Playfair Display', 26, '#1B1B1F', 0.8),
    line2: S('in our new home', 'Inter', 11, '#6B6F73', 0.845),
  }, 'Stars from edge to edge above a clean caption band.');
  T('star-map-arch', 'star-map', 'Celestial Arch', 'smArch', { bg: '#FAF7F2', art: '#1E2A4A', accent: '#D9B26F' }, { sky: 'lines' }, {
    place: S('Cape Town, South Africa', 'Montserrat', 9, '#1E2A4A', 0.87, { ls: 3, caps: true }),
    coords: S('33.9249° S, 18.4241° E', 'Inter', 8, '#6B6F73', 0.94, { ls: 2 }),
    date: S('2023-03-28', 'Montserrat', 9, '#1E2A4A', 0.905, { ls: 3, caps: true, fmt: 'roman' }),
    line1: S('Written in the stars', 'Great Vibes', 36, '#1E2A4A', 0.775),
    line2: S('the day you were born', 'Lora', 12, '#44474B', 0.825),
  }, 'A night sky framed in a golden arch.');

  T('custom-map-heart', 'custom-map', 'Heart of the City', 'mpShape', { bg: '#FAF7F2', art: '#E3ECE9', accent: '#0F4C5C' }, { shape: 'heart' }, {
    place: S('Lisbon', 'Montserrat', 10, '#1B1B1F', 0.855, { ls: 4, caps: true }),
    coords: S('38.7223° N, 9.1393° W', 'Inter', 8, '#6B6F73', 0.89, { ls: 2 }),
    title: S('Where we met', 'DM Serif Display', 30, '#0F4C5C', 0.8),
    date: S('2019-04-27', 'Inter', 9, '#6B6F73', 0.93, { ls: 3, caps: true }),
  }, 'Your city drawn inside a heart.');
  T('custom-map-blueprint', 'custom-map', 'Blueprint', 'mpShape', { bg: '#0F4C5C', art: '#0B3A46', accent: '#BFD8DC' }, { shape: 'circle', ring: 'double' }, {
    place: S('Amsterdam', 'Inter', 10, '#BFD8DC', 0.855, { ls: 4, caps: true }),
    coords: S('52.3676° N, 4.9041° E', 'Inter', 8, '#BFD8DC', 0.89, { ls: 2 }),
    title: S('Home', 'Bebas Neue', 46, '#FAF7F2', 0.805, { ls: 6 }),
    date: S('2016-10-01', 'Inter', 9, '#BFD8DC', 0.93, { ls: 3, caps: true, fmt: 'dots' }),
  }, 'Light streets on deep teal, like an architect’s plan.');
  T('custom-map-terracotta', 'custom-map', 'Terracotta', 'mpShape', { bg: '#C8553D', art: '#F3E6D8', accent: '#8A3A28' }, { shape: 'square' }, {
    place: S('Barcelona', 'Montserrat', 10, '#FAF7F2', 0.86, { ls: 4, caps: true }),
    coords: S('41.3874° N, 2.1686° E', 'Inter', 8, '#FFE7E1', 0.895, { ls: 2 }),
    title: S('Our city', 'Great Vibes', 42, '#FAF7F2', 0.81),
    date: S('2021-07-17', 'Inter', 9, '#FFE7E1', 0.935, { ls: 3, caps: true, fmt: 'us' }),
  }, 'A sunny square map on terracotta.');
  T('custom-map-gallery', 'custom-map', 'Gallery Minimal', 'mpGallery', { bg: '#FFFFFF', art: '#F1EFEA', accent: '#1B1B1F' }, { shape: 'square' }, {
    place: S('Edinburgh', 'Inter', 10, '#1B1B1F', 0.855, { a: 'left', x0: 'art', x1: 'art', ls: 4, caps: true }),
    coords: S('55.9533° N, 3.1883° W', 'Inter', 8, '#6B6F73', 0.89, { a: 'left', x0: 'art', x1: 'art', ls: 2 }),
    title: S('Where it all began', 'Playfair Display', 28, '#1B1B1F', 0.8, { a: 'left', x0: 'art', x1: 'art' }),
    date: S('2015-12-24', 'Inter', 9, '#6B6F73', 0.93, { a: 'left', x0: 'art', x1: 'art', ls: 3, caps: true }),
  }, 'A large monochrome map with left-aligned text.');

  T('photo-collage-classic', 'photo-collage', 'Classic Grid', 'coClassic', { bg: '#FFFFFF', art: '#EDE7DD', accent: '#1B1B1F' }, { grid: '4' }, {
    title: S('Family', 'Bebas Neue', 38, '#1B1B1F', 0.9, { ls: 10, caps: true }),
    date: S('2024-12-25', 'Inter', 9, '#6B6F73', 0.95, { ls: 3, caps: true }),
  }, 'An even grid with a spaced-out title.');
  T('photo-collage-mosaic', 'photo-collage', 'Mosaic', 'coMosaic', { bg: '#0F4C5C', art: '#2B6676', accent: '#FF6B5A' }, { grid: '6' }, {
    title: S('Summer 2024', 'Playfair Display', 30, '#FAF7F2', 0.895),
    date: S('2024-08-01', 'Inter', 9, '#FF6B5A', 0.95, { ls: 3, caps: true }),
  }, 'One big favourite with the rest beside it.');
  T('photo-collage-film', 'photo-collage', 'Film Strip', 'coFilm', { bg: '#1B1B1F', art: '#3A3A40', accent: '#FAF7F2' }, { grid: '3' }, {
    title: S('Us, always', 'Caveat', 40, '#FAF7F2', 0.9),
    date: S('2023-02-14', 'Inter', 9, '#9A9AA2', 0.95, { ls: 3, caps: true, fmt: 'dots' }),
  }, 'Photos on a strip of film with sprocket holes.');
  T('photo-collage-pastel', 'photo-collage', 'Soft Rounded', 'coPastel', { bg: '#FFE7E1', art: '#F8D3CA', accent: '#FF6B5A' }, { grid: '9' }, {
    title: S('Best friends', 'Great Vibes', 40, '#C8553D', 0.895),
    date: S('2022-06-30', 'Montserrat', 9, '#C8553D', 0.95, { ls: 3, caps: true, fmt: 'us' }),
  }, 'Rounded photo tiles with soft coral shadows.');

  T('soundwave-classic', 'soundwave', 'Classic Wave', 'swClassic', { bg: '#FAF7F2', art: '#0F4C5C', accent: '#FF6B5A' }, {}, {
    line1: S('I love you more', 'DM Serif Display', 28, '#1B1B1F', 0.74),
    line2: S('— your very first voicemail', 'Inter', 12, '#6B6F73', 0.8),
    date: S('2021-03-09', 'Inter', 9, '#6B6F73', 0.86, { ls: 3, caps: true }),
  }, 'Rounded bars of your recording across the page.');
  T('soundwave-radial', 'soundwave', 'Radial Voice', 'swRadial', { bg: '#0F4C5C', art: '#FF6B5A', accent: '#FAF7F2' }, {}, {
    line1: S('Happy birthday, Mum', 'Playfair Display', 26, '#FAF7F2', 0.79),
    line2: S('from all of us', 'Inter', 12, '#DCE6E6', 0.845),
    date: S('2024-04-18', 'Inter', 9, '#DCE6E6', 0.9, { ls: 3, caps: true, fmt: 'dots' }),
  }, 'Your sound wrapped around a play button.');
  T('soundwave-neon', 'soundwave', 'Night Signal', 'swNeon', { bg: '#14141A', art: '#FF6B5A', accent: '#FFD3CC' }, {}, {
    line1: S('Our first dance', 'Bebas Neue', 42, '#FAF7F2', 0.76, { ls: 4 }),
    line2: S('played on repeat', 'Inter', 12, '#B9B9C2', 0.82),
    date: S('2019-06-12', 'Inter', 9, '#B9B9C2', 0.88, { ls: 3, caps: true }),
  }, 'A glowing mirrored wave on a dark background.');
  T('soundwave-heart', 'soundwave', 'Heartbeat', 'swHeart', { bg: '#FFFFFF', art: '#C8553D', accent: '#F6DDD5' }, {}, {
    line1: S('Baby’s first heartbeat', 'Great Vibes', 34, '#C8553D', 0.8),
    line2: S('we heard you before we met you', 'Lora', 12, '#44474B', 0.855),
    date: S('2025-01-20', 'Inter', 9, '#6B6F73', 0.91, { ls: 3, caps: true, fmt: 'us' }),
  }, 'Your recording inside a soft heart.');

  T('pet-portrait-friend', 'pet-portrait', 'Best Friend', 'petFriend', { bg: '#FAF7F2', art: '#F3D5CC', accent: '#FF6B5A' }, { paw: 'dog' }, {
    name: S('Biscuit', 'DM Serif Display', 56, '#0F4C5C', 0.76),
    line: S('Good boy since 2019', 'Inter', 13, '#6B6F73', 0.83),
  }, 'A round portrait, big name and a little paw.');
  T('pet-portrait-arch', 'pet-portrait', 'Sunny Arch', 'petArch', { bg: '#FF6B5A', art: '#FFE7E1', accent: '#FAF7F2' }, { paw: 'cat' }, {
    name: S('Luna', 'Bebas Neue', 68, '#FAF7F2', 0.8, { ls: 6 }),
    line: S('Queen of the sofa', 'Montserrat', 11, '#FFE7E1', 0.87, { ls: 3, caps: true }),
  }, 'Your pet in an arch on bright coral.');
  T('pet-portrait-full', 'pet-portrait', 'Full Portrait', 'petFull', { bg: '#1B1B1F', art: '#FFFFFF', accent: '#FF6B5A' }, { paw: 'dog' }, {
    name: S('Max', 'Great Vibes', 64, '#FFFFFF', 0.84),
    line: S('Best friend since 2021', 'Inter', 12, '#FFFFFF', 0.91, { ls: 2 }),
  }, 'Full-bleed photo with a flowing script name.');
  T('pet-portrait-pop', 'pet-portrait', 'Pop Panel', 'petPop', { bg: '#0F4C5C', art: '#FF6B5A', accent: '#FAF7F2' }, { paw: 'dog' }, {
    name: S('Pepper', 'Montserrat', 44, '#FAF7F2', 0.8, { caps: true, wt: 700, ls: 2 }),
    line: S('Professional napper', 'Inter', 13, '#DCE6E6', 0.865),
  }, 'A bold square photo with a coral offset block.');

  function templateById(id) { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i]; return null; }
  function templatesFor(type) { return TEMPLATES.filter(function (t) { return t.type === type; }); }

  /* ---------- design state ---------- */
  // state = { v, type, template, colors{bg,art,accent}, opts{}, optT{}, slots{id:{v,t,f,s,c,a,fmt,time}},
  //           photo{src,w,h,nw,nh,zoom,ox,oy}, photos[], audio{peaks} }
  function applyTemplate(prev, tpl) {
    var st = { v: 2, type: tpl.type, template: tpl.id, colors: clone(tpl.colors), opts: clone(tpl.opts || {}), optT: {}, slots: {} };
    if (prev) {
      if (prev.photo) st.photo = prev.photo;
      if (prev.photos) st.photos = prev.photos;
      if (prev.audio) st.audio = prev.audio;
      var pt = prev.optT || {};
      for (var k in pt) if (pt[k] && prev.opts && prev.opts[k] != null) { st.opts[k] = prev.opts[k]; st.optT[k] = true; }
    }
    typeSpec(tpl.type).slots.forEach(function (d) {
      var ts = tpl.slots[d.id] || {}, p = prev && prev.slots && prev.slots[d.id], keep = !!(p && p.t);
      st.slots[d.id] = {
        v: keep ? p.v : (ts.v || ''), t: keep,
        f: ts.f || 'Inter', s: ts.s || 14, c: ts.c || '#1B1B1F', a: ts.a || 'center',
        fmt: keep && p.fmt ? p.fmt : (ts.fmt || 'long'), time: keep ? (p.time || '') : (ts.time || ''),
      };
    });
    return st;
  }
  function newState(tplId) { var t = templateById(tplId) || TEMPLATES[0]; return applyTemplate(null, t); }
  function readyState(art) { return { v: 2, type: 'ready-made', art: art || 'dunes' }; }
  function cellsFor(st) { return parseInt((st && st.opts && st.opts.grid) || '4', 10) || 4; }
  function stepDone(st, step) {
    if (step.kind === 'photo') return !!(st.photo && st.photo.src);
    if (step.kind === 'photos') return (st.photos || []).length >= cellsFor(st);
    if (step.kind === 'audio') return !!(st.audio && st.audio.peaks && st.audio.peaks.length);
    if (step.kind === 'slots') return step.slots.every(function (id) { var d = slotDef(st.type, id); if (!d.required) return true; var s = st.slots[id]; return !!(s && s.t && String(s.v || '').trim()); });
    return true;
  }
  function stepRequired(st, step) {
    if (step.required) return true;
    if (step.kind === 'slots') return step.slots.some(function (id) { return !!slotDef(st.type, id).required; });
    return false;
  }
  function missingSteps(st) { return typeSpec(st.type).steps.filter(function (s) { return stepRequired(st, s) && !stepDone(st, s); }).map(function (s) { return s.label; }); }
  function sampleSlots(st) { var out = []; typeSpec(st.type).slots.forEach(function (d) { var s = st.slots && st.slots[d.id]; if (s && !s.t && String(s.v || '').trim()) out.push(d.label); }); return out; }
  function edgeOf(st) {
    if (!st || st.type === 'ready-made') return '#C9BBA8';
    if (st.type === 'photo-canvas') { var e = st.opts && st.opts.edge; if (e === 'white') return '#FFFFFF'; if (e === 'black') return '#1B1B1F'; return '#6F6A62'; }
    return (st.colors && st.colors.bg) || '#FFFFFF';
  }

  /* ---------- drawing primitives ---------- */
  function nid(C) { C.n += 1; return C.u + 'x' + C.n; }
  function archD(x, y, w, h) { var r = w / 2; return 'M' + r1(x) + ' ' + r1(y + h) + ' V' + r1(y + r) + ' A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(x + w) + ' ' + r1(y + r) + ' V' + r1(y + h) + ' Z'; }
  function heartD(cx, cy, w, h) {
    var x = cx - w / 2, y = cy - h / 2;
    return 'M' + r1(cx) + ' ' + r1(y + h) +
      ' C' + r1(x + w * 0.12) + ' ' + r1(y + h * 0.72) + ' ' + r1(x - w * 0.04) + ' ' + r1(y + h * 0.34) + ' ' + r1(x + w * 0.12) + ' ' + r1(y + h * 0.12) +
      ' C' + r1(x + w * 0.3) + ' ' + r1(y - h * 0.07) + ' ' + r1(cx - w * 0.04) + ' ' + r1(y + h * 0.05) + ' ' + r1(cx) + ' ' + r1(y + h * 0.24) +
      ' C' + r1(cx + w * 0.04) + ' ' + r1(y + h * 0.05) + ' ' + r1(x + w * 0.7) + ' ' + r1(y - h * 0.07) + ' ' + r1(x + w * 0.88) + ' ' + r1(y + h * 0.12) +
      ' C' + r1(x + w * 1.04) + ' ' + r1(y + h * 0.34) + ' ' + r1(x + w * 0.88) + ' ' + r1(y + h * 0.72) + ' ' + r1(cx) + ' ' + r1(y + h) + 'Z';
  }
  function shapeEl(shape, x, y, w, h, attrs) {
    attrs = attrs || '';
    if (shape === 'circle') return '<circle cx="' + r1(x + w / 2) + '" cy="' + r1(y + h / 2) + '" r="' + r1(Math.min(w, h) / 2) + '"' + attrs + '/>';
    if (shape === 'arch') return '<path d="' + archD(x, y, w, h) + '"' + attrs + '/>';
    if (shape === 'heart') return '<path d="' + heartD(x + w / 2, y + h / 2, w, h) + '"' + attrs + '/>';
    var rx = shape === 'round' ? Math.min(w, h) * 0.05 : (typeof shape === 'number' ? shape : 0);
    return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '"' + (rx ? ' rx="' + r1(rx) + '"' : '') + attrs + '/>';
  }
  function clipped(C, shape, x, y, w, h, inner) {
    var id = nid(C);
    return '<clipPath id="' + id + '">' + shapeEl(shape, x, y, w, h) + '</clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>';
  }
  function coverImage(ph, x, y, w, h) {
    var iw = ph.w || 1000, ih = ph.h || 1000, z = ph.zoom || 1;
    var s = Math.max(w / iw, h / ih) * z, dw = iw * s, dh = ih * s, ex = dw - w, ey = dh - h;
    var ix = x - ex / 2 - (ph.ox || 0) * ex / 2, iy = y - ey / 2 - (ph.oy || 0) * ey / 2;
    return '<image href="' + ph.src + '" x="' + r1(ix) + '" y="' + r1(iy) + '" width="' + r1(dw) + '" height="' + r1(dh) + '" preserveAspectRatio="none"/>';
  }
  function photo(C, ph, shape, x, y, w, h, idx) {
    var inner = (ph && ph.src) ? coverImage(ph, x, y, w, h) : sample(C, idx || 0, x, y, w, h);
    return clipped(C, shape, x, y, w, h, inner);
  }
  function sample(C, idx, x, y, w, h) {
    if (typeSpec(C.st.type).photo === 'pet') return petArt(x, y, w, h, C.st.opts && C.st.opts.paw === 'cat');
    return sceneArt(x, y, w, h, idx);
  }
  function fade(C, col, y0, op) {
    var id = nid(C), b = C.b;
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity="0"/><stop offset="1" stop-color="' + col + '" stop-opacity="' + (op || 0.8) + '"/></linearGradient>' +
      rect(0, b.vh * y0, b.vw, b.vh * (1 - y0) + 1, 'url(#' + id + ')');
  }

  // Sample illustrations shown until the customer adds their own photo.
  var SCENES = [
    ['#F7D9C4', '#FF8E72', '#E9A98B', '#2E6E6E', '#0F4C5C'],
    ['#D5E6E3', '#FFC25A', '#9CC0A8', '#5E8B6A', '#2E5E4A'],
    ['#F3E2EE', '#FF6B5A', '#D6B4C8', '#B07D4F', '#6E4B3A'],
    ['#FDE7CC', '#FFB347', '#E8B38A', '#C8553D', '#7A2E22'],
    ['#DDE9F2', '#FFFFFF', '#B5CCDC', '#3A6EA5', '#1E3A5F'],
    ['#EFE6D6', '#E8A13A', '#CDBB9A', '#8FA98F', '#3E5A47'],
  ];
  function sceneArt(x, y, w, h, v) {
    var P = SCENES[v % SCENES.length], s = Math.min(w, h);
    function hill(a, b, c, d, col) {
      return pth('M' + r1(x) + ' ' + r1(y + h * a) + ' Q' + r1(x + w * 0.25) + ' ' + r1(y + h * b) + ' ' + r1(x + w * 0.5) + ' ' + r1(y + h * c) + ' T' + r1(x + w) + ' ' + r1(y + h * d) + ' V' + r1(y + h) + ' H' + r1(x) + 'Z', col);
    }
    var bx = x + w * 0.26, by = y + h * 0.26, bs = s * 0.03;
    return rect(x, y, w, h, P[0]) + circ(x + w * 0.7, y + h * 0.32, s * 0.12, P[1]) +
      hill(0.62, 0.44, 0.6, 0.55, P[2]) + hill(0.76, 0.62, 0.75, 0.7, P[3]) + hill(0.9, 0.8, 0.9, 0.86, P[4]) +
      '<path d="M' + r1(bx) + ' ' + r1(by) + ' q' + r1(bs) + ' ' + r1(-bs) + ' ' + r1(bs * 2) + ' 0 q' + r1(bs) + ' ' + r1(-bs) + ' ' + r1(bs * 2) + ' 0 M' + r1(bx + bs * 6) + ' ' + r1(by - bs * 2) + ' q' + r1(bs * 0.8) + ' ' + r1(-bs * 0.8) + ' ' + r1(bs * 1.6) + ' 0 q' + r1(bs * 0.8) + ' ' + r1(-bs * 0.8) + ' ' + r1(bs * 1.6) + ' 0" fill="none" stroke="' + P[4] + '" stroke-width="' + r1(Math.max(0.6, s * 0.008)) + '" opacity=".55"/>';
  }
  function petArt(x, y, w, h, cat) {
    var s = Math.min(w, h), cx = x + w / 2, cy = y + h * 0.48;
    var fur = cat ? '#8E8C95' : '#C98A55', light = cat ? '#ECE8EE' : '#F3DCC2', dark = cat ? '#5A5862' : '#6B4330', ink = '#2B1D16';
    var o = rect(x, y, w, h, '#F6E3D3') + circ(cx, cy, s * 0.42, '#FBEFE4');
    o += ell(cx, cy + s * 0.5, s * 0.34, s * 0.3, fur);
    if (cat) {
      o += pth('M' + r1(cx - s * 0.25) + ' ' + r1(cy - s * 0.04) + ' L' + r1(cx - s * 0.21) + ' ' + r1(cy - s * 0.34) + ' L' + r1(cx - s * 0.04) + ' ' + r1(cy - s * 0.18) + 'Z', fur);
      o += pth('M' + r1(cx + s * 0.25) + ' ' + r1(cy - s * 0.04) + ' L' + r1(cx + s * 0.21) + ' ' + r1(cy - s * 0.34) + ' L' + r1(cx + s * 0.04) + ' ' + r1(cy - s * 0.18) + 'Z', fur);
      o += pth('M' + r1(cx - s * 0.2) + ' ' + r1(cy - s * 0.1) + ' L' + r1(cx - s * 0.19) + ' ' + r1(cy - s * 0.27) + ' L' + r1(cx - s * 0.09) + ' ' + r1(cy - s * 0.17) + 'Z', '#F2B5AE');
      o += pth('M' + r1(cx + s * 0.2) + ' ' + r1(cy - s * 0.1) + ' L' + r1(cx + s * 0.19) + ' ' + r1(cy - s * 0.27) + ' L' + r1(cx + s * 0.09) + ' ' + r1(cy - s * 0.17) + 'Z', '#F2B5AE');
      o += ell(cx, cy, s * 0.25, s * 0.22, fur);
      o += ell(cx, cy + s * 0.08, s * 0.11, s * 0.075, light);
      o += ell(cx - s * 0.095, cy - s * 0.03, s * 0.042, s * 0.03, '#8DB360') + ell(cx + s * 0.095, cy - s * 0.03, s * 0.042, s * 0.03, '#8DB360');
      o += ell(cx - s * 0.095, cy - s * 0.03, s * 0.012, s * 0.027, ink) + ell(cx + s * 0.095, cy - s * 0.03, s * 0.012, s * 0.027, ink);
      o += pth('M' + r1(cx - s * 0.025) + ' ' + r1(cy + s * 0.045) + ' L' + r1(cx + s * 0.025) + ' ' + r1(cy + s * 0.045) + ' L' + r1(cx) + ' ' + r1(cy + s * 0.075) + 'Z', '#E58C86');
      var wk = ' stroke="' + dark + '" stroke-width="' + r1(Math.max(0.5, s * 0.005)) + '" opacity=".7"';
      o += ln(cx - s * 0.06, cy + s * 0.08, cx - s * 0.24, cy + s * 0.06, wk) + ln(cx - s * 0.06, cy + s * 0.095, cx - s * 0.23, cy + s * 0.11, wk);
      o += ln(cx + s * 0.06, cy + s * 0.08, cx + s * 0.24, cy + s * 0.06, wk) + ln(cx + s * 0.06, cy + s * 0.095, cx + s * 0.23, cy + s * 0.11, wk);
    } else {
      o += ell(cx, cy, s * 0.25, s * 0.26, fur);
      o += ell(cx - s * 0.235, cy + s * 0.01, s * 0.095, s * 0.2, dark, ' transform="rotate(16 ' + r1(cx - s * 0.235) + ' ' + r1(cy + s * 0.01) + ')"');
      o += ell(cx + s * 0.235, cy + s * 0.01, s * 0.095, s * 0.2, dark, ' transform="rotate(-16 ' + r1(cx + s * 0.235) + ' ' + r1(cy + s * 0.01) + ')"');
      o += ell(cx, cy + s * 0.1, s * 0.14, s * 0.11, light);
      o += circ(cx - s * 0.095, cy - s * 0.04, s * 0.03, ink) + circ(cx + s * 0.095, cy - s * 0.04, s * 0.03, ink);
      o += circ(cx - s * 0.085, cy - s * 0.05, s * 0.009, '#FFFFFF') + circ(cx + s * 0.105, cy - s * 0.05, s * 0.009, '#FFFFFF');
      o += ell(cx, cy + s * 0.055, s * 0.05, s * 0.034, ink);
      o += pth('M' + r1(cx) + ' ' + r1(cy + s * 0.09) + ' q' + r1(-s * 0.035) + ' ' + r1(s * 0.045) + ' ' + r1(-s * 0.07) + ' ' + r1(s * 0.015) + ' M' + r1(cx) + ' ' + r1(cy + s * 0.09) + ' q' + r1(s * 0.035) + ' ' + r1(s * 0.045) + ' ' + r1(s * 0.07) + ' ' + r1(s * 0.015), 'none', ' stroke="' + ink + '" stroke-width="' + r1(Math.max(0.6, s * 0.007)) + '" stroke-linecap="round"');
      o += ell(cx, cy + s * 0.15, s * 0.025, s * 0.03, '#E8807A');
      o += rect(cx - s * 0.2, cy + s * 0.22, s * 0.4, s * 0.045, '#FF6B5A', ' rx="' + r1(s * 0.02) + '"') + circ(cx, cy + s * 0.29, s * 0.03, '#D9B26F');
    }
    return o;
  }
  // Paw icons: dog (bigger pad, oval toes with claw tips) and cat (round beans).
  function paw(kind, cx, cy, s, col, rot) {
    if (!kind || kind === 'none') return '';
    var o = '';
    if (kind === 'cat') {
      o += pth('M' + r1(cx - s * 0.27) + ' ' + r1(cy + s * 0.2) + ' C' + r1(cx - s * 0.32) + ' ' + r1(cy - s * 0.04) + ' ' + r1(cx - s * 0.1) + ' ' + r1(cy - s * 0.06) + ' ' + r1(cx) + ' ' + r1(cy - s * 0.02) + ' C' + r1(cx + s * 0.1) + ' ' + r1(cy - s * 0.06) + ' ' + r1(cx + s * 0.32) + ' ' + r1(cy - s * 0.04) + ' ' + r1(cx + s * 0.27) + ' ' + r1(cy + s * 0.2) + ' C' + r1(cx + s * 0.22) + ' ' + r1(cy + s * 0.36) + ' ' + r1(cx - s * 0.22) + ' ' + r1(cy + s * 0.36) + ' ' + r1(cx - s * 0.27) + ' ' + r1(cy + s * 0.2) + 'Z', col);
      [[-0.3, -0.16], [-0.11, -0.31], [0.11, -0.31], [0.3, -0.16]].forEach(function (q) { o += circ(cx + q[0] * s, cy + q[1] * s, s * 0.1, col); });
    } else {
      o += pth('M' + r1(cx - s * 0.3) + ' ' + r1(cy + s * 0.18) + ' C' + r1(cx - s * 0.32) + ' ' + r1(cy - s * 0.08) + ' ' + r1(cx + s * 0.32) + ' ' + r1(cy - s * 0.08) + ' ' + r1(cx + s * 0.3) + ' ' + r1(cy + s * 0.18) + ' C' + r1(cx + s * 0.28) + ' ' + r1(cy + s * 0.4) + ' ' + r1(cx + s * 0.08) + ' ' + r1(cy + s * 0.3) + ' ' + r1(cx) + ' ' + r1(cy + s * 0.36) + ' C' + r1(cx - s * 0.08) + ' ' + r1(cy + s * 0.3) + ' ' + r1(cx - s * 0.28) + ' ' + r1(cy + s * 0.4) + ' ' + r1(cx - s * 0.3) + ' ' + r1(cy + s * 0.18) + 'Z', col);
      [[-0.34, -0.12, -22], [-0.13, -0.32, -8], [0.13, -0.32, 8], [0.34, -0.12, 22]].forEach(function (q) {
        var tx = cx + q[0] * s, ty = cy + q[1] * s;
        o += '<g transform="rotate(' + q[2] + ' ' + r1(tx) + ' ' + r1(ty) + ')">' + ell(tx, ty, s * 0.085, s * 0.12, col) +
          pth('M' + r1(tx - s * 0.035) + ' ' + r1(ty - s * 0.1) + ' L' + r1(tx) + ' ' + r1(ty - s * 0.19) + ' L' + r1(tx + s * 0.035) + ' ' + r1(ty - s * 0.1) + 'Z', col) + '</g>';
      });
    }
    return rot ? '<g transform="rotate(' + rot + ' ' + r1(cx) + ' ' + r1(cy) + ')">' + o + '</g>' : o;
  }
  function pawSvg(kind) { return kind === 'none' ? '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" stroke-width="2"/><line x1="12" y1="28" x2="28" y2="12" stroke="currentColor" stroke-width="2"/></svg>' : '<svg viewBox="0 0 40 40" aria-hidden="true">' + paw(kind, 20, 22, 30, 'currentColor') + '</svg>'; }

  /* ---------- text ---------- */
  function slotText(C, id) {
    var s = C.st.slots && C.st.slots[id]; if (!s) return '';
    var d = slotDef(C.st.type, id);
    if (d.kind === 'date') return s.v ? formatDate(s.v, s.fmt, d.time ? s.time : '') : '';
    return String(s.v || '');
  }
  function anyText(C, ids) { return ids.some(function (id) { return slotText(C, id).trim(); }); }
  function xRange(C, L) {
    var x0 = L.x0 === 'art' ? C.ax0 : (L.x0 != null ? L.x0 : 0.08), x1 = L.x1 === 'art' ? C.ax1 : (L.x1 != null ? L.x1 : 0.92);
    return [C.b.vw * x0, C.b.vw * x1];
  }
  function textAttrs(s, font, size, anchor, extra) {
    return ' font-family="' + esc(font.css) + '" font-size="' + r1(size) + '" fill="' + esc(s.c) + '" text-anchor="' + anchor + '"' + (extra || '');
  }
  function wrap(str, maxChars) {
    var out = [];
    String(str).split(/\n/).forEach(function (para) {
      var words = para.trim().split(/\s+/), cur = '';
      if (!para.trim()) { out.push(''); return; }
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (t.length > maxChars && cur) { out.push(cur); cur = w; } else cur = t; });
      if (cur) out.push(cur);
    });
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  }
  function textSlot(C, d) {
    var L = C.tpl.slots[d.id]; if (!L || L.custom) return '';
    var s = C.st.slots[d.id]; if (!s) return '';
    var str = slotText(C, d.id); if (!str.trim()) return '';
    var font = fontOf(s.f), xr = xRange(C, L), maxW = xr[1] - xr[0];
    var anchor = s.a === 'left' ? 'start' : s.a === 'right' ? 'end' : 'middle';
    var x = s.a === 'left' ? xr[0] : s.a === 'right' ? xr[1] : (xr[0] + xr[1]) / 2;
    if (d.kind === 'long') {
      var size = s.s * C.k, top = C.b.vh * L.y, hmax = C.b.vh * (L.h || 0.3), lines = [];
      for (var i = 0; i < 14; i++) { lines = wrap(str, Math.max(6, maxW / (size * font.w))); if (lines.length * size * 1.45 <= hmax || size < 5) break; size *= 0.9; }
      var lh = size * 1.45, maxLines = Math.max(1, Math.floor(hmax / lh));
      if (lines.length > maxLines) lines = lines.slice(0, maxLines);
      var y0 = top + (hmax - lines.length * lh) / 2 + size;
      return lines.map(function (l, j) { return l ? '<text x="' + r1(x) + '" y="' + r1(y0 + j * lh) + '"' + textAttrs(s, font, size, anchor) + '>' + esc(l) + '</text>' : ''; }).join('');
    }
    var caps = L.caps && !font.caps; if (L.caps) str = str.toUpperCase();
    var sz = s.s * C.k, ls = (L.ls || 0) * C.k;
    var est = str.length * sz * font.w * (caps ? 1.15 : 1) + Math.max(0, str.length - 1) * ls;
    if (est > maxW) { var f = maxW / est; sz *= f; ls *= f; }
    return '<text x="' + r1(x) + '" y="' + r1(C.b.vh * L.y) + '"' + textAttrs(s, font, sz, anchor, (ls ? ' letter-spacing="' + r1(ls) + '"' : '') + (L.wt ? ' font-weight="' + L.wt + '"' : '')) + '>' + esc(str) + '</text>';
  }
  // Lyrics poured into a heart: each row takes the next part of the text and
  // is stretched to the heart's width at that height.
  function heartText(C, cx, cy, H) {
    var s = C.st.slots.lyrics; if (!s) return '';
    var str = String(s.v || '').replace(/\s+/g, ' ').trim(); if (!str) return '';
    var font = fontOf(s.f), size = Math.max(4, s.s * C.k), lh = size * 1.2;
    var ymax = 1.24, ymin = -1.0, scale = H / (ymax - ymin), top = cy - H / 2;
    var src = str + ' · ', pos = 0, rows = Math.floor(H / lh), out = '';
    for (var r = 0; r < rows; r++) {
      var py = top + (r + 0.5) * lh, uy = ymax - (py - top) / scale, runs = [], inside = false, start = 0;
      for (var ux = -1.2; ux <= 1.2001; ux += 0.02) {
        var v = Math.pow(ux * ux + uy * uy - 1, 3) - ux * ux * uy * uy * uy <= 0;
        if (v && !inside) { inside = true; start = ux; }
        if (!v && inside) { inside = false; runs.push([start, ux - 0.02]); }
      }
      if (inside) runs.push([start, 1.2]);
      runs.forEach(function (run) {
        var x0 = cx + run[0] * scale, x1 = cx + run[1] * scale, w = x1 - x0;
        if (w < size * 2.2) return;
        var n = Math.max(2, Math.floor(w / (size * font.w))), sub = '';
        for (var i = 0; i < n; i++) sub += src.charAt((pos + i) % src.length);
        pos += n;
        out += '<text x="' + r1(x0) + '" y="' + r1(py + size * 0.36) + '"' + textAttrs(s, font, size, 'start', ' textLength="' + r1(w) + '" lengthAdjust="spacing"') + '>' + esc(sub) + '</text>';
      });
    }
    return out;
  }

  /* ---------- art helpers per product ---------- */
  function gridLines(x, y, w, h, col, n) {
    var o = '', st = ' stroke="' + col + '" stroke-width=".5" opacity=".35"';
    for (var i = 1; i < n; i++) { o += ln(x + w * i / n, y, x + w * i / n, y + h, st); o += ln(x, y + h * i / n, x + w, y + h * i / n, st); }
    return o;
  }
  function stars(C, x, y, w, h, dens) {
    var st = C.st, sl = st.slots || {};
    var key = [(sl.place && sl.place.v) || '', (sl.date && sl.date.v) || '', (sl.date && sl.date.time) || ''].join('|');
    var rnd = seed('sky|' + key.toLowerCase());
    var n = clamp(Math.round(w * h / 420 * (dens || 1)), 60, 260);
    var sc = lum(st.colors.art) > 0.55 ? '#1B1B1F' : '#FFFFFF', pts = [], o = '';
    for (var i = 0; i < n; i++) {
      var px = x + rnd() * w, py = y + rnd() * h, big = rnd() < 0.07, r = big ? 1.3 + rnd() * 0.9 : 0.35 + rnd() * 0.8;
      pts.push([px, py]);
      o += circ(px, py, r, sc, ' opacity="' + r1(0.55 + rnd() * 0.45) + '"');
    }
    if (st.opts && st.opts.sky === 'lines') {
      var used = {}, maxD = Math.min(w, h) * 0.17, segs = '', nodes = '';
      for (var c = 0; c < 8; c++) {
        var cur = Math.floor(rnd() * pts.length), d = 'M' + r1(pts[cur][0]) + ' ' + r1(pts[cur][1]), steps = 3 + Math.floor(rnd() * 3), count = 0;
        used[cur] = 1;
        for (var k = 0; k < steps; k++) {
          var best = -1, bd = 1e12;
          for (var q = 0; q < pts.length; q++) { if (used[q]) continue; var dx = pts[q][0] - pts[cur][0], dy = pts[q][1] - pts[cur][1], dd = dx * dx + dy * dy; if (dd < bd && dd > 64) { bd = dd; best = q; } }
          if (best < 0 || Math.sqrt(bd) > maxD) break;
          used[best] = 1; cur = best; d += ' L' + r1(pts[cur][0]) + ' ' + r1(pts[cur][1]); count++;
          nodes += circ(pts[cur][0], pts[cur][1], 1.3, sc);
        }
        if (count) segs += '<path d="' + d + '" fill="none" stroke="' + st.colors.accent + '" stroke-width=".7" opacity=".85" stroke-linejoin="round"/>';
      }
      o += segs + nodes;
    }
    return o;
  }
  function cityMap(C, x, y, w, h) {
    var st = C.st, col = st.colors, name = ((st.slots.place && st.slots.place.v) || 'pufleg').toLowerCase().trim();
    var rnd = seed('map|' + name), land = col.art, road = col.accent, water = mix(road, land, 0.7), park = mix(road, land, 0.85);
    var cx = x + w / 2, cy = y + h / 2, D = Math.max(w, h) * 1.6, o = rect(x, y, w, h, land);
    for (var p = 0; p < 4; p++) { var pw = w * (0.08 + rnd() * 0.12), ph = h * (0.06 + rnd() * 0.1); o += rect(x + rnd() * (w - pw), y + rnd() * (h - ph), pw, ph, park, ' rx="' + r1(Math.min(pw, ph) * 0.3) + '"'); }
    function grid(ang, sp, ox, oy, skip) {
      var g = '';
      for (var t = -D / 2; t <= D / 2; t += sp) {
        if (rnd() > skip) g += ln(ox - D / 2, oy + t, ox + D / 2, oy + t);
        if (rnd() > skip) g += ln(ox + t, oy - D / 2, ox + t, oy + D / 2);
      }
      return '<g transform="rotate(' + r1(ang) + ' ' + r1(ox) + ' ' + r1(oy) + ')" stroke="' + road + '" stroke-width=".55" opacity=".5">' + g + '</g>';
    }
    o += grid((rnd() - 0.5) * 40, Math.max(w, h) / (13 + rnd() * 6), cx, cy, 0.12);
    var tx = x + w * (0.3 + rnd() * 0.4), ty = y + h * (0.3 + rnd() * 0.4), tr = Math.min(w, h) * (0.16 + rnd() * 0.08), id = nid(C);
    o += circ(tx, ty, tr, land) + '<clipPath id="' + id + '"><circle cx="' + r1(tx) + '" cy="' + r1(ty) + '" r="' + r1(tr) + '"/></clipPath><g clip-path="url(#' + id + ')">' + grid(20 + rnd() * 50, Math.max(w, h) / 30, tx, ty, 0.2) + '</g>';
    o += circ(tx, ty, tr, 'none', ' stroke="' + road + '" stroke-width="1.3" opacity=".75"');
    var ry = y + h * (0.2 + rnd() * 0.6), amp = h * 0.14;
    o += '<path d="M' + r1(x - 10) + ' ' + r1(ry) + ' C' + r1(x + w * 0.3) + ' ' + r1(ry + (rnd() * 2 - 1) * amp) + ' ' + r1(x + w * 0.6) + ' ' + r1(ry + (rnd() * 2 - 1) * amp) + ' ' + r1(x + w + 10) + ' ' + r1(ry + (rnd() - 0.5) * amp) + '" fill="none" stroke="' + water + '" stroke-width="' + r1(Math.max(4, h * 0.06)) + '" stroke-linecap="round"/>';
    for (var a = 0; a < 3; a++) {
      var ang = rnd() * Math.PI, px = x + w * (0.25 + rnd() * 0.5), py = y + h * (0.25 + rnd() * 0.5), dx = Math.cos(ang) * D, dy = Math.sin(ang) * D;
      o += ln(px - dx, py - dy, px + dx, py + dy, ' stroke="' + road + '" stroke-width="' + r1(1.5 + rnd() * 0.9) + '" opacity=".85"');
    }
    return o;
  }
  function pin(cx, cy, col) { return '<path d="' + heartD(cx, cy, 11, 10) + '" fill="' + col + '" stroke="#FFFFFF" stroke-width=".8"/>'; }
  function gridCells(n, x, y, w, h, gap) {
    var best = null;
    for (var cols = 1; cols <= n; cols++) {
      if (n % cols) continue;
      var rows = n / cols, cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, sc = Math.abs(Math.log(cw / ch));
      if (!best || sc < best.s) best = { s: sc, cols: cols, rows: rows, cw: cw, ch: ch };
    }
    var out = [];
    for (var r = 0; r < best.rows; r++) for (var c = 0; c < best.cols; c++) out.push({ x: x + c * (best.cw + gap), y: y + r * (best.ch + gap), w: best.cw, h: best.ch });
    return out;
  }
  function flexCells(n, x, y, w, h, gap) {
    var cols = clamp(Math.round(Math.sqrt(n * w / h)), 1, n), rows = Math.ceil(n / cols), ch = (h - gap * (rows - 1)) / rows, out = [];
    for (var r = 0; r < rows; r++) {
      var inRow = r === rows - 1 ? n - cols * (rows - 1) : cols, cw = (w - gap * (inRow - 1)) / inRow;
      for (var c = 0; c < inRow; c++) out.push({ x: x + c * (cw + gap), y: y + r * (ch + gap), w: cw, h: ch });
    }
    return out;
  }
  function mosaicCells(n, x, y, w, h, gap) {
    if (n < 2) return gridCells(1, x, y, w, h, gap);
    if (w >= h * 0.9) { var bw = (w - gap) * 0.58; return [{ x: x, y: y, w: bw, h: h }].concat(flexCells(n - 1, x + bw + gap, y, w - bw - gap, h, gap)); }
    var bh = (h - gap) * 0.58; return [{ x: x, y: y, w: w, h: bh }].concat(flexCells(n - 1, x, y + bh + gap, w, h - bh - gap, gap));
  }
  function fillCells(C, cells, rx, shadow) {
    var ph = C.st.photos || [], o = '';
    cells.forEach(function (c, i) {
      if (shadow) o += rect(c.x + 3, c.y + 3, c.w, c.h, shadow, ' rx="' + rx + '" opacity=".35"');
      if (!ph.length) o += photo(C, null, rx, c.x, c.y, c.w, c.h, i);
      else if (ph[i]) o += photo(C, ph[i], rx, c.x, c.y, c.w, c.h, i);
      else {
        var mx = c.x + c.w / 2, my = c.y + c.h / 2, pl = Math.min(c.w, c.h) * 0.12;
        o += rect(c.x, c.y, c.w, c.h, C.st.colors.art, rx ? ' rx="' + rx + '"' : '') + '<path d="M' + r1(mx - pl) + ' ' + r1(my) + ' H' + r1(mx + pl) + ' M' + r1(mx) + ' ' + r1(my - pl) + ' V' + r1(my + pl) + '" stroke="#000" stroke-opacity=".25" stroke-width="1.5" stroke-linecap="round"/>';
      }
    });
    return o;
  }
  function peaksOf(C, n) {
    var p = C.st.audio && C.st.audio.peaks;
    if (p && p.length) {
      var out = [];
      for (var i = 0; i < n; i++) { var a = Math.floor(i * p.length / n), z = Math.max(a + 1, Math.floor((i + 1) * p.length / n)), m = 0; for (var j = a; j < z; j++) m = Math.max(m, p[j] || 0); out.push(m); }
      return out;
    }
    var rnd = seed('pufleg-voice'), smp = [];
    for (var k = 0; k < n; k++) { var t = k / Math.max(1, n - 1); smp.push(Math.min(1, (Math.sin(Math.PI * t) * 0.6 + 0.25) * (0.45 + rnd() * 0.75))); }
    return smp;
  }
  function smooth(pts, cont) {
    var d = (cont ? ' L' : 'M') + r1(pts[0][0]) + ' ' + r1(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) d += ' Q' + r1(pts[i][0]) + ' ' + r1(pts[i][1]) + ' ' + r1((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + r1((pts[i][1] + pts[i + 1][1]) / 2);
    var l = pts[pts.length - 1]; return d + ' L' + r1(l[0]) + ' ' + r1(l[1]);
  }

  /* ---------- template layouts ---------- */
  var LAYOUTS = {
    pcFull: function (C) {
      var b = C.b, o = photo(C, C.st.photo, 'rect', 0, 0, b.vw, b.vh, 0);
      if (anyText(C, ['caption', 'date'])) o += fade(C, C.st.colors.bg, 0.62, 0.8);
      return o;
    },
    pcGallery: function (C) {
      var b = C.b, x = b.vw * 0.08, y = b.vh * 0.07, w = b.vw * 0.84, h = b.vh * 0.71;
      return rect(x + 2, y + 3, w, h, '#000', ' opacity=".06"') + photo(C, C.st.photo, 'rect', x, y, w, h, 0);
    },
    pcInstant: function (C) {
      var b = C.b, col = C.st.colors, cx0 = b.vw * 0.12, cy0 = b.vh * 0.055, cw = b.vw * 0.76, ch = b.vh * 0.85;
      var tape = '<rect x="' + r1(b.vw / 2 - 30) + '" y="' + r1(cy0 - 8) + '" width="60" height="18" fill="' + col.accent + '" opacity=".75" transform="rotate(-4 ' + r1(b.vw / 2) + ' ' + r1(cy0) + ')"/>';
      return rect(cx0 + 3, cy0 + 5, cw, ch, '#000', ' opacity=".1"') + rect(cx0, cy0, cw, ch, col.art) + photo(C, C.st.photo, 'rect', b.vw * 0.17, b.vh * 0.09, b.vw * 0.66, b.vh * 0.62, 1) + tape;
    },
    pcArch: function (C) {
      var b = C.b, col = C.st.colors, w = Math.min(b.vw * 0.56, b.vh * 0.48), h = Math.min(w * 1.3, b.vh * 0.62), x = (b.vw - w) / 2, y = b.vh * 0.08;
      return circ(x + w * 0.95, y + h * 0.18, Math.min(b.vw, b.vh) * 0.15, col.art) + photo(C, C.st.photo, 'arch', x, y, w, h, 2) +
        shapeEl('arch', x - 6, y - 6, w + 12, h + 12, ' fill="none" stroke="' + col.accent + '" stroke-width="1.2"');
    },
    lyVinyl: function (C) {
      var b = C.b, col = C.st.colors, R = Math.min(b.vw * 0.3, b.vh * 0.2), cx = b.vw / 2, cy = b.vh * 0.27, groove = mix(col.art, '#FFFFFF', 0.18);
      var o = circ(cx + 3, cy + 4, R, '#000', ' opacity=".18"') + circ(cx, cy, R, col.art);
      for (var i = 0; i < 6; i++) o += circ(cx, cy, R * (0.48 + i * 0.085), 'none', ' stroke="' + groove + '" stroke-width=".6" opacity=".55"');
      o += circ(cx, cy, R * 0.36, col.accent) + circ(cx, cy, R * 0.05, col.bg);
      o += '<path d="M' + r1(cx - R * 0.7) + ' ' + r1(cy - R * 0.5) + ' A' + r1(R * 0.86) + ' ' + r1(R * 0.86) + ' 0 0 1 ' + r1(cx + R * 0.2) + ' ' + r1(cy - R * 0.84) + '" fill="none" stroke="#FFFFFF" stroke-width="' + r1(R * 0.06) + '" opacity=".08" stroke-linecap="round"/>';
      return o;
    },
    lyHeart: function (C) {
      var b = C.b, H = Math.min(b.vw * 0.8, b.vh * 0.62);
      return heartText(C, b.vw / 2, b.vh * 0.42, H);
    },
    lyPaper: function (C) {
      var b = C.b, col = C.st.colors, t = C.st.slots.title || {}, inset = b.vw * 0.04, xr = xRange(C, C.tpl.slots.title), rw = 44;
      var rx = t.a === 'right' ? xr[1] - rw : t.a === 'center' ? (xr[0] + xr[1]) / 2 - rw / 2 : xr[0];
      return rect(inset, inset, b.vw - inset * 2, b.vh - inset * 2, 'none', ' stroke="' + col.art + '" stroke-width=".8" opacity=".25"') + rect(rx, b.vh * 0.195, rw, 2.5, col.accent);
    },
    lyGolden: function (C) {
      var b = C.b, col = C.st.colors, R = Math.min(b.vw * 0.26, b.vh * 0.17), cx = b.vw / 2, cy = b.vh * 0.22, id = nid(C), stripes = '';
      for (var i = 0; i < 5; i++) stripes += rect(cx - R, cy + R * (0.1 + i * 0.2), R * 2, 1.5 + i * 1.6, col.bg);
      return circ(cx, cy, R, col.art) + '<clipPath id="' + id + '"><circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(R) + '"/></clipPath><g clip-path="url(#' + id + ')">' + stripes + '</g>' +
        rect(b.vw * 0.2, cy + R + 6, b.vw * 0.6, 1, col.accent, ' opacity=".5"');
    },
    smCircle: function (C) {
      var b = C.b, col = C.st.colors, R = Math.min(b.vw * 0.38, b.vh * 0.29), cx = b.vw / 2, cy = b.vh * 0.38, inner = '';
      if (C.st.opts.sky === 'grid') {
        for (var i = 1; i <= 3; i++) inner += circ(cx, cy, R * i / 4, 'none', ' stroke="' + col.accent + '" stroke-width=".5" opacity=".45"');
        for (var j = 0; j < 12; j++) { var a = j * Math.PI / 6; inner += ln(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, ' stroke="' + col.accent + '" stroke-width=".4" opacity=".4"'); }
      }
      inner += stars(C, cx - R, cy - R, R * 2, R * 2, 1);
      var o = circ(cx, cy, R, col.art) + clipped(C, 'circle', cx - R, cy - R, R * 2, R * 2, inner) + circ(cx, cy, R, 'none', ' stroke="' + col.accent + '" stroke-width="1.4"');
      if (C.tpl.opts.ring === 'double') o += circ(cx, cy, R + 6, 'none', ' stroke="' + col.accent + '" stroke-width=".6"');
      return o;
    },
    smFull: function (C) {
      var b = C.b, col = C.st.colors, h = b.vh * 0.72, inner = rect(0, 0, b.vw, h, col.art);
      if (C.st.opts.sky === 'grid') inner += gridLines(0, 0, b.vw, h, col.accent, 8);
      inner += stars(C, 0, 0, b.vw, h, 1.1);
      return clipped(C, 'rect', 0, 0, b.vw, h, inner) + rect(0, h, b.vw, 2, col.accent);
    },
    smArch: function (C) {
      var b = C.b, col = C.st.colors, w = b.vw * 0.6, x, y = b.vh * 0.07, h = b.vh * 0.61;
      if (h < w / 2 + 20) w = (h - 20) * 2;
      x = (b.vw - w) / 2;
      var inner = rect(x, y, w, h, col.art);
      if (C.st.opts.sky === 'grid') inner += gridLines(x, y, w, h, col.accent, 6);
      inner += stars(C, x, y, w, h, 1.2);
      return clipped(C, 'arch', x, y, w, h, inner) + shapeEl('arch', x, y, w, h, ' fill="none" stroke="' + col.accent + '" stroke-width="1.6"') +
        shapeEl('arch', x - 7, y - 7, w + 14, h + 7, ' fill="none" stroke="' + col.accent + '" stroke-width=".6"');
    },
    mpShape: function (C) {
      var b = C.b, col = C.st.colors, shape = C.st.opts.shape || 'heart', sh = shape === 'square' ? 'round' : shape;
      var S = Math.min(b.vw * 0.72, b.vh * 0.6), x = (b.vw - S) / 2, y = b.vh * 0.4 - S / 2;
      var o = clipped(C, sh, x, y, S, S, cityMap(C, x, y, S, S)) + shapeEl(sh, x, y, S, S, ' fill="none" stroke="' + col.accent + '" stroke-width="1.6"');
      if (C.tpl.opts.ring === 'double') o += shapeEl(sh, x - 7, y - 7, S + 14, S + 14, ' fill="none" stroke="' + col.accent + '" stroke-width=".6"');
      return o + pin(x + S / 2, y + S * (sh === 'heart' ? 0.5 : 0.48), col.accent);
    },
    mpGallery: function (C) {
      var b = C.b, col = C.st.colors, shape = C.st.opts.shape || 'square', sh = shape === 'square' ? 'rect' : shape;
      var S = Math.min(b.vw * 0.84, b.vh * 0.66), x = (b.vw - S) / 2, y = b.vh * 0.06;
      C.ax0 = x / b.vw; C.ax1 = (x + S) / b.vw;
      return clipped(C, sh, x, y, S, S, cityMap(C, x, y, S, S)) + shapeEl(sh, x, y, S, S, ' fill="none" stroke="' + col.accent + '" stroke-width=".8"') + pin(x + S / 2, y + S / 2, col.accent);
    },
    coClassic: function (C) { var b = C.b; return fillCells(C, gridCells(cellsFor(C.st), b.vw * 0.06, b.vh * 0.05, b.vw * 0.88, b.vh * 0.75, 6), 2); },
    coMosaic: function (C) { var b = C.b; return fillCells(C, mosaicCells(cellsFor(C.st), b.vw * 0.06, b.vh * 0.05, b.vw * 0.88, b.vh * 0.75, 6), 3); },
    coFilm: function (C) {
      var b = C.b, col = C.st.colors, x = b.vw * 0.05, y = b.vh * 0.07, w = b.vw * 0.9, h = b.vh * 0.66, holes = '';
      for (var hx = x + 4; hx < x + w - 6; hx += 14) holes += rect(hx, y - 11, 7, 5, col.accent, ' rx="1.2" opacity=".85"') + rect(hx, y + h + 6, 7, 5, col.accent, ' rx="1.2" opacity=".85"');
      return rect(x - 4, y - 16, w + 8, h + 32, mix(col.bg, '#000000', 0.35)) + holes + fillCells(C, gridCells(cellsFor(C.st), x, y, w, h, 5), 1);
    },
    coPastel: function (C) { var b = C.b; return fillCells(C, gridCells(cellsFor(C.st), b.vw * 0.07, b.vh * 0.06, b.vw * 0.86, b.vh * 0.72, 9), 12, C.st.colors.accent); },
    swClassic: function (C) {
      var b = C.b, col = C.st.colors, n = 64, x0 = b.vw * 0.08, w = b.vw * 0.84, cy = b.vh * 0.4, H = Math.min(b.vh * 0.22, 110), bw = w / n, o = '';
      peaksOf(C, n).forEach(function (v, i) { var h = Math.max(1.5, v * H); o += rect(x0 + i * bw + bw * 0.2, cy - h, bw * 0.6, h * 2, col.art, ' rx="' + r1(bw * 0.3) + '"'); });
      return o + circ(x0 - 6, cy, 2.5, col.accent) + circ(x0 + w + 6, cy, 2.5, col.accent);
    },
    swRadial: function (C) {
      var b = C.b, col = C.st.colors, cx = b.vw / 2, cy = b.vh * 0.38, R0 = Math.min(b.vw * 0.15, b.vh * 0.12), n = 90, o = circ(cx, cy, R0 * 0.92, col.accent, ' opacity=".14"');
      peaksOf(C, n).forEach(function (v, i) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a), r0 = R0 + 3, r2 = R0 + 3 + Math.max(0.06, v) * R0 * 1.15;
        o += ln(cx + c * r0, cy + s * r0, cx + c * r2, cy + s * r2, ' stroke="' + col.art + '" stroke-width="2.2" stroke-linecap="round"');
      });
      return o + pth('M' + r1(cx - R0 * 0.18) + ' ' + r1(cy - R0 * 0.26) + ' L' + r1(cx + R0 * 0.28) + ' ' + r1(cy) + ' L' + r1(cx - R0 * 0.18) + ' ' + r1(cy + R0 * 0.26) + 'Z', col.accent);
    },
    swNeon: function (C) {
      var b = C.b, col = C.st.colors, n = 72, x0 = b.vw * 0.08, w = b.vw * 0.84, cy = b.vh * 0.4, H = Math.min(b.vh * 0.2, 100), p = peaksOf(C, n), top = [], bot = [];
      for (var i = 0; i < n; i++) { var x = x0 + i * w / (n - 1); top.push([x, cy - p[i] * H]); bot.push([x, cy + p[i] * H]); }
      var d = smooth(top) + smooth(bot.reverse(), true) + ' Z';
      return pth(d, 'none', ' stroke="' + col.art + '" stroke-width="7" opacity=".16" stroke-linejoin="round"') + pth(d, col.art, ' opacity=".92"') + ln(x0 - 8, cy, x0 + w + 8, cy, ' stroke="' + col.accent + '" stroke-width=".8"');
    },
    swHeart: function (C) {
      var b = C.b, col = C.st.colors, W = Math.min(b.vw * 0.7, b.vh * 0.62), H = W * 0.9, cx = b.vw / 2, cy = b.vh * 0.38, x = cx - W / 2, y = cy - H / 2, n = 44, bw = W / n, bars = '';
      peaksOf(C, n).forEach(function (v, i) { var h = Math.max(1.5, v * H * 0.36); bars += rect(x + i * bw + bw * 0.2, cy - h, bw * 0.6, h * 2, col.art, ' rx="' + r1(bw * 0.3) + '"'); });
      return shapeEl('heart', x, y, W, H, ' fill="' + col.accent + '"') + clipped(C, 'heart', x, y, W, H, bars);
    },
    petFriend: function (C) {
      var b = C.b, col = C.st.colors, R = Math.min(b.vw * 0.3, b.vh * 0.23), cx = b.vw / 2, cy = b.vh * 0.37;
      return circ(cx, cy, R * 1.1, col.art) + photo(C, C.st.photo, 'circle', cx - R, cy - R, R * 2, R * 2, 0) + paw(C.st.opts.paw, cx, b.vh * 0.92, 20 * C.k, col.accent);
    },
    petArch: function (C) {
      var b = C.b, col = C.st.colors, w = Math.min(b.vw * 0.58, b.vh * 0.46), h = Math.min(w * 1.28, b.vh * 0.6), x = (b.vw - w) / 2, y = b.vh * 0.07, ps = 18 * C.k;
      return shapeEl('arch', x - 8, y - 8, w + 16, h + 8, ' fill="' + col.art + '"') + photo(C, C.st.photo, 'arch', x, y, w, h, 0) +
        paw(C.st.opts.paw, b.vw * 0.12, b.vh * 0.08, ps, col.accent, -18) + paw(C.st.opts.paw, b.vw * 0.88, b.vh * 0.08, ps, col.accent, 18);
    },
    petFull: function (C) {
      var b = C.b, col = C.st.colors;
      return photo(C, C.st.photo, 'rect', 0, 0, b.vw, b.vh, 0) + fade(C, col.bg, 0.55, 0.85) + paw(C.st.opts.paw, b.vw * 0.9, b.vh * 0.08 + 6, 22 * C.k, col.accent, 12);
    },
    petPop: function (C) {
      var b = C.b, col = C.st.colors, S = Math.min(b.vw * 0.7, b.vh * 0.56), x = (b.vw - S) / 2, y = b.vh * 0.07, pk = C.st.opts.paw;
      var o = rect(x + 12, y + 12, S, S, col.art) + photo(C, C.st.photo, 'rect', x, y, S, S, 0);
      if (pk && pk !== 'none') [[0.1, 0.2, -20], [0.9, 0.32, 15], [0.08, 0.6, 10], [0.92, 0.66, -12]].forEach(function (q) { o += '<g opacity=".35">' + paw(pk, b.vw * q[0], b.vh * q[1], 16 * C.k, col.accent, q[2]) + '</g>'; });
      return o;
    },
  };

  /* ready-made artworks (no personalization) */
  function readyArt(C, art) {
    var b = C.b, W = b.vw, H = b.vh, s = Math.min(W, H), o = '';
    if (art === 'tide') {
      o = rect(0, 0, W, H, '#E6EEEC') + circ(W * 0.72, H * 0.24, s * 0.12, '#D9B26F');
      ['#BFD8DC', '#8DB8BF', '#5E97A1', '#2F7381', '#0F4C5C', '#0B3A46'].forEach(function (c, i) {
        var y = H * (0.42 + i * 0.1), a = H * 0.035;
        o += pth('M0 ' + r1(y) + ' Q' + r1(W * 0.125) + ' ' + r1(y - a) + ' ' + r1(W * 0.25) + ' ' + r1(y) + ' T' + r1(W * 0.5) + ' ' + r1(y) + ' T' + r1(W * 0.75) + ' ' + r1(y) + ' T' + r1(W) + ' ' + r1(y) + ' V' + r1(H) + ' H0Z', c);
      });
    } else if (art === 'bloom') {
      var cx = W / 2, cy = H * 0.4, R = s * 0.2;
      o = rect(0, 0, W, H, '#FFF1EC') + pth('M' + r1(cx) + ' ' + r1(cy) + ' C' + r1(cx - R * 0.3) + ' ' + r1(cy + H * 0.25) + ' ' + r1(cx + R * 0.3) + ' ' + r1(cy + H * 0.35) + ' ' + r1(cx) + ' ' + r1(H), 'none', ' stroke="#0F4C5C" stroke-width="' + r1(s * 0.014) + '"');
      o += ell(cx - R * 0.55, cy + H * 0.3, R * 0.45, R * 0.16, '#2F7381', ' transform="rotate(-28 ' + r1(cx - R * 0.55) + ' ' + r1(cy + H * 0.3) + ')"') + ell(cx + R * 0.5, cy + H * 0.42, R * 0.42, R * 0.15, '#0F4C5C', ' transform="rotate(24 ' + r1(cx + R * 0.5) + ' ' + r1(cy + H * 0.42) + ')"');
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, px = cx + Math.cos(a) * R * 0.55, py = cy + Math.sin(a) * R * 0.55; o += ell(px, py, R * 0.5, R * 0.24, i % 2 ? '#FF6B5A' : '#FF8E7A', ' opacity=".94" transform="rotate(' + r1(a * 180 / Math.PI) + ' ' + r1(px) + ' ' + r1(py) + ')"'); }
      o += circ(cx, cy, R * 0.24, '#D9B26F');
    } else if (art === 'arches') {
      var cx2 = W / 2, base = H * 0.86, R0 = Math.min(W * 0.42, H * 0.7);
      o = rect(0, 0, W, H, '#F3E6D8');
      ['#0F4C5C', '#FF6B5A', '#D9B26F', '#FAF7F2', '#8FA98F'].forEach(function (c, j) { var rr = R0 * (1 - j * 0.18); o += pth('M' + r1(cx2 - rr) + ' ' + r1(base) + ' A' + r1(rr) + ' ' + r1(rr) + ' 0 0 1 ' + r1(cx2 + rr) + ' ' + r1(base) + ' Z', c); });
      o += rect(0, base, W, H - base, '#E8D5C4');
    } else {
      o = rect(0, 0, W, H, '#FBEFE2') + circ(W * 0.66, H * 0.3, s * 0.13, '#FF6B5A');
      [['#E8C9A6', 0.56], ['#D9A877', 0.66], ['#C8553D', 0.76], ['#B07D4F', 0.86]].forEach(function (q, k) {
        var y = H * q[1];
        o += pth('M0 ' + r1(y) + ' C' + r1(W * 0.3) + ' ' + r1(y - H * 0.12) + ' ' + r1(W * (0.5 + k * 0.05)) + ' ' + r1(y + H * 0.06) + ' ' + r1(W) + ' ' + r1(y - H * 0.04) + ' V' + r1(H) + ' H0Z', q[0]);
      });
    }
    return o;
  }

  /* ---------- render a design → { vw, vh, body } ---------- */
  function render(st, o) {
    o = o || {};
    var ratio = o.ratio || 1, b = { vw: 400, vh: r1(400 / ratio) };
    var C = { st: st || readyState(), b: b, k: b.vh < b.vw ? Math.pow(b.vh / b.vw, 0.8) : 1, u: uid(), n: 0, ax0: 0.08, ax1: 0.92 };
    var body;
    if (!st || st.type === 'ready-made') body = readyArt(C, (st && st.art) || 'dunes');
    else {
      var tpl = templateById(st.template) || templatesFor(st.type)[0];
      C.tpl = tpl; st.opts = st.opts || {}; st.slots = st.slots || {};
      body = rect(0, 0, b.vw, b.vh, (st.colors && st.colors.bg) || '#FFFFFF') + (LAYOUTS[tpl.layout] || LAYOUTS.pcFull)(C);
      typeSpec(st.type).slots.forEach(function (d) { body += textSlot(C, d); });
      if (st.type === 'photo-canvas' && st.opts.edge && st.opts.edge !== 'wrap') {
        var ew = b.vw * 0.035;
        body += rect(ew / 2, ew / 2, b.vw - ew, b.vh - ew, 'none', ' stroke="' + (st.opts.edge === 'black' ? '#1B1B1F' : '#FFFFFF') + '" stroke-width="' + r1(ew) + '"');
      }
    }
    return { vw: b.vw, vh: b.vh, body: body };
  }
  function svg(r, attrs) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r.vw + ' ' + r.vh + '"' + (attrs || '') + '>' + r.body + '</svg>'; }
  function renderSvg(st, o) { return svg(render(st, o), o && o.attrs); }
  function uri(svgStr) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr); }

  /* ---------- materials: canvas / framed canvas / framed print (units: cm) ---------- */
  var MAT = { canvas: { f: 0, gap: 0, depth: 1.8 }, 'framed-canvas': { f: 2, gap: 0.8 }, 'framed-print': { f: 2, gap: 0, glass: true } };
  function finished(w, h, material) { var m = MAT[material] || MAT.canvas, off = m.f + m.gap; return { w: r1(w + 2 * off), h: r1(h + 2 * off) }; }
  function mount(r, o) {
    var m = MAT[o.material] || MAT.canvas, off = m.f + m.gap, w = o.w, h = o.h, W, H, body;
    var art = '<svg x="' + r1(off) + '" y="' + r1(off) + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + r.vw + ' ' + r.vh + '" preserveAspectRatio="none">' + r.body + '</svg>';
    if (!m.f) {
      var d = m.depth, edge = o.edge || '#888888';
      var side = 'M' + w + ' 0 L' + r1(w + d) + ' ' + r1(d * 0.5) + ' L' + r1(w + d) + ' ' + r1(h + d * 0.5) + ' L' + w + ' ' + h + 'Z';
      var bottom = 'M0 ' + h + ' L' + w + ' ' + h + ' L' + r1(w + d) + ' ' + r1(h + d * 0.5) + ' L' + r1(d) + ' ' + r1(h + d * 0.5) + 'Z';
      W = w + d; H = h + d * 0.5;
      body = art + pth(side, edge) + pth(side, '#000', ' opacity=".3"') + pth(bottom, edge) + pth(bottom, '#000', ' opacity=".42"') +
        rect(0, 0, w, h, 'none', ' stroke="#000" stroke-opacity=".12" stroke-width=".12"');
    } else {
      var fr = o.frame || '#1B1B1F', dk = mix(fr, '#000000', 0.28), lt = mix(fr, '#FFFFFF', 0.25);
      W = w + 2 * off; H = h + 2 * off;
      body = rect(0, 0, W, H, fr);
      if (lum(fr) > 0.45 && lum(fr) < 0.75) {
        var grain = '';
        for (var g = 0.35; g < m.f; g += 0.45) grain += ln(0, g, W, g) + ln(0, H - g, W, H - g) + ln(g, 0, g, H) + ln(W - g, 0, W - g, H);
        body += '<g stroke="' + dk + '" stroke-width=".08" opacity=".45">' + grain + '</g>';
      }
      body += rect(0.1, 0.1, W - 0.2, H - 0.2, 'none', ' stroke="' + lt + '" stroke-width=".2"') + rect(m.f - 0.2, m.f - 0.2, W - 2 * m.f + 0.4, H - 2 * m.f + 0.4, 'none', ' stroke="' + dk + '" stroke-width=".4"');
      if (m.gap) body += rect(m.f, m.f, w + 2 * m.gap, h + 2 * m.gap, '#141414');
      body += art + rect(off, off, w, h, 'none', ' stroke="#000" stroke-opacity=".28" stroke-width=".3"');
      if (m.glass) body += pth('M' + r1(off) + ' ' + r1(off) + ' L' + r1(off + w * 0.5) + ' ' + r1(off) + ' L' + r1(off) + ' ' + r1(off + h * 0.6) + 'Z', '#FFFFFF', ' opacity=".07"');
    }
    return { W: r1(W), H: r1(H), body: body };
  }
  function mountedSvg(st, o) {
    var r = render(st, { ratio: o.w / o.h }), m = mount(r, { w: o.w, h: o.h, material: o.material, frame: o.frame, edge: o.edge || edgeOf(st) }), pad = Math.max(m.W, m.H) * 0.07, id = uid(), blur = Math.max(0.35, Math.max(m.W, m.H) * 0.012);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + r1(-pad) + ' ' + r1(-pad) + ' ' + r1(m.W + pad * 2) + ' ' + r1(m.H + pad * 2) + '"' + (o.attrs || '') + '>' +
      '<filter id="' + id + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + r1(blur) + '"/></filter>' +
      rect(blur * 0.6, blur * 1.4, m.W, m.H, '#000', ' opacity=".28" filter="url(#' + id + ')"') + m.body + '</svg>';
  }

  /* ---------- illustrated rooms (units: cm, drawn to true scale) ---------- */
  var ROOMS = [
    { id: 'living', label: 'Living room', top: 84, note: 'above a 220 cm sofa' },
    { id: 'bedroom', label: 'Bedroom', top: 106, note: 'above a 180 cm bed' },
    { id: 'office', label: 'Office', top: 88, note: 'above a 150 cm desk' },
  ];
  var WALLS = [
    { hex: '#F2EEE6', label: 'Chalk white' }, { hex: '#DFE6DD', label: 'Sage' }, { hex: '#DCE4EA', label: 'Mist blue' },
    { hex: '#EAD6C9', label: 'Clay pink' }, { hex: '#E3D8C3', label: 'Sand' }, { hex: '#2E4A51', label: 'Deep teal' },
  ];
  var OL = ' stroke="#2B2B2B" stroke-opacity=".3" stroke-width=".6"';
  function plant(x, FY, kind) {
    var o = '';
    if (kind === 'snake') {
      o += pth('M' + (x - 13) + ' ' + (FY - 28) + ' L' + (x + 13) + ' ' + (FY - 28) + ' L' + (x + 11) + ' ' + FY + ' L' + (x - 11) + ' ' + FY + 'Z', '#E9E2D6', OL) + rect(x - 14, FY - 31, 28, 4, '#DDD3C3', ' rx="1"' + OL);
      [[-8, 92, -6], [-3, 112, -2], [3, 104, 3], [8, 86, 8], [0, 78, 0], [-11, 70, -10], [11, 72, 11]].forEach(function (q, i) {
        var bx = x + q[0], tip = FY - 31 - q[1];
        o += pth('M' + (bx - 3.4) + ' ' + (FY - 31) + ' Q' + r1(bx - 4 + q[2] * 0.3) + ' ' + r1(tip + q[1] * 0.4) + ' ' + (bx + q[2]) + ' ' + tip + ' Q' + r1(bx + 4 + q[2] * 0.3) + ' ' + r1(tip + q[1] * 0.4) + ' ' + (bx + 3.4) + ' ' + (FY - 31) + 'Z', i % 2 ? '#4F7A55' : '#3F6B49', ' stroke="#B9C98A" stroke-width=".5"');
      });
      return o;
    }
    if (kind === 'small') {
      o += pth('M' + (x - 6) + ' ' + (FY - 10) + ' L' + (x + 6) + ' ' + (FY - 10) + ' L' + (x + 5) + ' ' + FY + ' L' + (x - 5) + ' ' + FY + 'Z', '#FF8E7A', OL);
      [[-7, -14, -30], [-2, -19, -8], [4, -17, 20], [8, -12, 40], [-9, -6, -60], [10, -4, 70]].forEach(function (q, i) { o += ell(x + q[0], FY - 10 + q[1] * 0.6, 3.6, 2, i % 2 ? '#5E8B6A' : '#4C7A5A', ' transform="rotate(' + q[2] + ' ' + (x + q[0]) + ' ' + r1(FY - 10 + q[1] * 0.6) + ')"'); });
      return o;
    }
    o += pth('M' + (x - 14) + ' ' + (FY - 36) + ' L' + (x + 14) + ' ' + (FY - 36) + ' L' + (x + 10) + ' ' + FY + ' L' + (x - 10) + ' ' + FY + 'Z', '#E4D3BD', OL) + rect(x - 15, FY - 39, 30, 4, '#D8C4AA', ' rx="1"' + OL);
    o += pth('M' + x + ' ' + (FY - 39) + ' C' + (x - 3) + ' ' + (FY - 80) + ' ' + (x + 5) + ' ' + (FY - 110) + ' ' + (x + 1) + ' ' + (FY - 150), 'none', ' stroke="#5B4A3A" stroke-width="1.4"');
    [[-12, 62, -40], [12, 72, 35], [-10, 88, -30], [13, 98, 40], [-12, 112, -45], [10, 122, 30], [-6, 136, -20], [7, 144, 25], [1, 154, 0]].forEach(function (q, i) {
      var lx = x + q[0], ly = FY - q[1];
      o += '<g transform="rotate(' + q[2] + ' ' + lx + ' ' + ly + ')">' + ell(lx, ly, 8.5, 12, i % 2 ? '#5E8B6A' : '#4C7A5A', OL) + ln(lx, ly - 10, lx, ly + 10, ' stroke="#9CC0A8" stroke-width=".5"') + '</g>';
    });
    return o;
  }
  function tableLamp(x, topY, u) {
    return circ(x, topY - 30, 30, 'url(#' + u + 'g)') + rect(x - 5, topY - 4, 10, 4, '#E8E1D5', ' rx="1"' + OL) + ln(x, topY - 4, x, topY - 22, ' stroke="#8A7D6C" stroke-width="1.2"') +
      pth('M' + (x - 11) + ' ' + (topY - 22) + ' L' + (x + 11) + ' ' + (topY - 22) + ' L' + (x + 8) + ' ' + (topY - 38) + ' L' + (x - 8) + ' ' + (topY - 38) + 'Z', '#F4ECDD', OL);
  }
  function books(x, topY) {
    return rect(x, topY - 4, 22, 4, '#0F4C5C', OL) + rect(x + 1, topY - 7.5, 19, 3.5, '#FF8E7A', OL) + rect(x + 2, topY - 10.5, 17, 3, '#D9B26F', OL);
  }
  var FURN = {
    living: function (u, FY) {
      var o = pth('M70 ' + (FY + 6) + ' L290 ' + (FY + 6) + ' L324 ' + (FY + 32) + ' L36 ' + (FY + 32) + 'Z', '#EDE4D6', OL);
      o += pth('M84 ' + (FY + 12) + ' L276 ' + (FY + 12) + ' M74 ' + (FY + 25) + ' L286 ' + (FY + 25), 'none', ' stroke="#FF8E7A" stroke-width=".9" opacity=".55"');
      o += ell(180, FY + 2, 112, 4, '#000', ' opacity=".12"');
      var sc = '#7E8F86', sd = '#6C7C73', sl = '#93A39A';
      o += rect(80, FY - 82, 200, 44, sc, ' rx="9"' + OL);
      o += rect(66, FY - 60, 22, 48, sd, ' rx="9"' + OL) + rect(272, FY - 60, 22, 48, sd, ' rx="9"' + OL);
      o += rect(86, FY - 44, 93, 16, sl, ' rx="5"' + OL) + rect(181, FY - 44, 93, 16, sl, ' rx="5"' + OL);
      o += rect(70, FY - 30, 220, 18, sd, ' rx="5"' + OL);
      o += rect(80, FY - 12, 3, 12, '#5A4636') + rect(277, FY - 12, 3, 12, '#5A4636');
      o += rect(96, FY - 68, 30, 26, '#FF8E7A', ' rx="7" transform="rotate(-8 111 ' + (FY - 55) + ')"' + OL);
      o += rect(128, FY - 64, 24, 21, '#E3C79A', ' rx="6" transform="rotate(-4 140 ' + (FY - 54) + ')"' + OL);
      o += rect(236, FY - 68, 30, 26, '#F3EBDD', ' rx="7" transform="rotate(7 251 ' + (FY - 55) + ')"' + OL);
      o += pth('M266 ' + (FY - 50) + ' q8 -6 22 -2 l2 34 q-12 4 -24 0z', '#D9C4A6', OL);
      o += plant(38, FY, 'fiddle');
      o += circ(322, FY - 160, 46, 'url(#' + u + 'g)') + ell(322, FY - 1, 9, 2, '#2B2B2B') + ln(322, FY - 1, 322, FY - 150, ' stroke="#2B2B2B" stroke-width="1.2"') +
        pth('M308 ' + (FY - 150) + ' L336 ' + (FY - 150) + ' L332 ' + (FY - 172) + ' L312 ' + (FY - 172) + 'Z', '#F4ECDD', OL);
      return o;
    },
    bedroom: function (u, FY) {
      var o = ell(180, FY + 2, 100, 4, '#000', ' opacity=".12"');
      o += rect(90, FY - 106, 180, 76, '#C9B49C', ' rx="12"' + OL);
      for (var i = 0; i < 6; i++) o += ln(110 + i * 28, FY - 98, 110 + i * 28, FY - 36, ' stroke="#000" stroke-opacity=".08" stroke-width=".8"');
      o += rect(104, FY - 66, 70, 20, '#FFFFFF', ' rx="8"' + OL) + rect(186, FY - 66, 70, 20, '#FFFFFF', ' rx="8"' + OL) + rect(140, FY - 58, 34, 16, '#F2B8A8', ' rx="6"' + OL);
      o += rect(94, FY - 48, 172, 30, '#F4EFE7', ' rx="4"' + OL) + rect(94, FY - 40, 172, 22, '#A9BEC0', ' rx="4"' + OL) + rect(94, FY - 30, 172, 6, '#FF8E7A', ' opacity=".85"');
      o += rect(90, FY - 18, 180, 10, '#B09A82', ' rx="2"' + OL) + rect(96, FY - 8, 4, 8, '#7A6552') + rect(260, FY - 8, 4, 8, '#7A6552');
      [38, 276].forEach(function (nx) { o += rect(nx, FY - 55, 46, 50, '#D8C3A5', ' rx="2"' + OL) + ln(nx + 3, FY - 32, nx + 43, FY - 32, ' stroke="#000" stroke-opacity=".15"') + circ(nx + 23, FY - 43, 1.2, '#8A7D6C') + circ(nx + 23, FY - 20, 1.2, '#8A7D6C') + rect(nx + 3, FY - 5, 3, 5, '#7A6552') + rect(nx + 40, FY - 5, 3, 5, '#7A6552'); });
      o += tableLamp(61, FY - 55, u) + books(280, FY - 55) + plant(310, FY - 55, 'small');
      return o;
    },
    office: function (u, FY) {
      var o = rect(18, FY - 150, 68, 3, '#C9A27A', OL) + plant(32, FY - 147, 'small') + rect(52, FY - 166, 4, 16, '#0F4C5C', OL) + rect(57, FY - 163, 4, 13, '#FF8E7A', OL) + rect(62, FY - 168, 4, 18, '#D9B26F', OL) + rect(67, FY - 160, 9, 10, '#E8E1D5', ' rx="1"' + OL);
      o += ell(180, FY + 2, 82, 3, '#000', ' opacity=".1"');
      o += pth('M114 ' + (FY - 72) + ' L110 ' + FY + ' M114 ' + (FY - 72) + ' L120 ' + FY + ' M246 ' + (FY - 72) + ' L242 ' + FY + ' M246 ' + (FY - 72) + ' L252 ' + FY, 'none', ' stroke="#2B2B2B" stroke-width="1.1"');
      o += rect(208, FY - 72, 40, 22, '#D8BC96', ' rx="1.5"' + OL) + ln(212, FY - 61, 244, FY - 61, ' stroke="#000" stroke-opacity=".15"');
      o += rect(104, FY - 76, 152, 4.5, '#C9A27A', ' rx="1"' + OL);
      o += rect(138, FY - 98, 36, 22, '#C2C6CA', ' rx="1.5"' + OL) + circ(156, FY - 87, 1.6, '#E8EAEC') + rect(134, FY - 77.5, 44, 1.6, '#9DA2A7');
      o += books(228, FY - 76) + rect(214, FY - 83, 6, 7, '#FAF7F2', ' rx="1"' + OL);
      o += circ(132, FY - 112, 26, 'url(#' + u + 'g)') + ell(120, FY - 77, 6, 1.6, '#2B2B2B') + pth('M120 ' + (FY - 77) + ' L116 ' + (FY - 104) + ' L130 ' + (FY - 114), 'none', ' stroke="#2B2B2B" stroke-width="1.2" stroke-linejoin="round"') +
        pth('M126 ' + (FY - 120) + ' L140 ' + (FY - 112) + ' L134 ' + (FY - 104) + ' Z', '#FF6B5A', OL);
      o += rect(188, FY - 102, 46, 42, '#2F4F57', ' rx="10"' + OL) + rect(209, FY - 60, 4, 46, '#2B2B2B') + pth('M211 ' + (FY - 14) + ' L190 ' + (FY - 3) + ' M211 ' + (FY - 14) + ' L232 ' + (FY - 3) + ' M211 ' + (FY - 14) + ' L203 ' + (FY - 1) + ' M211 ' + (FY - 14) + ' L219 ' + (FY - 1), 'none', ' stroke="#2B2B2B" stroke-width="1.4"') +
        circ(190, FY - 2, 1.8, '#2B2B2B') + circ(232, FY - 2, 1.8, '#2B2B2B') + circ(203, FY - 1, 1.6, '#2B2B2B') + circ(219, FY - 1, 1.6, '#2B2B2B');
      o += plant(306, FY, 'snake');
      return o;
    },
  };
  function roomSvg(roomId, wall, st, o) {
    var R = ROOMS.filter(function (x) { return x.id === roomId; })[0] || ROOMS[0], u = uid(), VW = 360, VH = 236, FY = 200;
    var r = render(st, { ratio: o.w / o.h }), m = mount(r, { w: o.w, h: o.h, material: o.material, frame: o.frame, edge: o.edge || edgeOf(st) });
    var ax = 180 - m.W / 2, ay = Math.max(6, FY - (R.top + 20) - m.H), dark = lum(wall) < 0.4, blur = Math.max(0.5, m.W * 0.012), planks = '';
    for (var i = -12; i <= 12; i++) planks += ln(180 + i * 17, FY, 180 + i * 30, VH, '');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + VW + ' ' + VH + '"' + (o.attrs || '') + '>' +
      '<defs><radialGradient id="' + u + 'l" cx=".16" cy="0" r="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="' + (dark ? 0.18 : 0.55) + '"/><stop offset=".7" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + u + 'v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient>' +
      '<linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="' + u + 'g"><stop offset="0" stop-color="#FFE7B8" stop-opacity=".75"/><stop offset="1" stop-color="#FFE7B8" stop-opacity="0"/></radialGradient>' +
      '<filter id="' + u + 's" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + r1(blur) + '"/></filter></defs>' +
      rect(0, 0, VW, FY, wall) + rect(0, 0, VW, FY, 'url(#' + u + 'l)') +
      pth('M22 0 L98 0 L156 150 L80 150 Z', '#FFFFFF', ' opacity="' + (dark ? 0.04 : 0.11) + '"') +
      rect(0, FY - 6, VW, 6, mix(wall, '#FFFFFF', 0.45)) + rect(0, FY - 6, VW, 0.6, mix(wall, '#000000', 0.15)) +
      rect(0, FY, VW, VH - FY, '#CDAE88') + '<g stroke="#A9865F" stroke-width=".5" opacity=".55">' + planks + '</g>' + rect(0, FY, VW, VH - FY, 'url(#' + u + 'f)') +
      rect(ax + blur * 0.8, ay + blur * 1.8, m.W, m.H, '#000', ' opacity=".3" filter="url(#' + u + 's)"') +
      '<g transform="translate(' + r1(ax) + ' ' + r1(ay) + ')">' + m.body + '</g>' +
      FURN[R.id](u, FY) + rect(0, 0, VW, VH, 'url(#' + u + 'v)') + '</svg>';
  }

  /* card thumbnail: the design hanging on a soft wall (listing pages) */
  function cardSvg(st, o) {
    o = o || {};
    var ratio = o.ratio || 0.75, r = render(st, { ratio: ratio }), u = uid(), aw = 176, ah = aw / ratio;
    if (ah > 196) { ah = 196; aw = ah * ratio; }
    var x = (300 - aw) / 2, y = 136 - ah / 2, wall = o.wall || '#EFE8DD';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"' + (o.attrs || '') + '>' +
      '<defs><radialGradient id="' + u + 'l" cx=".3" cy=".05" r=".95"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".6"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient><filter id="' + u + 's" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>' +
      rect(0, 0, 300, 300, wall) + rect(0, 0, 300, 300, 'url(#' + u + 'l)') + rect(0, 262, 300, 38, mix(wall, '#8A6A4A', 0.18)) +
      rect(x + 3, y + 6, aw, ah, '#000', ' opacity=".22" filter="url(#' + u + 's)"') +
      '<svg x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(aw) + '" height="' + r1(ah) + '" viewBox="0 0 ' + r.vw + ' ' + r.vh + '" preserveAspectRatio="none">' + r.body + '</svg></svg>';
  }

  return {
    FONTS: FONTS, FONTS_URL: FONTS_URL, SWATCHES: SWATCHES, DATE_FORMATS: DATE_FORMATS, TYPES: TYPES, TEMPLATES: TEMPLATES,
    ROOMS: ROOMS, WALLS: WALLS, MAT: MAT,
    esc: esc, clone: clone, lum: lum, mix: mix, formatDate: formatDate, fontOf: fontOf,
    typeSpec: typeSpec, slotDef: slotDef, templateById: templateById, templatesFor: templatesFor,
    applyTemplate: applyTemplate, newState: newState, readyState: readyState, cellsFor: cellsFor,
    stepDone: stepDone, stepRequired: stepRequired, missingSteps: missingSteps, sampleSlots: sampleSlots, edgeOf: edgeOf,
    render: render, svg: svg, renderSvg: renderSvg, uri: uri, mount: mount, finished: finished, mountedSvg: mountedSvg,
    roomSvg: roomSvg, cardSvg: cardSvg, pawSvg: pawSvg,
  };
}));
