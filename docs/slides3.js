/* Widgets for slides 19-23: the report gallery, the colours, the live dashboard, the map and the skills network. */
(function () {
  'use strict';
  const { $, $$, esc, fmt, pct, h } = V;
  const S = (window.S = window.S || {});
  S.enter = S.enter || {};
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const isAr = (s) => /[؀-ۿ]/.test(s);
  const nm = (s) => (isAr(s) ? '<span class="ar">' + esc(s) + '</span>' : esc(s));
  const bar = (name, c, max, color, o) => {
    o = o || {};
    const e = h('<div class="mb' + (o.cls ? ' ' + o.cls : '') + '"><span class="n">' + nm(name) + '</span><span class="t"><i style="background:' + color + ';width:' + Math.max(c ? 2 : 0, (c / (max || 1)) * 100) + '%"></i></span><span class="c">' + fmt(c) + '</span></div>');
    return e;
  };

  /* ---------------------------------------------------------------- 19 the 12 pages */
  S.report = (D) => {
    const P = D.report;
    const IMG = { Cover: 'pg_cover', Home: 'pg_home', Overview: 'pg_overview', Trends: 'pg_trends', Roles: 'pg_roles', Employers: 'pg_employers', Geography: 'pg_geography', Skills: 'pg_skills', 'Tech Spotlight': 'pg_tech', Explorer: 'pg_explorer', 'Data & Refresh': 'pg_data' };
    const DESC = {
      Cover: 'Logos of the partners, the four job sites and the tools, with the headline. Every other page keeps small logo chips in its header.',
      Home: 'The headline numbers, the key insights, where the data comes from, and buttons to every other page.',
      Overview: 'The market on one screen: postings by field, by source and by month, and the busiest regions.',
      Trends: 'Postings over time: the last 7 and 30 days, daily postings, weekdays, monthly by source and weekly postings. The windows follow the newest posting date.',
      Roles: 'Postings by field, a field by seniority matrix, the seniority levels and the most common job titles.',
      Employers: 'The most active employers, what they hire for, how concentrated the top 15 are, and a league table.',
      Geography: 'An Egypt bubble map, the busiest governorates, postings by area and a region table.',
      Skills: 'The most requested skills, skill categories, skills per posting and a skill league table.',
      'Tech Spotlight': 'Only the tech and data fields: tech skills, roles, seniority, top tech employers, the monthly trend and the share of the whole market.',
      Explorer: 'A filterable table of every posting, with a link back to the original ad.',
      'Data & Refresh': 'Freshness and data-quality numbers, a table of the sources, how exact the dates are, the pipeline steps and how to refresh.',
      Performance: 'Time, CPU, memory and threads of every update stage. It fills after the first recorded update and a Refresh; until then it says so.',
    };
    const REAL = { Home: 'pbi_home', Explorer: 'pbi_explorer' };
    const GO = { Cover: ['See the colours', 's-design'], Overview: ['Try it live', 's-dashboard'], Geography: ['Open the map', 's-map'], Skills: ['Open the skills network', 's-skills'], 'Data & Refresh': ['See the quality numbers', 's-impact'], Performance: ['Open the Performance slide', 's-perf'] };
    const TYPE = { card: ['card', 'cards'], slicer: ['slicer', 'slicers'], textbox: ['text box', 'text boxes'], image: ['image', 'images'], pageNavigator: ['page navigator', 'page navigators'], donutChart: ['donut', 'donuts'], clusteredBarChart: ['bar chart', 'bar charts'], clusteredColumnChart: ['column chart', 'column charts'], lineClusteredColumnComboChart: ['line + column chart', 'line + column charts'], tableEx: ['table', 'tables'], treemap: ['treemap', 'treemaps'], pivotTable: ['matrix', 'matrices'], scatterChart: ['scatter chart', 'scatter charts'], areaChart: ['area chart', 'area charts'], lineChart: ['line chart', 'line charts'], columnChart: ['column chart', 'column charts'] };
    const list = $('#galList'), shot = $('#galShot'), cap = $('#galCap'), info = $('#galInfo');
    const btns = P.map((p, i) => {
      const b = h('<button type="button"><span class="n">' + String(i + 1).padStart(2, '0') + '</span>' + esc(p.name) + '</button>');
      b.onclick = () => pick(p.name); list.appendChild(b); return b;
    });
    function pick(name) {
      const i = P.findIndex((p) => p.name === name); if (i < 0) return;
      const p = P[i]; btns.forEach((b, k) => b.classList.toggle('on', k === i));
      const user = name === 'Performance' ? (Deck.store.get('perfshot', null) || S.perfMem || null) : null;
      if (REAL[name]) { shot.innerHTML = '<img src="img/' + REAL[name] + '.jpg" alt="Screenshot of the ' + esc(name) + ' page in Power BI Desktop">'; cap.textContent = 'A real screenshot from Power BI Desktop, taken on an earlier version of the report.'; }
      else if (IMG[name]) { shot.innerHTML = '<img src="img/' + IMG[name] + '.jpg" alt="Preview of the ' + esc(name) + ' page" width="1600" height="900">'; cap.textContent = 'A layout preview drawn by the project’s builder from the snapshot data. Power BI draws the real page.'; }
      else if (user) { shot.innerHTML = '<img src="' + user + '" alt="Your Performance page screenshot">'; cap.textContent = 'Your own screenshot, added on the Performance slide.'; }
      else { shot.innerHTML = '<div class="perfph"><b>Performance</b><span>This page fills after the first recorded update.<br>Add a screenshot on the Performance slide and it appears here.</span></div>'; cap.textContent = 'No preview yet: the page is empty until an update has been recorded.'; }
      const more = p.n_measures > 8 ? '<span class="small dim" style="align-self:center">+' + (p.n_measures - 8) + ' more</span>' : '';
      const types = p.types.map(([t, n]) => { const w = TYPE[t] || [t, t]; return '<span class="chip s"><b>' + n + '</b>&nbsp;' + esc(n === 1 ? w[0] : w[1]) + '</span>'; }).join('');
      const g = GO[name];
      info.innerHTML = '<div><h3>' + esc(name) + '</h3><div class="mono gold" style="font-size:20px;margin-top:8px">' + p.visuals + ' visuals · ' + p.n_measures + ' measures · ' + p.w + ' × ' + p.h + '</div></div>'
        + '<p style="font-size:23px;line-height:1.42;color:var(--ink)">' + esc(DESC[name] || '') + '</p>'
        + '<div><div class="label" style="margin-bottom:8px">What is on the page</div><div class="ms">' + types + '</div></div>'
        + '<div><div class="label" style="margin-bottom:8px">Measures it uses</div><div class="ms">' + (p.measures.length ? p.measures.slice(0, 8).map((m) => '<span class="chip s teal">' + esc(m) + '</span>').join('') + more : '<span class="small dim">none: this page shows text and images</span>') + '</div></div>'
        + (g ? '<div><button type="button" class="btn" id="galGo">' + esc(g[0]) + '</button></div>' : '');
      const gb = $('#galGo', info); if (gb) gb.onclick = () => Deck.goId(g[1]);
    }
    S.pickPage = pick;
    pick('Overview');
    S.enter['s-report'] = () => { const on = $('.on', list); if (on && on.textContent.includes('Performance')) pick('Performance'); };
  };

  /* ---------------------------------------------------------------- 20 colours and type */
  S.design = (D) => {
    const T = D.design, NAMES = ['Gold', 'Teal', 'Violet', 'Rose', 'Sky', 'Orange', 'Lime', 'Red', 'Cyan', 'Lilac', 'Yellow', 'Green'];
    const lum = (hx) => { const c = [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const sw = (host, hex, name) => {
      const light = lum(hex) > 0.5;
      const e = h('<button type="button" class="swc" style="background:' + hex + ';color:' + (light ? '#14110A' : '#F6F1E4') + '" aria-label="Copy ' + esc(name) + ' ' + hex + '"><b>' + esc(name) + '</b><span>' + hex + '</span></button>');
      e.onclick = () => V.copy(hex, 'Copied ' + hex); host.appendChild(e);
    };
    T.data.forEach((c, i) => sw($('#swData'), c.hex, NAMES[i] || c.name));
    [['Background', T.ui.background], ['Background light', T.ui.backgroundLight], ['Background neutral', T.ui.backgroundNeutral], ['Text', T.ui.foreground], ['Secondary text', T.ui.foregroundNeutralSecondary], ['Accent', T.ui.accent]].forEach(([n, c]) => sw($('#swUi'), c, n));
    const tx = T.text;
    $('#dsType').innerHTML = '<div class="label" style="margin-bottom:12px">Text styles in the theme</div>'
      + [['Callout', tx.callout, 'the big numbers'], ['Title', tx.title, 'visual titles'], ['Header', tx.header, 'table headers'], ['Label', tx.label, 'axis labels']].map(([n, o, w]) => '<div class="row between center" style="padding:8px 0;border-bottom:1px solid var(--line2)"><span style="font-size:' + Math.round(15 + o.size * 0.9) + 'px;color:' + o.color + '">' + n + ' <span class="small dim">· ' + w + '</span></span><span class="mono dim" style="font-size:17px">' + o.size + ' pt · ' + esc(o.face) + '</span></div>').join('')
      + '<div class="label" style="margin:14px 0 8px">Status colours</div><div class="row" style="gap:10px;flex-wrap:wrap">'
      + [['Good', T.ui.good], ['Neutral', T.ui.neutral], ['Bad', T.ui.bad]].map(([n, c]) => '<button type="button" class="chip" data-c="' + c + '" style="cursor:pointer"><span class="dot" style="background:' + c + '"></span>' + n + ' ' + c + '</button>').join('') + '</div>';
    $$('#dsType [data-c]').forEach((b) => { b.onclick = () => V.copy(b.dataset.c, 'Copied ' + b.dataset.c); });
    const bgs = [['aurora', 'Aurora'], ['circuit', 'Circuit'], ['gold', 'Gold'], ['multi', 'Multicolour'], ['navy', 'Navy']], pick = $('#bgPick'), bg = $('#dsBg');
    bgs.forEach(([f, n], i) => {
      const b = h('<button type="button" class="bgt' + (i === 0 ? ' on' : '') + '" style="background-image:url(img/bg_' + f + '.jpg)" aria-label="Backdrop ' + n + '"><span>' + n + '</span></button>');
      b.onclick = () => { $$('.bgt', pick).forEach((x) => x.classList.toggle('on', x === b)); bg.style.backgroundImage = 'url(img/bg_' + f + '.jpg)'; };
      pick.appendChild(b);
    });
  };

  /* ---------------------------------------------------------------- 21 the live dashboard */
  S.dashboard = (D) => {
    const MK = D.market, R = MK.rows, L = MK.lists, tech = new Set(MK.tech), total = R.length;
    const IDX = { src: 0, field: 1, region: 2, sen: 3, week: 4, emp: 5 }, KEYS = ['src', 'field', 'region', 'sen', 'week', 'emp', 'skill'];
    const sel = {}; KEYS.forEach((k) => { sel[k] = new Set(); });
    const LAB = { src: 'Source', field: 'Field', region: 'Region', sen: 'Seniority', week: 'Week', emp: 'Employer', skill: 'Skill' };
    const match = (r, skip) => {
      for (let i = 0; i < 6; i++) { const k = KEYS[i]; if (k === skip) continue; const s = sel[k]; if (s.size && !s.has(r[i])) return false; }
      if (skip !== 'skill' && sel.skill.size) { let ok = false; for (const x of r[6]) if (sel.skill.has(x)) { ok = true; break; } if (!ok) return false; }
      return true;
    };
    const countsOf = (k, all) => {
      const out = new Array(k === 'skill' ? L.skill.length : L[k].length).fill(0);
      for (const r of R) { if (!all && !match(r, k)) continue; if (k === 'skill') { for (const x of r[6]) out[x]++; } else if (r[IDX[k]] >= 0) out[r[IDX[k]]]++; }
      return out;
    };
    const base = {}; KEYS.forEach((k) => { base[k] = countsOf(k, true); });
    const order = (k, n) => base[k].map((c, i) => [c, i]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
    const dash = $('#dash');
    const kp = h('<div class="kpis"></div>'); dash.appendChild(kp);
    const kv = [['Postings', 'n'], ['Share of all', 's'], ['Tech share', 't'], ['Top field', 'f'], ['Top region', 'r']].map(([l, id]) => { const e = h('<div class="kp r"><div class="v" data-k="' + id + '"></div><div class="l">' + l + '</div></div>'); kp.appendChild(e); return $('.v', e); });
    kv[3].style.cssText = kv[4].style.cssText = 'font-size:32px;line-height:58px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    const panels = {};
    const mk = (k, title, col, row, ids, color, wide) => {
      const p = h('<div class="dp glass r2" style="grid-column:' + col + ';grid-row:' + row + '"><h5>' + title + '</h5><div class="rows"></div></div>'); dash.appendChild(p);
      const rows = $('.rows', p), list = ids.map((i) => {
        const e = bar(k === 'skill' ? L.skill[i] : L[k][i], 0, 1, color, { cls: wide ? 'w' : '' }); e.onclick = () => toggle(k, i); rows.appendChild(e);
        return { i, e, fill: $('i', e), c: $('.c', e) };
      });
      panels[k] = { list, max: Math.max.apply(null, ids.map((i) => base[k][i]), 1) };
    };
    mk('field', 'Field', '1', '2 / 4', order('field', 19), 'var(--gold)', true);
    mk('region', 'Region · top 8', '2', '2', order('region', 14).filter((i) => ['Unknown', 'Remote', 'Outside Egypt'].indexOf(L.region[i]) < 0).slice(0, 8), 'var(--teal)');
    mk('sen', 'Seniority', '2', '3', [0, 1, 2, 3, 4, 5], 'var(--violet)');
    const tr = h('<div class="dp glass r2" style="grid-column:3;grid-row:2"><h5>Postings per week</h5><svg viewBox="0 0 320 196" style="width:100%;height:calc(100% - 34px)" aria-label="Postings per week"></svg></div>'); dash.appendChild(tr);
    const svg = $('svg', tr), wk = L.week.map((w, i) => {
      const r = V.el('rect', { x: 8 + i * 19.6, width: 15, rx: 3, class: 'wk', tabindex: 0 }, svg), t = V.el('title', {}, r); r.onclick = () => toggle('week', i);
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); toggle('week', i); } });
      return { r, t, w };
    });
    V.el('text', { x: 8, y: 192, fill: '#7D86A6', 'font-size': 12, 'font-family': 'Geist Mono, monospace' }, svg).textContent = L.week[0].slice(5);
    V.el('text', { x: 312, y: 192, fill: '#7D86A6', 'font-size': 12, 'text-anchor': 'end', 'font-family': 'Geist Mono, monospace' }, svg).textContent = L.week[L.week.length - 1].slice(5);
    mk('skill', 'Top skills', '3', '3', order('skill', 7), 'var(--sky)');
    const side = h('<div class="dp glass r2" style="grid-column:4;grid-row:2 / 4"><h5>Source</h5><div class="srcpick" id="dbSrc"></div><h5 style="margin-top:20px">Top employers</h5><div class="rows"></div></div>'); dash.appendChild(side);
    const srcB = L.src.map((s, i) => { const b = h('<button type="button"><img src="img/src_' + s.toLowerCase() + '.png" alt="' + esc(s) + '"><b style="font-weight:500;font-size:20px">' + esc(cap(s)) + '</b><span></span></button>'); b.onclick = () => toggle('src', i); $('#dbSrc', side).appendChild(b); return b; });
    const erows = $('.rows', side), ids = order('emp', 8);
    const empL = ids.map((i) => { const e = bar(L.emp[i], 0, 1, 'var(--rose)', { cls: 'w' }); e.onclick = () => toggle('emp', i); erows.appendChild(e); return { i, e, fill: $('i', e), c: $('.c', e) }; });
    panels.emp = { list: empL, max: Math.max.apply(null, ids.map((i) => base.emp[i]), 1) };
    function toggle(k, i) { if (sel[k].has(i)) sel[k].delete(i); else sel[k].add(i); update(); }
    function paint(k) {
      const c = countsOf(k), p = panels[k], any = sel[k].size > 0;
      p.list.forEach((o) => { o.fill.style.width = Math.max(c[o.i] ? 2 : 0, (c[o.i] / p.max) * 100) + '%'; o.c.textContent = fmt(c[o.i]); o.e.classList.toggle('sel', sel[k].has(o.i)); o.e.classList.toggle('dim', any && !sel[k].has(o.i)); });
    }
    function update() {
      ['field', 'region', 'sen', 'skill', 'emp'].forEach(paint);
      const cw = countsOf('week'), mw = Math.max.apply(null, base.week.concat(1)), aw = sel.week.size > 0;
      wk.forEach((o, i) => { const hh = Math.max(cw[i] ? 3 : 0, (cw[i] / mw) * 160); o.r.setAttribute('y', 176 - hh); o.r.setAttribute('height', hh); o.r.setAttribute('fill', sel.week.has(i) ? '#E3B341' : '#2DD4BF'); o.r.setAttribute('opacity', aw && !sel.week.has(i) ? 0.3 : 0.9); o.t.textContent = 'Week of ' + o.w + ': ' + fmt(cw[i]); });
      const cs = countsOf('src'), as = sel.src.size > 0;
      srcB.forEach((b, i) => { $('span', b).textContent = fmt(cs[i]); b.classList.toggle('on', sel.src.has(i)); b.style.opacity = as && !sel.src.has(i) ? 0.5 : 1; });
      let n = 0, t = 0; const cf = new Array(L.field.length).fill(0), cr = new Array(L.region.length).fill(0);
      for (const r of R) { if (!match(r, null)) continue; n++; cf[r[1]]++; if (r[2] >= 0) cr[r[2]]++; if (tech.has(L.field[r[1]])) t++; }
      const top = (a) => { let b = -1; a.forEach((v, i) => { if (v > 0 && (b < 0 || v > a[b])) b = i; }); return b; };
      kv[0].textContent = fmt(n); kv[1].textContent = pct(n, total, 1); kv[2].textContent = pct(t, n, 1);
      const f = top(cf), g = top(cr); kv[3].textContent = f >= 0 ? L.field[f] : '–'; kv[4].textContent = g >= 0 ? L.region[g] : '–';
      const parts = KEYS.filter((k) => sel[k].size).map((k) => LAB[k] + ': ' + Array.from(sel[k]).slice(0, 3).map((i) => (k === 'skill' ? L.skill[i] : L[k][i])).join(', ') + (sel[k].size > 3 ? ' +' + (sel[k].size - 3) : ''));
      $('#dbFilt').textContent = parts.length ? parts.join(' · ') : 'No filter';
    }
    $('#dbClear').onclick = () => { KEYS.forEach((k) => sel[k].clear()); update(); };
    update();
  };

  /* ---------------------------------------------------------------- 22 the map */
  S.map = (D) => {
    const MK = D.market, R = MK.rows, L = MK.lists, host = $('#mapHost'), tip = $('#mapTip'), info = $('#mapInfo');
    let field = -1, src = -1, cur = 'Cairo', api = null;
    const fsel = $('#mapField'), fOrder = L.field.map((n, i) => [R.filter((r) => r[1] === i).length, i]).sort((a, b) => b[0] - a[0]);
    fsel.innerHTML = '<option value="-1">All fields</option>' + fOrder.map(([c, i]) => '<option value="' + i + '">' + esc(L.field[i]) + ' (' + fmt(c) + ')</option>').join('');
    fsel.onchange = () => { field = +fsel.value; draw(); };
    fsel.addEventListener('keydown', (e) => e.stopPropagation());
    const sEl = $('#mapSrc');
    [['All', -1]].concat(L.src.map((s, i) => [cap(s), i])).forEach(([n, i]) => { const b = h('<button type="button"' + (i === -1 ? ' class="on"' : '') + '>' + esc(n) + '</button>'); b.onclick = () => { src = i; $$('button', sEl).forEach((x) => x.classList.toggle('on', x === b)); draw(); }; sEl.appendChild(b); });
    const keep = (r) => (src < 0 || r[0] === src);
    function draw() {
      const c = {}; let shown = 0;
      for (const r of R) { if (!keep(r) || (field >= 0 && r[1] !== field)) continue; const n = L.region[r[2]]; if (n && D.egypt.coords[n]) { c[n] = (c[n] || 0) + 1; shown++; } }
      api = V.egyptMap(host, {
        geo: D.egypt, counts: c, labels: 9, labelSize: 26, rMax: 66, uid: 'm', interactive: true,
        onHover: (d) => { const it = api.items[d.n]; tip.innerHTML = '<b>' + esc(d.n) + '</b><span class="mono">' + fmt(d.c) + ' postings · ' + pct(d.c, shown, 1) + '</span>'; tip.style.left = Math.min(host.offsetWidth - 230, (it.cx / V.mapSize.w) * host.offsetWidth + 24) + 'px'; tip.style.top = Math.max(0, (it.cy / V.mapSize.h) * host.offsetHeight - 30) + 'px'; tip.style.opacity = 1; },
        onLeave: () => { tip.style.opacity = 0; }, onSelect: (d) => { cur = d.n; show(c, shown); },
      });
      host.appendChild(tip);
      if (!api.items[cur]) cur = api.list.length ? api.list[0].n : null;
      if (cur) api.select(cur); show(c, shown);
    }
    function show(c, shown) {
      if (!cur) { info.innerHTML = '<p class="small dim">No postings with these filters.</p>'; return; }
      const f = new Array(L.field.length).fill(0), s = new Map();
      for (const r of R) { if (!keep(r) || L.region[r[2]] !== cur) continue; f[r[1]]++; for (const x of r[6]) s.set(x, (s.get(x) || 0) + 1); }
      const tf = f.map((v, i) => [v, i]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 4), ts = Array.from(s.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const rank = api.list.findIndex((d) => d.n === cur) + 1;
      info.innerHTML = '<div class="label">Governorate</div><div class="num" style="font-size:56px;line-height:1.05;margin:6px 0 2px">' + esc(cur) + '</div>'
        + '<div class="mono gold" style="font-size:20px">' + fmt(c[cur] || 0) + ' postings · ' + pct(c[cur] || 0, shown, 1) + ' of the map · rank ' + rank + ' of ' + api.list.length + '</div>'
        + '<div class="label" style="margin:16px 0 8px">Top fields here</div><div id="mfRows"></div><div class="label" style="margin:14px 0 8px">Top skills here</div><div id="msRows"></div>';
      tf.forEach(([v, i]) => $('#mfRows', info).appendChild(bar(L.field[i], v, tf[0][0], 'var(--gold)', { cls: 'w' })));
      if (!ts.length) $('#msRows', info).innerHTML = '<span class="small dim">no skills listed for these postings</span>';
      ts.forEach(([i, v]) => $('#msRows', info).appendChild(bar(L.skill[i], v, ts[0][1], 'var(--sky)', { cls: 'w' })));
    }
    draw();
  };

  /* ---------------------------------------------------------------- 23 the skills network */
  S.skills = (D) => {
    const G = D.skills_graph, N = G.nodes, E = G.edges, host = $('#netHost'), info = $('#netInfo'), leg = $('#netLegend');
    const W = 1040, H = 740, pad = 74;
    const COL = { 'Programming & Software': '#E3B341', 'Cloud & DevOps': '#60A5FA', 'Business & Operations': '#FB923C', 'Sales, Marketing & Customer': '#F472B6', 'Data, AI & BI': '#2DD4BF', 'Engineering & Technical': '#A3E635', 'Databases & SQL': '#8B7CF6', 'Soft Skills': '#22D3EE', 'IT & Infrastructure': '#F87171', 'Design & Media': '#C084FC' };
    const xs = N.map((n) => n.x), ys = N.map((n) => n.y), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    const maxN = Math.max.apply(null, N.map((n) => n.n)), maxW = Math.max.apply(null, E.map((e) => e[2]));
    N.forEach((n) => { n.px = pad + ((n.x - x0) / (x1 - x0)) * (W - 2 * pad); n.py = pad + ((n.y - y0) / (y1 - y0)) * (H - 2 * pad); n.r = 7 + 22 * Math.sqrt(n.n / maxN); n.ox = n.px; n.oy = n.py; });
    for (let it = 0; it < 160; it++) {
      for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) {
        const A = N[a], B = N[b]; let dx = B.px - A.px, dy = B.py - A.py, d = Math.sqrt(dx * dx + dy * dy) || 0.01; const min = A.r + B.r + 14;
        if (d < min) { const m = ((min - d) / 2) * 0.6; dx /= d; dy /= d; A.px -= dx * m; A.py -= dy * m; B.px += dx * m; B.py += dy * m; }
      }
      N.forEach((n) => { n.px += (n.ox - n.px) * 0.015; n.py += (n.oy - n.py) * 0.015; n.px = Math.max(pad * 0.6, Math.min(W - pad * 0.6, n.px)); n.py = Math.max(pad * 0.6, Math.min(H - pad * 0.6, n.py)); });
    }
    const nb = N.map(() => []); E.forEach(([a, b, w]) => { nb[a].push([b, w]); nb[b].push([a, w]); }); nb.forEach((l) => l.sort((p, q) => q[1] - p[1]));
    const svg = V.el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Network of skills that appear together in postings' }, host);
    const eg = V.el('g', {}, svg), lines = E.map(([a, b, w]) => V.el('line', { x1: N[a].px, y1: N[a].py, x2: N[b].px, y2: N[b].py, stroke: '#F4D27A', 'stroke-linecap': 'round', 'stroke-opacity': 0.06 + 0.4 * (w / maxW), 'stroke-width': 0.6 + 4.2 * (w / maxW) }, eg));
    const ng = V.el('g', {}, svg), tg = V.el('g', { style: 'pointer-events:none' }, svg), top = N.map((n, i) => [n.n, i]).sort((a, b) => b[0] - a[0])  .slice(0, 15).map((x) => x[1]), topSet = new Set(top);
    const nodes = N.map((n, i) => {
      const g = V.el('g', { tabindex: 0, style: 'cursor:pointer', 'data-i': i }, ng);
      V.el('circle', { cx: n.px, cy: n.py, r: n.r, fill: COL[n.cat] || '#AEB4CB', 'fill-opacity': 0.82, stroke: '#070B1A', 'stroke-width': 2 }, g);
      const t = V.el('text', { x: n.px, y: n.py + n.r + 17, 'text-anchor': 'middle', fill: '#F6F1E4', 'font-size': 15, 'font-family': 'Geist, sans-serif', 'paint-order': 'stroke', stroke: '#070B1A', 'stroke-width': 4, style: 'pointer-events:none' }, tg);
      t.textContent = n.name;
      g.addEventListener('mouseenter', () => { hov = i; paint(); }); g.addEventListener('mouseleave', () => { hov = -1; paint(); });
      g.addEventListener('click', (e) => { e.stopPropagation(); selN = selN === i ? -1 : i; paint(); });
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); selN = selN === i ? -1 : i; paint(); } });
      return { g, t };
    });
    svg.addEventListener('click', () => { selN = -1; cat = null; paint(); });
    let selN = -1, hov = -1, cat = null;
    const cats = Array.from(new Set(N.map((n) => n.cat)));
    const legB = cats.map((c) => { const b = h('<button type="button" class="chip s" style="cursor:pointer"><span class="dot" style="background:' + (COL[c] || '#AEB4CB') + '"></span>' + esc(c) + ' <span class="mono dim">' + N.filter((n) => n.cat === c).length + '</span></button>'); b.onclick = () => { cat = cat === c ? null : c; selN = -1; paint(); }; leg.appendChild(b); return b; });
    function paint() {
      const f = hov >= 0 ? hov : selN, near = new Set(f >= 0 ? [f].concat(nb[f].map((x) => x[0])) : []);
      nodes.forEach((o, i) => {
        const n = N[i], on = f >= 0 ? near.has(i) : cat ? n.cat === cat : true;
        o.g.style.opacity = on ? 1 : 0.14; o.t.style.display = on && (f >= 0 || topSet.has(i) || cat) ? '' : 'none';
        o.g.firstChild.setAttribute('stroke', i === selN ? '#FFFFFF' : '#070B1A'); o.g.firstChild.setAttribute('stroke-width', i === selN ? 4 : 2);
      });
      E.forEach(([a, b, w], k) => {
        const hit = f >= 0 ? a === f || b === f : cat ? N[a].cat === cat && N[b].cat === cat : true;
        lines[k].style.opacity = hit ? (f >= 0 ? 1 : cat ? 1 : 1) : 0.05; lines[k].setAttribute('stroke-opacity', (hit && f >= 0 ? 0.35 : 0.06) + 0.4 * (w / maxW));
      });
      legB.forEach((b, i) => b.classList.toggle('on', cats[i] === cat));
      show(selN >= 0 ? selN : hov);
    }
    function show(i) {
      if (i < 0) {
        const t = E.slice().sort((a, b) => b[2] - a[2]).slice(0, 6);
        info.innerHTML = '<div class="label">Strongest links</div><p class="small" style="margin:6px 0 10px">Skills that most often appear in the same posting. Click a skill to see its partners.</p><div id="nfRows"></div>';
        t.forEach(([a, b, w]) => $('#nfRows', info).appendChild(bar(N[a].name + ' + ' + N[b].name, w, t[0][2], 'var(--gold)', { cls: 'w2' })));
        return;
      }
      const n = N[i], p = nb[i].slice(0, 6);
      info.innerHTML = '<div class="label">' + esc(n.cat) + '</div><div class="num" style="font-size:54px;line-height:1.05;margin:6px 0 2px">' + esc(n.name) + '</div><div class="mono gold" style="font-size:20px">' + fmt(n.n) + ' postings · ' + nb[i].length + ' partner skills</div>'
        + '<div class="label" style="margin:16px 0 8px">Appears together with</div><div id="nfRows"></div>';
      p.forEach(([j, w]) => $('#nfRows', info).appendChild(bar(N[j].name, w, p[0][1], COL[N[j].cat] || '#AEB4CB', { cls: 'w' })));
    }
    paint();
  };
})();
