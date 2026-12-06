/* Widgets for slides 15-18: the warehouse load, the Power BI model, the DAX measures and the report as files. */
(function () {
  'use strict';
  const { $, $$, esc, fmt, h } = V;
  const S = (window.S = window.S || {});
  S.enter = S.enter || {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const codeBox = (host, id, o) => {
    o = o || {};
    const c = CODE[id];
    host.innerHTML = Deck.code(c.src, c.lang, o.title || c.file);
    const code = $('.code', host);
    if (o.cls) code.classList.add(o.cls);
    Deck.hot(code, o.hot === undefined ? c.hot : o.hot);
    return code;
  };
  const ICON = {
    dir: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 7h6l2 2h10v10H3z"/></svg>',
    file: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>',
  };

  /* ---------------------------------------------------------------- 15 the load: one transaction */
  S.merge = (D) => {
    const T = D.facts.tables;
    const LOAD = ['dim_date', 'dim_company', 'dim_skill', 'dim_location', 'fact_jobs', 'fact_job_skills'];
    const CLEAR = ['fact_job_skills', 'fact_jobs', 'dim_date', 'dim_company', 'dim_skill', 'dim_location'];
    const STEPS = [
      ['Read the six gold tables', 'parquet files in the MinIO gold bucket', 'm1'],
      ['Open one transaction', 'autocommit is off: nothing is final yet', 'm2'],
      ['Clear the old rows', 'children first, so no foreign key breaks', 'm3'],
      ['MERGE every table', 'dimensions first, then the facts', 'm4'],
      ['Cut long text, cast parameters', 'runs inside every MERGE', 'm5'],
      ['Commit, or roll everything back', 'all tables change together or not at all', 'm6'],
    ];
    const stepsEl = $('#mgSteps'), tilesEl = $('#mgTiles'), msg = $('#mgMsg'), state = $('#mgState'), btns = $('#mgBtns');
    const stepEls = STEPS.map((s, i) => {
      const d = h('<div class="stp" role="button" tabindex="0"><span class="no">0' + (i + 1) + '</span><div><div class="tt">' + esc(s[0]) + '</div><div class="sd">' + esc(s[1]) + '</div></div></div>');
      d.onclick = () => { tok++; showStep(i); };
      d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); d.click(); } };
      stepsEl.appendChild(d); return d;
    });
    const tiles = {};
    LOAD.forEach((t) => {
      const d = h('<div class="mgt"><div class="n">' + t + '</div><div class="v"></div><div class="s"></div></div>');
      tilesEl.appendChild(d); tiles[t] = { d, v: $('.v', d), s: $('.s', d) };
    });
    const setTile = (t, cls, val, label) => { const o = tiles[t]; o.d.className = 'mgt ' + cls; o.v.textContent = fmt(val); o.s.textContent = label; };
    const committed = () => LOAD.forEach((t) => setTile(t, 'ok', T[t], 'committed'));
    const setState = (cls, txt) => { state.className = 'chip ' + cls; state.textContent = txt; };
    const say = (html) => { msg.innerHTML = html; };
    let tok = 0;
    function showStep(i) {
      stepEls.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('done', k < i); });
      codeBox($('#mgCode'), STEPS[i][2], { cls: 'sm' });
    }
    async function run(mode) {
      const my = ++tok, live = () => my === tok;
      committed(); setState('teal', 'committed · last good snapshot');
      showStep(0); say('Reading <b>6 parquet files</b> from the gold bucket.'); await sleep(900); if (!live()) return;
      showStep(1); setState('sky', 'transaction open'); say('<span class="mono">autocommit=False</span>: every change below waits for the commit.'); await sleep(900); if (!live()) return;
      showStep(2);
      if (mode === 'empty') {
        codeBox($('#mgCode'), 'm_guard', { cls: 'sm' });
        say('<span class="w">Gold fact_jobs is empty; skipping the full refresh so SQL Server is not wiped.</span>');
        await sleep(2200); if (!live()) return;
        showStep(5); setState('teal', 'committed · nothing changed');
        say('<span class="g">Nothing was cleared</span>, so the rows that were there are still there.'); return;
      }
      say('Clear every gold table, children first, then parents.');
      for (const t of CLEAR) { setTile(t, 'cl', 0, 'cleared · not final'); await sleep(260); if (!live()) return; }
      await sleep(300); if (!live()) return;
      showStep(3); say('MERGE: update the rows that exist, insert the new ones.');
      for (let i = 0; i < LOAD.length; i++) {
        const t = LOAD[i];
        if (mode === 'fail' && t === 'fact_jobs') {
          setTile(t, 'rb', 0, 'error'); say('<span class="e">Error while merging fact_jobs</span> (simulated).'); await sleep(1500); if (!live()) return;
          showStep(5); setState('rose', 'rolled back'); LOAD.forEach((x) => setTile(x, 'rb', T[x], 'rolled back'));
          say('<span class="e">ROLLBACK</span>: the clear and the other merges are undone too. SQL Server still holds the last good snapshot.'); return;
        }
        setTile(t, 'ld', T[t], 'merged · not final');
        if (i === 1) showStep(4);
        await sleep(380); if (!live()) return;
      }
      showStep(5); committed(); setState('teal', 'committed · new snapshot');
      say('<span class="g">COMMIT</span> · “Loaded Gold layer from MinIO to SQL Server successfully.”');
    }
    [['Run the load', 'primary', 'ok'], ['Fail at fact_jobs', '', 'fail'], ['Gold is empty', '', 'empty']].forEach(([l, c, m]) => {
      const b = h('<button type="button" class="btn ' + c + '">' + l + '</button>'); b.onclick = () => run(m); btns.appendChild(b);
    });
    committed(); setState('teal', 'committed · last good snapshot'); showStep(3);
    say('Press <b>Run the load</b> to watch the transaction, or break it on purpose.');
    S.enter['s-merge'] = () => { setTimeout(() => { if (Deck.slides[Deck.cur] && Deck.slides[Deck.cur].id === 's-merge') run('ok'); }, 700); };
  };

  /* ---------------------------------------------------------------- 16 the Power BI model */
  S.model = (D) => {
    const T = D.facts.tables, host = $('#modelImg'), info = $('#modelInfo');
    V.crop(host, 'img/model_powerbi.jpg', 1600, 665, [70, 35, 1040, 650]);
    const INFO = {
      Jobs: { at: [38.1, 23.1], kind: 'Fact table', src: 'gold.fact_jobs', rows: T.fact_jobs, text: 'One row per job posting: the centre of the star. Every other table filters it.',
        vis: ['Job ID', 'Job Title', 'Field', 'Seniority', 'Job Link', 'Posted Date', 'Date Precision', 'Skills Count', 'Skills Band', 'Source', 'Segment'],
        hid: ['Employer Key', 'Location Key', 'Date Key', 'Posted At', 'Last Seen At', 'Skills Band Order', 'Is Tech', 'Seniority Order'],
        flow: 'Four relationships end here, so a filter on any table reaches Jobs and then every visual on the page.' },
      Employers: { at: [52.1, 4.4], kind: 'Dimension', src: 'gold.dim_company', rows: T.dim_company, text: 'One row per employer name. Employer Type separates named employers from hidden or missing ones, so Hiring Employers counts real names only.',
        vis: ['Employer', 'Employer Type'], hid: ['Employer Key', 'Is Confidential'], flow: 'Pick an employer and Jobs keeps only its postings.' },
      Calendar: { at: [59.3, 31.2], kind: 'Date table', src: 'built in Power Query from gold.dim_date', rows: null, text: 'One row for every day from the first to the last date, so charts have no gaps. Power Query adds Year, Month, Quarter, Week Start (Monday) and Days Ago.',
        vis: ['Date', 'Year', 'Month', 'Month Start', 'Year-Month', 'Month Label', 'Quarter', 'Week Start', 'Weekday', 'Days Ago'], hid: ['Date Key', 'Month Number', 'Weekday Number'],
        flow: 'Pick a month and only the jobs posted then remain. Jobs carries a Date Precision column, so rough dates stay visible as rough.' },
      'Job Skills': { at: [19.3, 42.8], kind: 'Bridge table · hidden', src: 'gold.fact_job_skills', rows: T.fact_job_skills, text: 'A job asks for many skills and a skill appears in many jobs, so this table holds one row per pair. The table is hidden from report authors.',
        vis: [], hid: ['Job ID', 'Skill Key'], flow: 'The only relationship that filters in both directions: choose a skill and the jobs narrow to those that ask for it.' },
      Skills: { at: [16.7, 61.3], kind: 'Dimension', src: 'gold.dim_skill', rows: T.dim_skill, text: 'One row per skill. Power Query adds a Skill Category with a keyword function, for example Databases & SQL.',
        vis: ['Skill', 'Skill Category'], hid: ['Skill Key'], flow: 'Pick a skill: Skills filters Job Skills, Job Skills filters Jobs, and the whole page narrows to jobs that ask for it.' },
      Locations: { at: [40.4, 60.0], kind: 'Dimension', src: 'gold.dim_location', rows: T.dim_location, text: 'Country, region (governorate) and district. Power Query adds an Area and the latitude and longitude of each governorate, so the map can place its bubbles.',
        vis: ['Country', 'Region', 'District', 'Area'], hid: ['Location Key', 'Latitude', 'Longitude'], flow: 'Country and Region carry map categories, so the report knows what they are. Pick a governorate and Jobs narrows to it.' },
      _Measures: { at: [61.1, 69.0], kind: 'Measures table', src: 'no data: the home of the measures', rows: null, text: D.measures.length + ' measures in 7 display folders. Implicit measures are discouraged in the model, so every number in the report is one of these named measures.',
        vis: [D.measures.length + ' measures'], hid: ['Value (placeholder)'], flow: 'No relationships: measures simply look at the model. The next slide lets you browse them.', go: ['Browse the measures', 's-dax'] },
      'Pipeline Runs': { at: [79.3, 68.5], kind: 'Log table', src: 'gold.pipeline_run_stage', rows: null, text: 'One row per stage of every update: seconds, CPU, memory, threads. It has no relationship because it describes the pipeline, not jobs. It feeds the Performance page and is empty until an update has been recorded.',
        vis: ['Run Started', 'Stage', 'Kind', 'Status', 'Seconds', 'CPU Avg %', 'CPU Peak %', 'Peak RAM MB', 'Peak Threads', 'Rows Out', 'Logical Cores', 'RAM Total MB', 'OS', 'Python'], hid: ['Run ID', 'Stage Order'], flow: 'See the Performance slide for how the numbers are collected.', go: ['Open the Performance slide', 's-perf'] },
      'Refresh Info': { at: [96.8, 70.1], kind: 'Stamp table · hidden', src: 'Power Query: DateTime.LocalNow()', rows: null, text: 'One row with the time of the last Power BI refresh. The Last Refresh Label measure reads it, so each page shows when its numbers were loaded.',
        vis: [], hid: ['Refreshed At'], flow: 'It changes on every Refresh, which is how you can tell the report really reloaded.' },
    };
    const spots = {};
    Object.keys(INFO).forEach((k, i) => {
      const o = INFO[k], b = h('<button type="button" class="hs" style="left:' + o.at[0] + '%;top:' + o.at[1] + '%" aria-label="' + esc(k) + '">' + (i + 1) + '</button>');
      b.onclick = () => show(k); host.appendChild(b); spots[k] = b;
    });
    const chips = (l, cls) => (l.length ? l.map((c) => '<span class="chip s ' + cls + '">' + esc(c) + '</span>').join('') : '<span class="small dim">none</span>');
    function show(k) {
      const o = INFO[k]; Object.keys(spots).forEach((n) => spots[n].classList.toggle('on', n === k));
      info.innerHTML = '<div class="label">' + o.kind + '</div><div class="num" style="font-size:60px;line-height:1.05;margin:8px 0 2px">' + esc(k) + '</div>'
        + '<div class="mono gold" style="font-size:19px">' + esc(o.src) + (o.rows ? ' · ' + fmt(o.rows) + ' rows in the snapshot' : '') + '</div>'
        + '<p style="font-size:22px;line-height:1.42;color:var(--ink);margin:12px 0 14px">' + esc(o.text) + '</p>'
        + '<div class="label" style="margin-bottom:8px">Visible to report authors</div><div class="chipwrap">' + chips(o.vis, 'teal') + '</div>'
        + '<div class="label" style="margin:14px 0 8px">Hidden</div><div class="chipwrap">' + chips(o.hid, 'hid') + '</div>'
        + '<div class="label" style="margin:14px 0 6px">What a click here does</div><p class="small" style="font-size:21px">' + esc(o.flow) + '</p>'
        + (o.go ? '<button type="button" class="btn" id="mdGo" style="margin-top:12px">' + esc(o.go[0]) + '</button>' : '');
      const g = $('#mdGo', info); if (g) g.onclick = () => Deck.goId(o.go[1]);
    }
    show('Jobs');
    $('#modelRels').innerHTML = ['one Employer · many Jobs', 'one Location · many Jobs', 'one Day · many Jobs', 'one Skill · many Job Skills'].map((t) => '<span class="chip">' + t + '</span>').join('')
      + '<span class="chip gold">one Job · many Job Skills · both ways</span>';
  };

  /* ---------------------------------------------------------------- 17 the DAX measures */
  S.dax = (D) => {
    const M = D.measures, by = {}, usedBy = {};
    M.forEach((m) => { by[m.name] = m; });
    M.forEach((m) => m.uses.forEach((u) => { (usedBy[u] = usedBy[u] || []).push(m.name); }));
    const folders = ['All'].concat(Array.from(new Set(M.map((m) => m.folder))).sort());
    let folder = '1 Volume', cur = 'Total Jobs', q = '';
    const fEl = $('#dxF'), list = $('#dxList'), det = $('#dxDetail'), inp = $('#dxQ');
    const nDoc = M.filter((m) => m.desc).length, top = usedBy['Total Jobs'] ? usedBy['Total Jobs'].length : 0;
    $('#dxStats').innerHTML = [[M.length, 'measures'], [folders.length - 1, 'display folders'], [nDoc, 'with a description'], [top, 'use Total Jobs']].map(([v, l]) => '<div><div class="v">' + v + '</div><div class="l">' + l + '</div></div>').join('');
    folders.forEach((f) => {
      const n = f === 'All' ? M.length : M.filter((m) => m.folder === f).length;
      const b = h('<button type="button">' + esc(f.replace(/^\d /, '')) + ' <span class="mono dim" style="font-size:.8em">' + n + '</span></button>'); b.dataset.f = f;
      b.onclick = () => { folder = f; q = ''; inp.value = ''; paint(); }; fEl.appendChild(b);
    });
    function paint() {
      $$('button', fEl).forEach((b) => b.classList.toggle('on', b.dataset.f === folder));
      const low = q.toLowerCase();
      const rows = M.filter((m) => (folder === 'All' || m.folder === folder) && (!low || (m.name + ' ' + m.desc + ' ' + m.dax).toLowerCase().includes(low)));
      list.innerHTML = '';
      rows.forEach((m) => { const b = h('<button type="button" class="dxb' + (m.name === cur ? ' on' : '') + '" title="' + esc(m.name) + '">' + esc(m.name) + '</button>'); b.onclick = () => { cur = m.name; paint(); }; list.appendChild(b); });
      if (!rows.length) list.innerHTML = '<div class="small dim" style="padding:10px">No measure matches “' + esc(q) + '”.</div>';
      show();
    }
    const pick = (n) => { cur = n; folder = by[n].folder; q = ''; inp.value = ''; paint(); };
    function show() {
      const m = by[cur]; if (!m) return;
      const used = usedBy[m.name] || [];
      det.innerHTML = '<div class="label">' + esc(m.folder.replace(/^\d /, '')) + ' · format ' + esc(m.fmt || 'text') + '</div><div class="num" style="font-size:58px;line-height:1.05;margin:6px 0 4px">' + esc(m.name) + '</div>'
        + '<p class="small" style="font-size:22px;min-height:32px;margin-bottom:12px">' + (m.desc ? esc(m.desc) : '<span class="dim">The project file has no description for this measure.</span>') + '</p>'
        + '<div id="dxCode"></div>'
        + '<div class="label" style="margin:16px 0 8px">Calls</div><div class="exs sm" id="dxUses"></div>'
        + '<div class="label" style="margin:14px 0 8px">Used by ' + used.length + '</div><div class="exs sm" id="dxBy"></div>';
      $('#dxCode', det).innerHTML = Deck.code(m.dax, 'dax', '_Measures.tmdl · ' + m.name);
      $('#dxCode .code', det).classList.add('sm');
      const fill = (host, names, none) => {
        if (!names.length) { host.innerHTML = '<span class="small dim">' + none + '</span>'; return; }
        names.slice(0, 9).forEach((n) => { const b = h('<button type="button">' + esc(n) + '</button>'); b.onclick = () => pick(n); host.appendChild(b); });
        if (names.length > 9) host.appendChild(h('<span class="small dim" style="align-self:center">+' + (names.length - 9) + ' more</span>'));
      };
      fill($('#dxUses', det), m.uses, 'no other measure: it reads the model directly');
      fill($('#dxBy', det), used, 'no other measure');
    }
    inp.oninput = () => { q = inp.value.trim(); if (q) folder = 'All'; paint(); };
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    paint();
  };

  /* ---------------------------------------------------------------- 18 the report as files */
  S.pbip = (D) => {
    const P = D.pbip, F = P.files;
    const R = 'JobMarket.Report/', M = 'JobMarket.SemanticModel/definition/';
    const ROWS = [
      { d: 0, k: 'f', n: 'JobMarket.pbip', f: 'JobMarket.pbip', lang: 'json', note: 'The file you double-click in Power BI Desktop. It only points to the report folder.' },
      { d: 0, k: 'd', n: 'JobMarket.Report/', b: 'the report' },
      { d: 1, k: 'f', n: 'definition.pbir', f: R + 'definition.pbir', lang: 'json', note: 'Connects the report to its model by a relative path, so the two folders move together.' },
      { d: 1, k: 'd', n: 'definition/' },
      { d: 2, k: 'f', n: 'report.json', f: R + 'definition/report.json', lang: 'json', note: 'Report-wide settings. It names the base theme and our own theme, JobMarketLuxe.' },
      { d: 2, k: 'f', n: 'version.json', f: R + 'definition/version.json', lang: 'json', note: 'The format version of the report definition.' },
      { d: 2, k: 'd', n: 'pages/', b: P.order.length + ' pages · ' + P.visuals_total + ' visuals' },
      { d: 3, k: 'f', n: 'pages.json', f: R + 'definition/pages/pages.json', lang: 'json', note: 'The order of the ' + P.order.length + ' pages. Page folders have generated ids, not names.' },
      { d: 3, k: 'f', n: 'page.json · Home', f: R + 'definition/pages/' + P.home + '/page.json', lang: 'json', note: 'One page: its name, size (1280 × 720) and how it fits the window.' },
      { d: 3, k: 'f', n: 'visual.json · one card', f: P.visual, lang: 'json', note: 'One visual of the Overview page: where it sits, what type it is and which measure it shows. This page alone has ' + P.pages[P.overview].visuals + ' of these files.' },
      { d: 1, k: 'f', n: '…/RegisteredResources/JobMarketLuxe.json', f: R + 'StaticResources/RegisteredResources/JobMarketLuxe.json', lang: 'json', note: 'The theme: data colours, text styles and the dark background. ' + P.resources + ' files live in this folder: the theme, logos and backgrounds.' },
      { d: 0, k: 'd', n: 'JobMarket.SemanticModel/', b: 'the model' },
      { d: 1, k: 'f', n: 'definition.pbism', f: 'JobMarket.SemanticModel/definition.pbism', lang: 'json', note: 'Marks the folder as a semantic model and gives the format version.' },
      { d: 1, k: 'd', n: 'definition/' },
      { d: 2, k: 'f', n: 'model.tmdl', f: M + 'model.tmdl', lang: 'tmdl', note: 'Model settings and the list of tables. Implicit measures are discouraged on purpose.' },
      { d: 2, k: 'f', n: 'expressions.tmdl', f: M + 'expressions.tmdl', lang: 'tmdl', note: 'Two parameters, ServerName and DatabaseName. A teammate with another server changes them here, or in Power BI, in one place.' },
      { d: 2, k: 'f', n: 'relationships.tmdl', f: M + 'relationships.tmdl', lang: 'tmdl', note: 'The five relationships. Only Job Skills to Jobs filters in both directions.' },
      { d: 2, k: 'f', n: 'tables/Jobs.tmdl', f: M + 'tables/Jobs.tmdl', lang: 'tmdl', note: 'A table: its columns (some hidden) and, further down, the Power Query that reads gold.fact_jobs in Import mode.' },
      { d: 2, k: 'f', n: 'tables/_Measures.tmdl', f: M + 'tables/_Measures.tmdl', lang: 'tmdl', note: 'The measures, each with a /// comment above it. The next-but-one slide shows them all.' },
      { d: 0, k: 'f', ic: 'dir', n: '_builder/', b: P.builder.length + ' Python scripts', raw: P.builder.join('\n'), lang: 'sh', note: 'Everything above is generated by these scripts, then checked by validate_model.py and validate_report.py.' },
    ];
    const tree = $('#pbTree'), codeHost = $('#pbCode'), note = $('#pbNote');
    const els = ROWS.map((r, i) => {
      const e = h('<div class="nd' + (r.k === 'd' ? ' dir' : '') + '" style="padding-left:' + (10 + r.d * 26) + 'px"><span class="ic">' + (r.k === 'd' || r.ic === 'dir' ? ICON.dir : ICON.file) + '</span><span>' + esc(r.n) + '</span>' + (r.b ? '<span class="sz">' + esc(r.b) + '</span>' : '') + '</div>');
      if (r.k === 'f') e.onclick = () => pick(i);
      tree.appendChild(e); return e;
    });
    function pick(i) {
      const r = ROWS[i]; els.forEach((e, k) => e.classList.toggle('sel', k === i));
      const src = r.raw || F[r.f] || '';
      codeHost.innerHTML = Deck.code(src, r.lang, r.raw ? r.n : r.f.replace('JobMarket.Report/definition/pages/', '…/pages/').replace(/\/visuals\/[^/]+\//, '/visuals/…/'));
      $('.code', codeHost).classList.add('pbc');
      note.innerHTML = '<div class="label">' + esc(r.n) + '</div><p style="font-size:22px;line-height:1.42;color:var(--ink);margin-top:6px">' + esc(r.note) + '</p>';
    }
    pick(2);
  };
})();
