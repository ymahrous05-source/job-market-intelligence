/* Helpers behind the live widgets: ports of the project's own Python rules (so the playgrounds give the same answers as the
   pipeline), a stable-key hash, and the Egypt bubble map. Every number the widgets show comes from the data/*.json files. */
(function () {
  'use strict';
  const V = (window.V = {});
  const NS = 'http://www.w3.org/2000/svg';
  V.$ = (s, r) => (r || document).querySelector(s);
  V.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  V.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  V.fmt = (n) => Number(n).toLocaleString('en-US');
  V.pct = (a, b, d) => (b ? (a / b) * 100 : 0).toFixed(d == null ? 1 : d) + '%';
  V.el = function (tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  V.h = function (html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  V.load = (name) => fetch('data/' + name + '.json').then((r) => { if (!r.ok) throw new Error(name); return r.json(); });

  /* ---------- toast + copy (clipboard only inside a click handler) ---------- */
  V.toast = function (msg) {
    const t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200);
  };
  V.copy = function (text, okMsg) {
    try { navigator.clipboard.writeText(text).then(() => V.toast(okMsg || 'Copied ' + text), () => V.toast(text)); } catch (e) { V.toast(text); }
  };

  /* ---------- MD5, so the key demo matches gold.py exactly: int(md5(value.strip().lower())[:12], 16) ---------- */
  V.md5 = function (str) {
    const bytes = new TextEncoder().encode(str);
    const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
    const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
    const len = bytes.length, padLen = (((len + 8) >>> 6) + 1) << 6;
    const buf = new Uint8Array(padLen); buf.set(bytes); buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, (len * 8) >>> 0, true); dv.setUint32(padLen - 4, Math.floor((len * 8) / 4294967296), true);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < padLen; off += 64) {
      const M = new Uint32Array(16); for (let i = 0; i < 16; i++) M[i] = dv.getUint32(off + i * 4, true);
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[g]) >>> 0;
        A = D; D = C; C = B;
        B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new DataView(new ArrayBuffer(16));
    out.setUint32(0, a0, true); out.setUint32(4, b0, true); out.setUint32(8, c0, true); out.setUint32(12, d0, true);
    return Array.from(new Uint8Array(out.buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
  };
  V.stableKey = (v) => { const norm = String(v).trim().toLowerCase(); const hex = V.md5(norm); return { norm, hex, key: parseInt(hex.slice(0, 12), 16) }; };

  /* ---------- the classification rules (rules.json is generated from src/rules.py) ---------- */
  V.initRules = function (R) {
    const comp = (l) => l.map(([p, lab]) => { try { return [new RegExp(p), lab]; } catch (e) { return null; } }).filter(Boolean);
    V.R = { field: comp(R.field), arabic: comp(R.arabic), extra: comp(R.extra), seniority: comp(R.seniority), category: R.category, tech: new Set(R.tech) };
  };
  V.classify = function (title, category) {
    const low = String(title || '').toLowerCase();
    for (const [re, lab] of V.R.field) if (re.test(low)) return { label: lab, via: 'English title rule', rule: re.source };
    for (const [re, lab] of V.R.arabic) if (re.test(low)) return { label: lab, via: 'Arabic title rule', rule: re.source };
    const cat = String(category || '');
    if (cat && !['nan', 'none', '<na>', 'n/a'].includes(cat.toLowerCase())) {
      for (const [needle, lab] of V.R.category) if (cat.includes(needle)) return { label: lab, via: 'site category', rule: needle };
    }
    for (const [re, lab] of V.R.extra) if (re.test(low)) return { label: lab, via: 'extra rule', rule: re.source };
    return { label: 'Other', via: 'no rule matched', rule: '' };
  };
  V.seniority = function (title) {
    const low = String(title || '').toLowerCase();
    for (const [re, lab] of V.R.seniority) if (re.test(low)) return { label: lab, rule: re.source };
    return { label: 'Unspecified', rule: '' };
  };

  /* ---------- silver: "13 days ago" -> a date (port of parse_posted_date / posted_precision) ---------- */
  V.parsePosted = function (raw, scrapedISO) {
    const scraped = new Date(scrapedISO);
    if (isNaN(scraped)) return { date: null, precision: null, why: 'scrape time unknown' };
    const DAY = 86400000;
    const norm = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const iso = (d) => d.toISOString().slice(0, 10);
    const text = String(raw || '').toLowerCase().trim();
    if (!text) return { date: null, precision: null, why: 'empty' };
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) return { date: text.slice(0, 10), precision: 'day', why: 'the site gave a real date' };
    if (text.includes('just now')) return { date: iso(scraped), precision: 'day', why: 'just now = the scrape time' };
    if (text.includes('today')) return { date: iso(norm(scraped)), precision: 'day', why: 'today = the scrape day' };
    if (text.includes('yesterday')) return { date: iso(norm(new Date(scraped - DAY))), precision: 'day', why: 'yesterday = scrape day minus 1' };
    const m = text.match(/(\d+|an?|one)\s+(minute|hour|day|week|month|year)s?\s+ago/);
    if (!m) return { date: null, precision: null, why: 'no pattern matched: the date stays empty' };
    const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : 1, unit = m[2];
    let d, precision = 'day', why = n + ' ' + unit + (n > 1 ? 's' : '') + ' before the scrape';
    if (unit === 'minute') d = new Date(scraped - n * 60000);
    else if (unit === 'hour') d = new Date(scraped - n * 3600000);
    else if (unit === 'day') d = norm(new Date(scraped - n * DAY));
    else if (unit === 'week') d = norm(new Date(scraped - n * 7 * DAY));
    else if (unit === 'month') { d = norm(new Date(scraped - 30 * n * DAY)); precision = 'month'; why = n + ' month' + (n > 1 ? 's' : '') + ' counted as ' + 30 * n + ' days: approximate'; }
    else { d = norm(new Date(scraped - 365 * n * DAY)); precision = 'year'; why = n + ' year' + (n > 1 ? 's' : '') + ' counted as ' + 365 * n + ' days: approximate'; }
    return { date: iso(d), precision, why };
  };

  /* ---------- silver: "Nasr City, Cairo, Egypt" -> district / region / country (port of split_location) ---------- */
  const ALIAS = { '6th of october': '6th of October City', 'sheikh zayed': 'Sheikh Zayed City', '10th of ramadan': '10th of Ramadan City', obour: 'Obour City' };
  const OVERRIDE = { '10th of ramadan city': 'Sharqia', '6th of october city': 'Giza', 'sheikh zayed city': 'Giza', 'obour city': 'Qalyubia' };
  V.splitLoc = function (raw) {
    const none = { district: null, region: null, country: null };
    if (!raw || !String(raw).trim()) return none;
    const parts = String(raw).split(',').map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return none;
    const country = parts[parts.length - 1];
    let region = parts.length >= 2 ? parts[parts.length - 2] : null;
    let district = parts.length >= 3 ? parts[parts.length - 3] : null;
    if (country === 'Egypt') {
      if (district !== null) district = ALIAS[district.toLowerCase()] || district;
      if (district !== null && OVERRIDE[district.toLowerCase()]) region = OVERRIDE[district.toLowerCase()];
      else if (region !== null && ALIAS[region.toLowerCase()]) { district = ALIAS[region.toLowerCase()]; region = OVERRIDE[district.toLowerCase()] || region; }
    }
    return { district, region, country };
  };

  /* ---------- silver: the cross-source duplicate rule ---------- */
  V.PRIORITY = { wuzzuf: 0, bayt: 1, jooble: 2, forasna: 3 };
  V.dedupKey = function (title, company) {
    const norm = (v) => String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const t = norm(title), c = norm(company);
    if (!t || ['', 'n a', 'nan', 'none', 'confidential', 'confidential company'].includes(c)) return null;
    return t + '|' + c;
  };

  /* ---------- the Egypt bubble map ---------- */
  const LON0 = 24.6, LAT1 = 31.9, KX = 89.2, KY = 100;           // simple equirectangular, cos(26.8 deg) = 0.892
  V.mapSize = { w: Math.round((37.2 - LON0) * KX), h: Math.round((LAT1 - 21.8) * KY) };
  const px = (lon) => (lon - LON0) * KX, py = (lat) => (LAT1 - lat) * KY;
  V.egyptMap = function (host, o) {
    const E = o.geo, counts = o.counts || {};
    const W = V.mapSize.w, H = V.mapSize.h;
    host.innerHTML = '';
    const svg = V.el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Egypt map with a bubble per governorate' }, host);
    const defs = V.el('defs', {}, svg);
    const g1 = V.el('radialGradient', { id: 'mg' + (o.uid || ''), cx: '50%', cy: '50%', r: '50%' }, defs);
    [['0%', '#FFE9A8', .95], ['55%', '#E3B341', .62], ['100%', '#B98A1E', .22]].forEach(([off, c, op]) => V.el('stop', { offset: off, 'stop-color': c, 'stop-opacity': op }, g1));
    const g2 = V.el('linearGradient', { id: 'ml' + (o.uid || ''), x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
    [['0%', '#14204A'], ['100%', '#0B1330']].forEach(([off, c]) => V.el('stop', { offset: off, 'stop-color': c }, g2));
    const flt = V.el('filter', { id: 'mf' + (o.uid || ''), x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
    V.el('feGaussianBlur', { stdDeviation: 5 }, flt);
    const pts = (arr) => arr.map((p) => px(p[0]).toFixed(1) + ',' + py(p[1]).toFixed(1)).join(' ');
    V.el('polygon', { points: pts(E.egypt), fill: 'url(#ml' + (o.uid || '') + ')', stroke: '#E3B341', 'stroke-opacity': .55, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
    V.el('polyline', { points: pts(E.nile.concat(E.rosetta.slice(1))), fill: 'none', stroke: '#60A5FA', 'stroke-width': 4, 'stroke-opacity': .85, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    V.el('polyline', { points: pts(E.damietta), fill: 'none', stroke: '#60A5FA', 'stroke-width': 3, 'stroke-opacity': .85, 'stroke-linecap': 'round' }, svg);
    V.el('polyline', { points: pts(E.nasser), fill: 'none', stroke: '#60A5FA', 'stroke-width': 6, 'stroke-opacity': .6, 'stroke-linecap': 'round' }, svg);
    if (o.seaLabels !== false) {
      [['Mediterranean Sea', 29.2, 32.55], ['Red Sea', 35.5, 26.0], ['Nile', 33.05, 26.3]].forEach(([t, lon, lat], i) => {
        const x = V.el('text', { x: px(lon), y: py(lat), fill: '#60A5FA', 'fill-opacity': .5, 'font-family': 'Geist Mono, monospace', 'font-size': 17, 'letter-spacing': 3, 'text-anchor': 'middle', transform: i === 1 ? 'rotate(60 ' + px(lon) + ' ' + py(lat) + ')' : '' }, svg);
        x.textContent = t.toUpperCase();
      });
    }
    const list = Object.keys(E.coords).map((n) => ({ n, c: counts[n] || 0, lat: E.coords[n][0], lon: E.coords[n][1] })).filter((d) => d.c > 0).sort((a, b) => b.c - a.c);
    const maxN = list.length ? list[0].c : 1, rMax = o.rMax || 82;
    const rOf = (c) => Math.max(o.rMin || 6, rMax * Math.sqrt(c / maxN));
    const layer = V.el('g', {}, svg), api = { svg, items: {} };
    list.forEach((d, i) => {
      const g = V.el('g', { class: 'bub', tabindex: o.interactive ? 0 : -1, 'data-n': d.n, style: 'cursor:' + (o.interactive ? 'pointer' : 'default') }, layer);
      const cx = px(d.lon), cy = py(d.lat), r = rOf(d.c);
      V.el('circle', { cx, cy, r: r * 1.35, fill: '#E3B341', 'fill-opacity': .22, filter: 'url(#mf' + (o.uid || '') + ')' }, g);
      const c = V.el('circle', { cx, cy, r, fill: 'url(#mg' + (o.uid || '') + ')', stroke: '#F4D27A', 'stroke-width': 1.6, 'stroke-opacity': .9, class: 'bc' }, g);
      if (o.pulse && i < 4) { const p = V.el('circle', { cx, cy, r, fill: 'none', stroke: '#F4D27A', 'stroke-width': 2, class: 'ping', style: 'animation-delay:' + i * 0.6 + 's' }, g); void p; }
      api.items[d.n] = { g, c, d, r, cx, cy };
      if (o.interactive) {
        g.addEventListener('mouseenter', () => o.onHover && o.onHover(d, g));
        g.addEventListener('mouseleave', () => o.onLeave && o.onLeave(d));
        g.addEventListener('click', () => { api.select(d.n); o.onSelect && o.onSelect(d); });
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); api.select(d.n); o.onSelect && o.onSelect(d); } });
      }
    });
    /* name labels on top of every bubble, placed greedily so that no two labels overlap (right, left, above, below) */
    if (o.labels) {
      const lay = V.el('g', { style: 'pointer-events:none' }, svg), fs = o.labelSize || 30, boxes = [];
      const wOf = (s) => s.length * fs * 0.43 + 8;
      let shown = 0;
      for (const d of list) {
        if (shown >= o.labels) break;
        const it = api.items[d.n], r = it.r, w = wOf(d.n);
        const cands = [
          { x: it.cx + r + 8, a: 'start', y: it.cy + 7 }, { x: it.cx - r - 8, a: 'end', y: it.cy + 7 },
          { x: it.cx, a: 'middle', y: it.cy - r - 10 }, { x: it.cx, a: 'middle', y: it.cy + r + fs },
        ];
        for (const c of cands) {
          const x1 = c.a === 'start' ? c.x : c.a === 'end' ? c.x - w : c.x - w / 2;
          const b = { x1, x2: x1 + w, y1: c.y - fs * 0.85, y2: c.y + fs * 0.3 };
          if (b.x1 < 4 || b.x2 > W - 4 || b.y1 < 4 || b.y2 > H - 4) continue;
          if (boxes.some((p) => !(p.x2 < b.x1 || p.x1 > b.x2 || p.y2 < b.y1 || p.y1 > b.y2))) continue;
          boxes.push(b); shown++;
          const t = V.el('text', { x: c.x, y: c.y, fill: '#F6F1E4', 'font-family': 'Instrument Serif, Georgia, serif', 'font-size': fs, 'text-anchor': c.a, 'paint-order': 'stroke', stroke: '#070B1A', 'stroke-width': 5, 'stroke-linejoin': 'round' }, lay);
          t.textContent = d.n; break;
        }
      }
    }
    api.select = (name) => {
      Object.values(api.items).forEach((it) => { it.c.setAttribute('stroke', '#F4D27A'); it.c.setAttribute('stroke-width', 1.6); it.g.style.opacity = name && it.d.n !== name ? .55 : 1; });
      const it = api.items[name]; if (it) { it.c.setAttribute('stroke', '#FFFFFF'); it.c.setAttribute('stroke-width', 4); }
    };
    api.list = list;
    return api;
  };
})();
