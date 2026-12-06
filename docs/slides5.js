/* Widgets for slides 29-33: lessons, roadmap, live-demo checklist, Q&A and the thank-you slide. */
(function () {
  'use strict';
  const { $, $$, esc, fmt, h } = V;
  const S = (window.S = window.S || {});
  S.enter = S.enter || {};
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ini = (n) => (String(n).trim().split(/\s+/).slice(0, 2).map((w) => (w[0] || '')).join('').toUpperCase() || '?');

  /* ---------------------------------------------------------------- 29 lessons: flip cards */
  S.lessons = () => {
    const L = [
      ['Keys must not change', 'The same job keeps the same key.', 'Python’s hash() changes on every run. We use an MD5 of the cleaned text instead, so the same company or skill gets the same key after every rebuild.', ['See the gold step', 's-gold']],
      ['Rebuild, then replace', 'Clear gold, reload, in one transaction.', 'MERGE never deletes. A job removed as a duplicate would stay in SQL Server for ever, so each load clears gold and reloads it. An empty gold never wipes the warehouse.', ['See the load', 's-merge']],
      ['Be a polite visitor', 'One honest identity, no workarounds.', 'One fixed user agent, a longer wait after every 503, Retry-After obeyed. A 403 or a bot check stops that site: we never work around it.', ['See polite scraping', 's-polite']],
      ['Fail in seconds', 'Check the services before you scrape.', 'update.cmd checks that MinIO and SQL Server answer before it scrapes. If not, nothing starts and it says how to fix it. Ctrl+C keeps what was collected.', ['See the commands', 's-commands']],
      ['Say when a date is a guess', 'Ads say “3 days ago”, not a date.', 'We convert relative dates from the day we scraped, and month-only dates are flagged approximate. The report has a Date Precision column.', ['Play with the rules', 's-rules']],
      ['Measure every rule', '“Other” fell from 18.2% to 2.1%.', 'After we improved the classification rules, “Other” dropped from 18.2% to 2.1%. Silver prints that percentage on every run, so a regression shows at once.', ['See the impact', 's-impact']],
      ['Never ship a secret', 'The zip refuses to carry a key.', 'Keys live only in .env. share.cmd searches every file for those values and will not write the zip if one is found.', ['Try the zip', 's-share']],
      ['Keep the report as text', 'Pages and visuals come from code.', 'A PBIP project is plain files, so 13 Python builders generate its 12 pages and 371 visuals, and we can rebuild and check it after any change.', ['See the files', 's-pbip']],
    ];
    const grid = $('#lsGrid');
    L.forEach((c, i) => {
      const f = h('<div class="flip" role="button" tabindex="0" aria-pressed="false"><div class="in"><div class="f"><span class="mono gold" style="font-size:22px">0' + (i + 1) + '</span><h4>' + esc(c[0]) + '</h4><p class="small" style="font-size:22px">' + esc(c[1]) + '</p><span class="tap">Tap to flip</span></div><div class="b"><div class="label" style="color:var(--gold)">' + esc(c[0]) + '</div><p style="font-size:20px;line-height:1.4;color:var(--ink)">' + esc(c[2]) + '</p><button type="button" class="btn s" style="margin-top:auto;align-self:flex-start">' + esc(c[3][0]) + '</button></div></div></div>');
      const flip = () => { const on = f.classList.toggle('on'); f.setAttribute('aria-pressed', on ? 'true' : 'false'); };
      f.onclick = flip;
      f.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); flip(); } };
      $('.btn', f).onclick = (e) => { e.stopPropagation(); Deck.goId(c[3][1]); };
      grid.appendChild(f);
    });
  };

  /* ---------------------------------------------------------------- 30 roadmap: now / next / later */
  S.roadmap = () => {
    const COLS = [
      ['Works today', 'teal', 'built', [
        ['A nightly schedule', 'Airflow runs job_market_daily at 03:00. update.cmd does the same by hand.'],
        ['Four sources, one shape', 'Wuzzuf, Jooble, Forasna and Bayt end up as the same record, with duplicates merged.'],
        ['A report that explains itself', '12 pages, 371 visuals and 85 measures, all generated from text files.'],
        ['Tests and safe sharing', '184 test cases, and a zip that refuses to carry a secret.'],
      ]],
      ['Next', 'gold', 'idea', [
        ['Browser scrapers inside Airflow', 'Build an Airflow image that includes Google Chrome, so the Wuzzuf scraper can join the daily run. Today the switch keeps it off.'],
        ['Say more about seniority', 'About 70% of postings (4,916 of 7,010) never state a level. Better rules could shrink that, as long as a guess stays labelled as a guess.'],
        ['Refresh without a click', 'Publish the report so it refreshes by itself after the 03:00 load, instead of pressing Home > Refresh.'],
      ]],
      ['Later', 'violet', 'idea', [
        ['More sources', 'A dubizzle parser already exists in the code but is not a default source. Other sites could follow the same record shape.'],
        ['Salaries, where a site shows them', 'Add a salary range only when a source publishes one, and leave it empty otherwise.'],
        ['Alerts when a site breaks', 'Tell the team when a scraper returns nothing or gets blocked, instead of finding out later in the data.'],
      ]],
    ];
    const grid = $('#rdGrid');
    COLS.forEach((c) => {
      const col = h('<div class="rcol"><div class="row between center"><h4>' + c[0] + '</h4><span class="chip s ' + c[1] + '">' + c[2] + '</span></div></div>');
      c[3].forEach((it, k) => {
        const el = h('<div class="ritem" role="button" tabindex="0"><b>' + esc(it[0]) + '</b><p>' + esc(it[1]) + '</p></div>');
        const tog = () => { const was = el.classList.contains('on'); $$('.ritem', grid).forEach((x) => x.classList.remove('on')); if (!was) el.classList.add('on'); };
        el.onclick = tog;
        el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tog(); } };
        if (c[2] === 'built' && k === 0) el.classList.add('on');
        col.appendChild(el);
      });
      grid.appendChild(col);
    });
  };

  /* ---------------------------------------------------------------- 31 live-demo checklist */
  S.demo = () => {
    const PRE = [
      ['pre1', 'Docker Desktop is running', 'MinIO, the data lake, lives in a container', 's-architecture'],
      ['pre2', 'The SQL Server service is started', 'the load needs it, and update.cmd checks it first', 's-merge'],
      ['pre3', 'JobMarket.pbip is open in Power BI Desktop', 'ready for Home > Refresh', 's-model'],
      ['pre4', 'This deck is in fullscreen (F), notes on a second screen (N)', 'press G to jump to any slide', null],
    ];
    const LIVE = [
      ['live1', 'check.cmd', 'it reports what is ready and what is missing', 's-commands'],
      ['live2', 'update.cmd --skip-scrape', 'loads without scraping, so it is quick; if nothing is new it says so', 's-commands'],
      ['live3', 'Power BI: Home > Refresh', 'the Last Refresh label changes', 's-report'],
      ['live4', 'The Performance page', 'the update that just ran is the newest run', 's-perf'],
      ['live5', 'The Airflow graph of job_market_daily', 'schedule 0 3 * * *', 's-airflow'],
      ['live6', 'pytest: the dots turn green', 'the same replay is on the tests slide', 's-tests'],
    ];
    const ALL = PRE.concat(LIVE);
    let done = Deck.store.get('demo', {}) || {};
    const count = $('#dmCount');
    const els = {};
    const total = ALL.length;
    const paint = () => {
      let n = 0;
      ALL.forEach((it) => { const on = !!done[it[0]]; if (on) n++; els[it[0]].classList.toggle('on', on); els[it[0]].setAttribute('aria-checked', on ? 'true' : 'false'); });
      count.textContent = n + ' / ' + total + ' done';
    };
    const build = (list, host) => list.forEach((it) => {
      const el = h('<div class="chk" role="checkbox" tabindex="0" aria-checked="false"><span class="bx">' + CHECK + '</span><span class="tx">' + esc(it[1]) + '<small>' + esc(it[2]) + '</small></span>' + (it[3] ? '<button type="button" class="btn s go" aria-label="Open the slide for this step">→ slide</button>' : '') + '</div>');
      const tog = () => { done[it[0]] = !done[it[0]]; Deck.store.set('demo', done); paint(); };
      el.onclick = tog;
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tog(); } };
      const g = $('.go', el); if (g) g.onclick = (e) => { e.stopPropagation(); Deck.goId(it[3]); };
      els[it[0]] = el; host.appendChild(el);
    });
    build(PRE, $('#dmPre')); build(LIVE, $('#dmLive'));
    $('#dmReset').onclick = () => { done = {}; Deck.store.set('demo', done); paint(); };
    paint();
  };

  /* ---------------------------------------------------------------- 32 questions and answers */
  S.qa = () => {
    const F = Deck.data.facts || {};
    const QA = [
      ['Why four job sites?', '<p>No single site shows the whole market. In the snapshot, the 7,010 postings come from Forasna 2,803, Wuzzuf 2,190, Jooble 1,724 and Bayt 293.</p><p>The same job can sit on several sites, so duplicates are merged. When two copies match, the one from the higher-priority site stays: Wuzzuf first, then Bayt, Jooble and Forasna.</p>', ['See the sources', 's-sources']],
      ['How do you find duplicates?', '<p>Two postings match when their cleaned title and employer name are the same, even if the case or the spacing differs. The same title twice on the same site is not merged, and hidden employers never match each other.</p><p>9,984 raw records became 7,010 postings.</p>', ['See the duplicates', 's-dedupe']],
      ['Is scraping allowed?', '<p>We are not lawyers, so this is not legal advice, and each site’s terms should be checked.</p><p>What we built: one honest user agent, longer waits after errors, no workaround for a 403 or a bot check, Jooble through its API with a key, and Bayt through a paid Apify scraper.</p>', ['See polite scraping', 's-polite']],
      ['Why bronze, silver and gold?', '<p>Bronze keeps the raw files exactly as scraped. When a rule improves, silver and gold are rebuilt from the same raw data, with no need to scrape again.</p>', ['See the architecture', 's-architecture']],
      ['What if the load fails halfway?', '<p>The load is one transaction: any error means a rollback, so SQL Server keeps its old data.</p><p>And when the new fact table is empty, it skips the clear step, so the warehouse is never wiped by an empty run.</p>', ['Break the load', 's-merge']],
      ['How exact are the dates?', '<p>Ads often say “3 days ago”. We convert that from the day we scraped, and month-only dates are flagged approximate.</p><p>The report carries a Date Precision column, so a rough date stays visible as rough.</p>', ['Play with the rules', 's-rules']],
      ['Why is seniority mostly “Unspecified”?', '<p>4,916 of the 7,010 postings (70%) never state a level. We read the level from the words of the ad and do not guess, so those stay Unspecified.</p>', ['Play with the rules', 's-rules']],
      ['How does the data stay fresh?', '<p>Airflow runs job_market_daily at 03:00, or anyone runs update.cmd by hand.</p><p>Then Home > Refresh in Power BI reloads the report: its tables are in Import mode.</p>', ['See the schedule', 's-airflow']],
      ['How do you know it works?', '<p>184 test cases cover the rules, the scrapers, the load, the update flow, setup and sharing.</p><p>In the recorded run 183 passed and 1 was skipped. That test needs pyodbc, which could not load on the machine used for the recording.</p>', ['Replay the run', 's-tests']],
      ['What are the limits?', '<p>Four sources only. The weekly trend covers 16 weeks, from the week of 10 Aug to the week of 23 Nov 2026. About 70% of seniority is unspecified, and remote or outside-Egypt jobs have no map position.</p><p>Counts depend on the snapshot: the live database grows with every update.</p>', ['See the numbers', 's-numbers']],
    ];
    const list = $('#qaList'), ans = $('#qaAns');
    const btns = QA.map((q, i) => { const b = h('<button type="button">' + esc(q[0]) + '</button>'); b.onclick = () => show(i); list.appendChild(b); return b; });
    function show(i) {
      btns.forEach((b, k) => b.classList.toggle('on', k === i));
      const q = QA[i];
      ans.innerHTML = '<div class="label" style="margin-bottom:12px">Question ' + (i + 1) + ' of ' + QA.length + '</div><h3>' + esc(q[0]) + '</h3><div class="qbody">' + q[1] + '</div>'
        + '<div style="margin-top:22px"><button type="button" class="btn" id="qaGo">' + esc(q[2][0]) + '</button></div>';
      $('#qaGo', ans).onclick = () => Deck.goId(q[2][1]);
    }
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const i = btns.findIndex((b) => b.classList.contains('on')), n = (i + (e.key === 'ArrowDown' ? 1 : -1) + QA.length) % QA.length;
      e.preventDefault(); e.stopPropagation(); show(n); btns[n].focus();
    });
    show(0);
  };

  /* ---------------------------------------------------------------- 33 thank you */
  S.thanks = () => {
    const host = $('#tkTeam');
    const paint = () => {
      host.innerHTML = '';
      Deck.team.forEach((t, i) => {
        const ph = Deck.photos[i];
        host.appendChild(h('<div class="tkt"><div class="tkav">' + (ph ? '<img src="' + ph + '" alt="">' : esc(ini(t.name))) + '</div><div class="nm">' + esc(t.name) + '</div><div class="rl">' + esc(t.role) + '</div></div>'));
      });
    };
    S.enter['s-thanks'] = paint;
    paint();
  };
})();
