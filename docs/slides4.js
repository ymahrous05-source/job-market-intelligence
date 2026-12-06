/* Widgets for slides 24-28: the four commands, the Airflow schedule, the performance log, the tests and the safe zip. */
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
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* ---------------------------------------------------------------- 24 the four commands */
  S.commands = () => {
    const list = $('#cmList'), info = $('#cmInfo'), term = $('#cmTerm');
    const Z = Deck.data.zip;
    const SRC = [['wuzzuf', 'Wuzzuf', 'Wuzzuf needs Google Chrome'], ['jooble', 'Jooble', 'Jooble needs JOOBLE_API_KEY, about 100 requests a day'], ['forasna', 'Forasna', ''], ['bayt', 'Bayt', 'Bayt is a paid Apify scraper and needs APIFY_TOKEN']];
    const DEF = ['wuzzuf', 'jooble', 'forasna'];
    const SETUP = ['Python', 'Settings (.env)', 'SQL Server ODBC driver', 'SQL Server', 'Warehouse (database JobMarketDW, schema gold)', 'MinIO (the data lake)', 'Data (data/*.json -> lake -> warehouse)', 'Power BI project'];
    const CMD = {
      setup: { file: 'setup.cmd', tag: 'Once per PC', desc: 'Installs and checks everything a new PC needs, in order. Safe to run again.', name: 'Set up a new PC', sub: 'installs and checks everything',
        flags: [['--check', 'only look, change nothing'], ['--skip-data', 'do not load data/'], ['--rebuild', 'rebuild even if nothing is new'], ['--no-docker', 'never start MinIO with Docker'], ['--no-venv', 'use the current Python, no .venv']] },
      check: { file: 'check.cmd', tag: 'Any time', desc: 'Shows what is ready and what is missing. It changes nothing; exit code 1 means something is missing.', name: 'Check the PC', sub: 'what is ready, what is missing', flags: [] },
      update: { file: 'update.cmd', tag: 'Every update', desc: 'Scrapes the sites, loads the new files and rebuilds the warehouse. Then press Refresh in Power BI.', name: 'Get fresh jobs', sub: 'scrape, load, rebuild',
        flags: [['--broad', 'whole market, not only tech (hours)'], ['--skip-scrape', 'do not scrape, only load new files'], ['--scrape-only', 'only scrape, load nothing'], ['--rebuild', 'rebuild even if nothing is new']] },
      share: { file: 'share.cmd', tag: 'To send it', desc: 'Packs the project into ONE zip that is safe to send. Your .env is never inside.', name: 'Share the project', sub: 'one zip, no secrets',
        flags: [['--no-data', 'leave data/*.json out'], ['--with-pbix', 'also include .pbix files'], ['--out', 'write the zip to a path you choose']] },
    };
    const OUT_PATH = 'D:\\temp\\jobmarket.zip';
    const EXCL = { '--skip-scrape': '--scrape-only', '--scrape-only': '--skip-scrape' };
    const st = { k: 'update', on: new Set(), src: new Set(DEF) };

    const flagList = () => {
      const c = CMD[st.k], out = [];
      if (st.k === 'update' && !st.on.has('--skip-scrape')) {
        const chosen = SRC.map((s) => s[0]).filter((k) => st.src.has(k));
        const same = chosen.length === DEF.length && DEF.every((k) => st.src.has(k));
        const plusBayt = chosen.length === 4 && st.src.has('bayt') && DEF.every((k) => st.src.has(k));
        if (!same) out.push(plusBayt ? '--with-bayt' : '--sources ' + chosen.join(','));
      }
      c.flags.forEach((f) => { if (st.on.has(f[0])) out.push(f[0] === '--out' ? '--out ' + OUT_PATH : f[0]); });
      return out;
    };
    const plan = () => {
      const f = (x) => st.on.has(x), k = st.k, L = [];
      if (k === 'setup' || k === 'check') {
        const look = k === 'check' || f('--check');
        if (look) L.push({ s: 'note', t: 'only reports: nothing is installed, written or started' });
        else L.push({ s: f('--no-venv') ? 'off' : 'on', why: '--no-venv', t: 'Create .venv and install the packages (first time only)' });
        SETUP.forEach((t) => {
          const o = { s: 'on', t };
          if (t.indexOf('Data') === 0 && f('--skip-data')) { o.s = 'off'; o.why = '--skip-data'; }
          if (t.indexOf('MinIO') === 0 && f('--no-docker')) o.t += '  · will not start Docker';
          if (t.indexOf('Data') === 0 && f('--rebuild') && !o.why) o.t += '  · rebuilds even if nothing is new';
          L.push(o);
        });
        L.push({ s: 'on', t: 'Result: what is ready, what is missing, what to do next' });
      } else if (k === 'update') {
        const so = f('--scrape-only'), ss = f('--skip-scrape');
        const sel = SRC.filter((s) => st.src.has(s[0])).map((s) => s[1]).join(', ');
        L.push({ s: so ? 'off' : 'on', why: '--scrape-only', t: 'Checking MinIO and SQL Server before scraping' });
        L.push({ s: ss ? 'off' : 'on', why: '--skip-scrape', t: 'Scrape: ' + sel + (f('--broad') ? '  · whole market, Wuzzuf takes hours' : '') });
        L.push({ s: so ? 'off' : 'on', why: '--scrape-only', t: 'Load new files into the lake (bronze)' });
        ['1/3 bronze -> silver (clean and de-duplicate)', '2/3 silver -> gold (star schema)', '3/3 gold -> SQL Server'].forEach((t) => L.push({ s: so ? 'off' : 'on', why: '--scrape-only', t }));
        L.push(so ? { s: 'on', t: 'nothing was loaded. Run update.cmd --skip-scrape to load the new files.' } : { s: 'on', t: 'Result: update finished. In Power BI press Home > Refresh.' });
        if (!so) L.push({ s: 'note', t: f('--rebuild') ? '--rebuild: the three steps run even when nothing is new' : 'the three steps run only when new files were found (--rebuild forces them)' });
        L.push({ s: 'note', t: 'Ctrl+C once: saves what was collected and carries on loading. Twice: quits.' });
      } else {
        const nd = f('--no-data'), pb = f('--with-pbix');
        L.push({ s: 'on', t: 'Packing the project for a teammate' });
        L.push({ s: 'on', t: 'Leave out: .env, .venv, caches, logs' + (pb ? '' : ', *.pbix') + (nd ? ', data/*.json' : '') });
        L.push({ s: 'on', t: 'Search every included file for the secret values of your .env' });
        L.push({ s: 'on', t: 'Write the zip: ' + (nd ? Z.files_nodata + ' files, ' + Z.zip_mb_nodata.toFixed(1) : Z.files + ' files, ' + Z.zip_mb.toFixed(1)) + ' MB' + (f('--out') ? ' -> ' + OUT_PATH : ' -> next to the project folder') });
        L.push({ s: 'note', t: 'a secret found in any file: no zip is written and the file is named' });
      }
      return L;
    };
    const paintTerm = () => {
      const c = CMD[st.k], fl = flagList();
      const line = '<span class="p">PS&gt;</span> .\\' + c.file + (fl.length ? ' ' + esc(fl.join(' ')) : '');
      const body = plan().map((l) => (l.s === 'off' ? '<span class="dm">✕ <s>' + esc(l.t) + '</s>   skipped by ' + esc(l.why) + '</span>' : l.s === 'note' ? '<span class="dm"># ' + esc(l.t) + '</span>' : '<span class="okc">›</span> ' + esc(l.t))).join('\n');
      term.innerHTML = '<button type="button" class="btn s tcopy" id="cmCopy">Copy command</button>' + line + '\n' + body;
      $('#cmCopy', term).onclick = (e) => { e.stopPropagation(); V.copy('.\\' + c.file + (fl.length ? ' ' + fl.join(' ') : ''), 'Command copied'); };
    };
    const paintInfo = () => {
      const c = CMD[st.k];
      const flags = c.flags.length ? '<div class="fgs">' + c.flags.map((f) => '<button type="button" class="fg' + (st.on.has(f[0]) ? ' on' : '') + (st.k === 'update' && st.on.has('--skip-scrape') && f[0] === '--broad' ? ' lock' : '') + '" data-f="' + f[0] + '"><span class="chip s">' + f[0] + '</span><span>' + esc(f[1]) + '</span></button>').join('') + '</div>' : '<p class="small dim" style="margin-top:12px;font-size:20px">No options: it only looks.</p>';
      const src = st.k === 'update' ? '<div class="label" style="margin:14px 0 8px">Sites to scrape' + (st.on.has('--skip-scrape') ? ' · not used with --skip-scrape' : '') + '</div><div class="row" style="gap:10px;flex-wrap:wrap" id="cmSrc' + '"></div><p class="small dim" id="cmSrcNote" style="margin-top:8px;font-size:19px;min-height:26px"></p>' : '';
      info.innerHTML = '<div class="row between" style="gap:20px;align-items:flex-start"><div><div class="mono gold" style="font-size:38px;line-height:1.1">' + c.file + '</div><p style="font-size:21px;line-height:1.35;margin-top:6px;color:var(--ink)">' + esc(c.desc) + '</p></div><span class="chip gold" style="flex:none">' + esc(c.tag) + '</span></div>' + flags + src;
      $$('.fg', info).forEach((b) => {
        b.onclick = () => {
          const f = b.dataset.f;
          if (st.on.has(f)) st.on.delete(f); else { st.on.add(f); if (EXCL[f]) st.on.delete(EXCL[f]); }
          paintInfo(); paintTerm();
        };
      });
      if (st.k === 'update') {
        const row = $('#cmSrc', info), note = $('#cmSrcNote', info);
        const off = st.on.has('--skip-scrape');
        SRC.forEach((s) => {
          const b = h('<button type="button" class="chip' + (st.src.has(s[0]) ? ' on' : '') + '" style="cursor:pointer' + (off ? ';opacity:.4' : '') + '"><span class="dot" style="background:' + (st.src.has(s[0]) ? 'var(--gold)' : 'var(--dim)') + '"></span>' + s[1] + '</button>');
          b.onclick = () => {
            if (st.src.has(s[0])) { if (st.src.size > 1) st.src.delete(s[0]); else V.toast('Keep at least one site'); } else st.src.add(s[0]);
            paintInfo(); paintTerm();
          };
          row.appendChild(b);
        });
        note.textContent = off ? '' : SRC.filter((s) => st.src.has(s[0]) && s[2]).map((s) => s[2]).join(' · ');
      }
    };
    const btns = {};
    Object.keys(CMD).forEach((k) => {
      const c = CMD[k], b = h('<button type="button" class="cmdb"><div class="cn">' + c.file + '</div><div class="cd">' + esc(c.name) + ' · ' + esc(c.sub) + '</div></button>');
      b.onclick = () => show(k); list.appendChild(b); btns[k] = b;
    });
    function show(k) { st.k = k; st.on = new Set(); Object.keys(btns).forEach((n) => btns[n].classList.toggle('on', n === k)); paintInfo(); paintTerm(); }
    show('update');
  };

  /* ---------------------------------------------------------------- 25 the Airflow DAG */
  S.airflow = () => {
    const host = $('#afImg'), info = $('#afInfo');
    V.crop(host, 'img/airflow_dag.jpg', 1600, 726, [255, 355, 1270, 525]);
    const LOAD_NOTE = 'Your screenshot shows the load as four tasks. The DAG file in the shared zip folds them into one task, load_and_rebuild, that runs update_all.py --skip-scrape: the same steps, in one box.';
    const T = [
      { id: 'scrape_jooble', op: 'BashOperator', at: [31.6, 28.2], run: 'update_all.py --sources jooble --scrape-only', hot: [8], needs: 'JOOBLE_API_KEY · about 100 requests a day',
        text: 'Jooble is a JSON API, so this task needs no browser and works in the stock Airflow container. It saves the raw files and stops: nothing is loaded yet.' },
      { id: 'browser_scrapers_enabled', op: 'ShortCircuitOperator', at: [15.5, 72.4], run: 'reads the Airflow Variable job_market_browser_scrapers', hot: [11], needs: 'an Airflow Variable',
        text: 'A switch in front of the browser scrapers. When the Variable is off, everything behind it is skipped, which is why it is pink in your screenshot. The stock Airflow image has no Google Chrome, so browser scraping stays off until Chrome is added.' },
      { id: 'scrape_browser_sites', op: 'BashOperator', at: [31.6, 72.4], run: 'update_all.py --sources wuzzuf,forasna --scrape-only', hot: [10, 11], needs: 'Google Chrome (for Wuzzuf)',
        text: 'Runs only when the switch before it is on. One site failing never stops the other, and the files each site saved are kept.' },
      { id: 'ingest_bronze', op: 'BashOperator', at: [47.8, 33.5], run: 'step 1 of the load', hot: [13, 14, 15], text: 'Copies the new raw files into the MinIO bronze bucket under the day they were scraped, and replaces older copies of the same file.', note: LOAD_NOTE },
      { id: 'silver', op: 'BashOperator', at: [63.9, 33.5], run: 'bronze -> silver', hot: [13, 14, 15], text: 'Cleans the text, reads the dates, classifies field and seniority, extracts skills and removes duplicates across the sites.', note: LOAD_NOTE },
      { id: 'gold', op: 'BashOperator', at: [80.2, 33.5], run: 'silver -> gold', hot: [13, 14, 15], text: 'Builds the star schema: six tables with stable MD5 keys.', note: LOAD_NOTE },
      { id: 'load_warehouse', op: 'BashOperator', at: [96.4, 33.5], run: 'gold -> SQL Server', hot: [13, 14, 15], text: 'Loads gold into SQL Server in one transaction: every table changes together or none does.', note: LOAD_NOTE },
    ];
    const code = codeBox($('#afCode'), 'airflow', { cls: 'af' });
    const spots = T.map((o, i) => {
      const b = h('<button type="button" class="hs" style="left:' + o.at[0] + '%;top:' + o.at[1] + '%" aria-label="' + esc(o.id) + '">' + (i + 1) + '</button>');
      b.onclick = () => show(i); host.appendChild(b); return b;
    });
    const sets = ['dag_id job_market_daily', 'schedule 0 3 * * *', 'catchup off', 'one run at a time', 'retry once after 10 min'];
    function show(i) {
      const o = T[i]; spots.forEach((b, k) => b.classList.toggle('on', k === i));
      info.innerHTML = '<div class="label">' + o.op + '</div><div class="mono gold" style="font-size:36px;line-height:1.15;margin:4px 0 2px">' + esc(o.id) + '</div>'
        + '<div class="mono" style="font-size:18px;color:var(--teal)">' + esc(o.run) + '</div>'
        + '<p style="font-size:21px;line-height:1.38;color:var(--ink);margin:10px 0 0">' + esc(o.text) + '</p>'
        + (o.needs ? '<div style="margin-top:10px"><span class="chip s">needs · ' + esc(o.needs) + '</span></div>' : '')
        + (o.note ? '<p class="small dim" style="margin-top:10px;font-size:18px;line-height:1.35">' + esc(o.note) + '</p>' : '')
        + '<div class="chipwrap" style="margin-top:12px">' + sets.map((s) => '<span class="chip s gold">' + esc(s) + '</span>').join('') + '</div>';
      Deck.hot(code, o.hot);
    }
    show(0);
  };

  /* ---------------------------------------------------------------- 26 the performance log */
  S.perf = () => {
    const stages = $('#pfStages'), cols = $('#pfCols'), facts = $('#pfFacts'), drop = $('#pfDrop'), file = $('#pfFile'), pick = $('#pfPick'), clear = $('#pfClear'), note = $('#pfNote');
    const ST = [['scrape <site>', 'scrape'], ['bronze load', 'load'], ['bronze -> silver', 'transform'], ['silver -> gold', 'transform'], ['gold -> SQL Server', 'load']];
    ST.forEach((s, i) => {
      stages.appendChild(h('<div class="sb2"><span class="mono" style="font-size:19px">' + esc(s[0]) + '</span><div class="row center" style="gap:12px"><span class="chip s ' + (s[1] === 'scrape' ? 'sky' : s[1] === 'load' ? 'teal' : 'violet') + '" style="flex:none">' + s[1] + '</span><span class="t" style="flex:1">' + (i === 0 ? '<span class="small dim" style="position:absolute;left:12px;top:0;line-height:28px;font-size:16px">waiting for the first recorded update</span>' : '') + '</span></div></div>'));
    });
    ['Run ID', 'Run Started', 'Stage Order', 'Stage', 'Kind', 'Status', 'Seconds', 'CPU Avg %', 'CPU Peak %', 'Peak RAM MB', 'Peak Threads', 'Rows Out', 'Logical Cores', 'RAM Total MB', 'OS', 'Python'].forEach((c) => cols.appendChild(h('<span class="chip s">' + esc(c) + '</span>')));
    facts.innerHTML = '<div class="li">If SQL Server is down, the log is skipped and the update still finishes.</div><div class="li">psutil is optional: without it a stage keeps its seconds but not CPU and memory.</div>';
    const get = () => Deck.store.get('perfshot', null) || S.perfMem || null;
    function paint() {
      const url = get();
      drop.classList.toggle('has', !!url);
      drop.innerHTML = url ? '<img src="' + url + '" alt="Your screenshot of the Performance page">'
        : '<div><div style="font-family:var(--serif);font-size:54px;color:var(--ink);line-height:1.05">Drop your screenshot</div><p style="font-size:22px;line-height:1.4;margin-top:12px">After your first update and a Refresh,<br>screenshot the Performance page<br>and drop it here.</p></div>';
      clear.style.display = url ? '' : 'none';
      note.textContent = url ? 'Kept in this browser. It also appears in the report gallery, on the Performance page.' : 'Stays in this browser only; nothing is uploaded anywhere.';
    }
    function take(f) {
      if (!f || !/^image\//.test(f.type)) { V.toast('Choose an image file'); return; }
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, 1600 / im.width), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          const url = cv.toDataURL('image/jpeg', 0.82);
          S.perfMem = url; Deck.store.set('perfshot', url);
          V.toast(Deck.store.get('perfshot', null) === url ? 'Saved in this browser' : 'Too big to keep after a reload; it stays for this session');
          paint();
        };
        im.onerror = () => V.toast('That file could not be read as an image');
        im.src = r.result;
      };
      r.readAsDataURL(f);
    }
    drop.onclick = () => file.click();
    drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); file.click(); } };
    pick.onclick = () => file.click();
    file.onchange = () => { take(file.files[0]); file.value = ''; };
    ['dragenter', 'dragover'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => take(e.dataTransfer && e.dataTransfer.files[0]));
    clear.onclick = () => { S.perfMem = null; Deck.store.set('perfshot', null); paint(); };
    paint();
  };

  /* ---------------------------------------------------------------- 27 the tests */
  S.tests = (D) => {
    const T = D.tests, R = D.testrun, C = D.testcode;
    const COL = ['#E3B341', '#60A5FA', '#FB923C', '#2DD4BF', '#8B7CF6', '#F472B6'];
    const groups = $('#tsGroups'), dots = $('#tsDots'), live = $('#tsLive'), det = $('#tsDetail'), play = $('#tsPlay');
    const funcs = T.groups.reduce((a, g) => a + g.tests.length, 0);
    $('#tsStats').innerHTML = [[T.total, 'collected'], [T.passed, 'passed'], [T.skipped, 'skipped'], [R.seconds.toFixed(1) + ' s', 'recorded run']].map((x) => '<div><div class="v">' + x[0] + '</div><div class="l">' + x[1] + '</div></div>').join('');
    let sel = 0;
    const tiles = T.groups.map((g, i) => {
      const b = h('<button type="button" class="tbox"><div class="v" style="color:' + COL[i] + '">' + g.n + '</div><div class="l">' + esc(g.label) + '</div></button>');
      b.onclick = () => pick(i); groups.appendChild(b); return b;
    });
    const cases = R.cases;
    const dotEls = cases.map((c, i) => {
      const d = h('<i class="dt" title="' + esc(c[1] + (c[3] ? ' [' + c[3] + ']' : '') + ' · ' + T.groups[c[0]].label) + '"></i>');
      d.onclick = () => pick(c[0]); dots.appendChild(d); return d;
    });
    const paintDot = (i, done) => {
      const c = cases[i], d = dotEls[i];
      if (!done) { d.className = 'dt'; d.style.background = ''; return; }
      d.className = 'dt ' + (c[4] === 's' ? 'sk' : 'ok'); d.style.background = c[4] === 's' ? '' : COL[c[0]];
    };
    const finalLine = () => { live.innerHTML = '<span class="okc">' + esc(R.summary) + '</span> in ' + R.seconds.toFixed(1) + ' s · recorded run on Python ' + esc(R.python) + ', pytest ' + esc(R.pytest); };
    const final = () => { cases.forEach((c, i) => paintDot(i, true)); finalLine(); };
    let raf = 0, token = 0;
    function replay() {
      cancelAnimationFrame(raf); const my = ++token;
      if (Deck.reduce) { final(); return; }
      cases.forEach((c, i) => paintDot(i, false));
      const N = cases.length, dur = Math.max(2600, Math.min(R.seconds * 1000, 5000)), t0 = performance.now();
      let k = 0, pass = 0, skip = 0;
      const step = (now) => {
        if (my !== token) return;
        const upto = Math.max(1, Math.min(N, Math.floor(((now - t0) / dur) * N) + 1));
        while (k < upto) { paintDot(k, true); if (cases[k][4] === 's') skip++; else pass++; k++; }
        const c = cases[k - 1];
        live.innerHTML = '<span class="okc">' + pass + ' passed</span>' + (skip ? ' · <span class="wr">' + skip + ' skipped</span>' : '') + ' · ' + k + ' / ' + N + '  <span class="dim">' + esc(c[1].slice(0, 60)) + '</span>';
        if (k < N) raf = requestAnimationFrame(step); else finalLine();
      };
      raf = requestAnimationFrame(step);
    }
    function pick(i) {
      sel = i; tiles.forEach((b, k) => b.classList.toggle('on', k === i));
      dotEls.forEach((d, k) => { d.style.opacity = cases[k][0] === i ? 1 : 0.3; });
      const g = T.groups[i], e = Object.entries(C).find((x) => x[1].group === g.id);
      det.innerHTML = '<div class="label" style="color:' + COL[i] + '">' + g.n + ' test cases · ' + g.tests.length + ' test functions</div>'
        + '<h3 style="font-family:var(--serif);font-weight:400;font-size:46px;line-height:1.05">' + esc(g.label) + '</h3>'
        + '<p style="font-size:21px;line-height:1.38;color:var(--ink)">' + esc(g.desc) + '</p>'
        + '<div class="tlist tn" id="tsNames"></div>'
        + '<p class="small dim" style="font-size:17px">A test function can run with several inputs, so ' + T.total + ' cases come from ' + funcs + ' functions.</p>'
        + '<div class="label">One real test from this group</div><div id="tsCode"></div>';
      const nm = $('#tsNames', det); g.tests.forEach((n) => nm.appendChild(h('<div>' + esc(n) + '</div>')));
      if (e) { $('#tsCode', det).innerHTML = Deck.code(e[1].code, 'py', e[1].file + ' :: ' + e[0]); $('.code', det).classList.add('tc'); }
    }
    play.onclick = replay;
    S.enter['s-tests'] = replay;
    pick(0); final();
  };

  /* ---------------------------------------------------------------- 28 the safe zip */
  S.share = (D) => {
    const Z = D.zip, list = $('#zpList'), term = $('#zpTerm'), btns = $('#zpBtns'), stats = $('#zpStats');
    const st = { nd: false, pb: false, leak: false, ran: 0 };
    const DEMO = 'demo-key-12345', MASK = DEMO.slice(0, 2) + '...' + DEMO.slice(-2);
    const G = Z.groups;
    const rows = () => [
      ['Guides, the four .cmd files, requirements', G.root.n + ' files', 'in'],
      ['src/  (the Python code)', G.src.n + ' files', 'in'],
      ['powerbi/  (report and model as text)', G.powerbi.n + ' files', 'in'],
      ['airflow/ · sql/ · tests/', (G.airflow.n + G.sql.n + G.tests.n) + ' files', 'in'],
      ['data/*.json  (the scraped files)', G.data_json.n + ' files', st.nd ? 'out' : 'in', st.nd ? '--no-data' : ''],
      ['data/ingest_dates.json · .gitkeep', G.data_keep.n + ' files', 'in'],
      ['*.pbix  (Power BI binary files)', 'none here', st.pb ? 'in' : 'out', st.pb ? '' : '--with-pbix'],
      ['.env  (your keys and passwords)', 'never', 'out', 'never'],
      ['.venv/ · __pycache__/ · .git/ · *.log', 'never', 'out', 'never'],
    ];
    function paintList() {
      list.innerHTML = '';
      rows().forEach((r) => {
        const cls = r[2] === 'in' ? 'in' : 'out';
        list.appendChild(h('<div class="f ' + cls + '"><span>' + (r[2] === 'in' ? '✓' : '✕') + '</span><span>' + esc(r[0]) + '</span><span class="tg">' + esc(r[1]) + '</span></div>'));
      });
      if (st.leak) list.appendChild(h('<div class="f bad"><span>!</span><span>src\\config.py  contains a key from .env</span><span class="tg">secret</span></div>'));
    }
    const files = () => (st.nd ? Z.files_nodata : Z.files), zmb = () => (st.nd ? Z.zip_mb_nodata : Z.zip_mb), raw = () => (st.nd ? Z.raw_mb_nodata : Z.raw_mb);
    function paintStats() {
      const bad = st.leak && st.ran > 0;
      stats.innerHTML = [[fmt(files()), 'files'], [raw().toFixed(1) + ' MB', 'unpacked'], [bad ? 'none' : zmb().toFixed(1) + ' MB', 'zip'], [st.leak ? '1' : '0', 'secrets inside']].map((x, i) => '<div><div class="v"' + (i === 3 && st.leak ? ' style="color:var(--red)"' : '') + '>' + x[0] + '</div><div class="l">' + x[1] + '</div></div>').join('');
    }
    const cmdLine = () => '<span class="p">PS&gt;</span> .\\share.cmd' + (st.nd ? ' --no-data' : '') + (st.pb ? ' --with-pbix' : '');
    let tok = 0;
    function idle() { tok++; term.innerHTML = cmdLine() + '\n<span class="dm"># press Run to see what it does</span>'; st.ran = 0; paintStats(); }
    async function run() {
      const my = ++tok; st.ran = 1;
      const out = [cmdLine(), '<span class="p">Packing the project for a teammate</span>'];
      if (st.leak) {
        out.push('<span class="fl">✕ the zip was NOT created: a secret from your .env was found inside files that would be shared:</span>', '  src\\config.py   (contains the value ' + MASK + ')', '<span class="wr">› Remove the secret from that file (keep it only in .env), then run this again.</span>');
      } else {
        out.push('<span class="okc">✓ ' + fmt(files()) + ' files, ' + zmb().toFixed(1) + ' MB -> ...\\wuzzuf-pipeline-share-20261205.zip</span>', '<span class="dm">not included: .env (your keys and passwords), .venv, caches, logs' + (st.nd ? ', data/*.json' : '') + '</span>');
      }
      term.innerHTML = '';
      for (let i = 0; i < out.length; i++) {
        if (my !== tok) return;
        term.innerHTML = out.slice(0, i + 1).join('\n');
        await sleep(Deck.reduce ? 0 : i === 0 ? 100 : 380);
      }
      paintStats();
    }
    const chip = (label, key) => { const b = h('<button type="button" class="chip" style="cursor:pointer">' + label + '</button>'); b.onclick = () => { st[key] = !st[key]; b.classList.toggle('on', st[key]); if (key === 'leak') b.textContent = st.leak ? 'Remove the demo key' : 'Paste a demo key into src/config.py'; paintList(); idle(); }; btns.appendChild(b); return b; };
    chip('--no-data', 'nd'); chip('--with-pbix', 'pb'); chip('Paste a demo key into src/config.py', 'leak');
    const go = h('<button type="button" class="btn primary">Run share.cmd</button>'); go.onclick = run; btns.appendChild(go);
    const SC = [['Read your secrets', 'Values in .env whose name has KEY, TOKEN, PASSWORD, PWD or SECRET, six characters or more.'], ['Search every file', 'Each file that would be zipped is searched for those exact values.'], ['Write, or refuse', 'Nothing found: the zip is written. A hit: no zip, and the file is named.']];
    $('#zpScan').innerHTML = SC.map((c, i) => '<div class="scn"><span class="mono gold">0' + (i + 1) + '</span><b>' + esc(c[0]) + '</b><p>' + esc(c[1]) + '</p></div>').join('');
    paintList(); idle();
  };
})();
