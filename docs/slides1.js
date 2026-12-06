/* Widgets for slides 1-14: the story, collecting and cleaning. Each S.<name>(data) builds one slide once, at load. */
(function () {
  'use strict';
  const { $, $$, esc, fmt, pct, h } = V;
  const S = (window.S = window.S || {});
  S.enter = S.enter || {};
  const AR = /[؀-ۿ]/;
  const codeBox = (host, id, o) => {
    o = o || {};
    const c = CODE[id];
    host.innerHTML = Deck.code(c.src, c.lang, o.title || c.file);
    const code = $('.code', host);
    if (o.cls) code.classList.add(o.cls);
    Deck.hot(code, o.hot === undefined ? c.hot : o.hot);
    return code;
  };
  const jump = (id, pageName) => { Deck.goId(id); if (pageName && S.pickPage) setTimeout(() => S.pickPage(pageName), 60); };

  /* ---------------------------------------------------------------- 1 cover */
  S.cover = (D) => {
    V.egyptMap($('#coverMap'), { geo: D.egypt, counts: D.facts.region_counts, labels: 7, pulse: true, rMax: 64, uid: 'c', seaLabels: false });
  };

  /* ---------------------------------------------------------------- 2 the question */
  S.question = () => {
    const seg = $('#personaSeg'), cards = $('#qCards'); let cur = 0;
    C.personas.forEach((p, i) => { const b = h('<button type="button">' + esc(p.label) + '</button>'); b.onclick = () => { cur = i; render(); }; seg.appendChild(b); });
    function render() {
      $$('button', seg).forEach((b, i) => b.classList.toggle('on', i === cur));
      cards.innerHTML = '';
      C.personas[cur].cards.forEach((c, i) => {
        const d = h('<div class="qcard glass pop" style="--i:' + i + '"><div class="label">Question ' + (i + 1) + '</div><h4>' + esc(c.q) + '</h4><p class="small" style="font-size:25px;color:var(--ink)">' + c.a + '</p><div class="pg">' + c.pages.map((p) => '<button type="button" class="chip gold" data-pg="' + esc(p) + '">' + esc(p) + ' &rarr;</button>').join('') + '</div></div>');
        $$('button', d).forEach((b) => { b.onclick = () => jump('s-report', b.dataset.pg); });
        cards.appendChild(d);
      });
    }
    render();
  };

  /* ---------------------------------------------------------------- 3 numbers */
  S.numbers = () => {
    const g = $('#bigNums');
    C.bigNums.forEach((n, i) => g.appendChild(h('<div class="bn glass pop" style="--i:' + i + '"><div class="v num" data-count="' + n.v + '">' + fmt(n.v) + '</div><div class="l">' + esc(n.l) + '</div><div class="d">' + esc(n.d) + '</div></div>')));
  };

  /* ---------------------------------------------------------------- 4 the team (editable, saved in this browser) */
  S.team = () => {
    const g = $('#teamGrid'), T = Deck.team, P = Deck.photos, ag = $('#agenda');
    const ini = (n) => (String(n).trim().split(/\s+/).slice(0, 2).map((w) => (w[0] || '')).join('').toUpperCase() || '?');
    /* the talk as a strip: one block per act, as wide as its slides, showing who presents it */
    const agenda = () => {
      const counts = {};
      Deck.slides.forEach((s) => { counts[s.dataset.act] = (counts[s.dataset.act] || 0) + 1; });
      ag.innerHTML = '';
      Deck.ACTS.forEach((a) => {
        const n = counts[a.id] || 0; if (!n) return;
        const first = Deck.slides.findIndex((s) => s.dataset.act === a.id);
        const b = h('<button type="button" class="ag" style="flex:' + (n + 3) + '"><span class="a1">' + n + (n === 1 ? ' slide' : ' slides') + '</span><span class="a2">' + esc(a.name) + '</span><span class="a3">' + esc(T[a.sp].name) + '</span><i></i></button>');
        b.onclick = () => Deck.go(first);
        ag.appendChild(b);
      });
    };
    S.enter['s-team'] = agenda;
    T.forEach((t, i) => {
      const c = h('<div class="tm-card glass pop" style="--i:' + i + '"><span class="no">0' + (i + 1) + '</span><div class="avatar" role="button" tabindex="0"></div><div style="min-width:0"><div class="nm" contenteditable="true" spellcheck="false" role="textbox" aria-label="Name"></div><div class="rl" contenteditable="true" spellcheck="false" role="textbox" aria-label="Role"></div><div class="sec"></div></div></div>');
      const av = $('.avatar', c), nm = $('.nm', c), rl = $('.rl', c), file = h('<input type="file" accept="image/*" hidden>');
      c.appendChild(file);
      nm.textContent = t.name; rl.textContent = t.role;
      const paint = () => { av.innerHTML = ''; av.setAttribute('aria-label', 'Add a photo for ' + t.name); if (P[i]) { const im = new Image(); im.src = P[i]; im.alt = ''; av.appendChild(im); } else av.textContent = ini(t.name); };
      paint();
      $('.sec', c).innerHTML = Deck.ACTS.filter((a) => a.sp === i).map((a) => '<span class="chip gold">' + esc(a.name) + '</span>').join('');
      const edit = (el, key) => {
        el.addEventListener('input', () => { t[key] = el.textContent.trim() || (key === 'name' ? 'Team member ' + (i + 1) : 'Role'); Deck.saveTeam(); if (key === 'name' && !P[i]) av.textContent = ini(t.name); });
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
        el.addEventListener('paste', (e) => { e.preventDefault(); try { document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); } catch (x) { } });
      };
      edit(nm, 'name'); edit(rl, 'role');
      av.onclick = () => file.click();
      av.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); file.click(); } };
      file.onchange = () => {
        const f = file.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const im = new Image();
          im.onload = () => {
            const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
            const m = Math.min(im.width, im.height);
            cv.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, s, s);
            P[i] = cv.toDataURL('image/jpeg', 0.82); Deck.saveTeam(); paint(); V.toast('Photo saved in this browser');
          };
          im.src = r.result;
        };
        r.readAsDataURL(f);
      };
      g.appendChild(c);
    });
    agenda();
  };

  /* ---------------------------------------------------------------- 5 architecture explorer */
  S.architecture = () => {
    const N = C.arch, host = $('#arch'), panel = $('#archPanel'), cv = $('#archCv');
    const W = 1712, H = 430, xs = N.map((_, i) => W * (i + 0.5) / N.length);
    const medal = { bronze: 'b', silver: 's', gold: 'g' };
    const icons = {
      src: '<div style="display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:5px;width:100%;height:100%">' + ['wuzzuf', 'jooble', 'forasna', 'bayt'].map((s) => '<img src="img/src_' + s + '.png" alt="" style="width:100%;height:100%;object-fit:contain;background:#fff;border-radius:7px;max-width:none;max-height:none">').join('') + '</div>',
      raw: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/></svg>',
      sql: '<img src="img/tech_sqlserver.png" alt="" style="width:100%;height:100%;object-fit:contain;background:#fff;max-width:none;max-height:none;border-radius:inherit">',
      pbi: '<img src="img/tech_powerbi.png" alt="" style="width:100%;height:100%;object-fit:contain;background:#fff;max-width:none;max-height:none;border-radius:inherit">',
    };
    let sel = 0, raf = null;
    const nodes = N.map((n, i) => {
      const m = medal[n.key];
      const wide = n.key === 'src' || n.key === 'sql' || n.key === 'pbi';
      const ico = m ? '<div class="medal ' + m + '" style="width:66px;height:66px;font-size:40px">' + m.toUpperCase() + '</div>' : icons[n.key];
      const sty = n.key === 'src' ? 'width:176px;padding:9px;border-radius:26px' : (n.key === 'sql' || n.key === 'pbi') ? 'width:164px;border-radius:26px;padding:0;overflow:hidden;background:#fff' : '';
      const d = h('<div class="node pop ' + (m ? 'tier ' + m : '') + '" style="left:' + (xs[i] / W * 100) + '%;top:50%;--i:' + (i + 1) + '" tabindex="0" role="button" aria-label="' + esc(n.name) + '"><div class="ico" style="' + sty + '">' + ico + '</div><div class="nm">' + esc(n.name) + '</div><div class="sb">' + esc(n.sub) + '</div></div>');
      d.onclick = () => select(i);
      d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); select(i); } };
      host.appendChild(d); return d;
    });
    function select(i) {
      sel = i; const n = N[i];
      nodes.forEach((d, k) => d.classList.toggle('sel', k === i));
      panel.innerHTML = '<div><div class="label">' + (i + 1) + ' of ' + N.length + '</div><h3 style="margin:8px 0 12px">' + esc(n.title) + '</h3><p class="small" style="font-size:24px;color:var(--ink)">' + esc(n.what) + '</p></div>' +
        '<div class="fact">' + n.bullets.map((b) => '<div class="li"><span class="gold">&#9670;</span><span>' + esc(b) + '</span></div>').join('') + '</div>' +
        '<div class="fact"><div><div class="label">Output</div><div class="mono" style="font-size:20px;color:var(--gold2);margin-top:6px;word-break:break-all">' + n.out + '</div></div><div><div class="label">Tools</div><div style="font-size:21px;color:var(--mute);margin-top:6px">' + esc(n.tech) + '</div></div><div style="margin-top:auto"><button type="button" class="btn primary" data-go="' + n.jump + '">' + esc(n.go) + ' &rarr;</button></div></div>';
      $('[data-go]', panel).onclick = () => Deck.goId(n.jump);
    }
    select(0);
    /* the acts, as brackets over the stations: who presents what */
    const GROUPS = [['collect', 0, 1], ['clean', 2, 4], ['model', 5, 5], ['show', 6, 6]];
    const brk = GROUPS.map(([id, a, b]) => {
      const pad = a === b ? 112 : 104, l = xs[a] - pad, r = xs[b] + pad;
      const el = h('<div class="brk r2" style="--i:6;left:' + (l / W * 100) + '%;width:' + ((r - l) / W * 100) + '%"><span></span></div>');
      host.appendChild(el); return [id, el];
    });
    const paintBrk = () => brk.forEach(([id, el]) => { const a = Deck.ACTS.find((x) => x.id === id); $('span', el).innerHTML = esc(a.name) + ' <i>· ' + esc(Deck.team[a.sp].name) + '</i>'; });
    paintBrk();
    /* flowing particles between the stations */
    cv.width = W * 2; cv.height = H * 2;
    const ctx = cv.getContext('2d'); ctx.scale(2, 2);
    const parts = []; for (let s = 0; s < N.length - 1; s++) for (let k = 0; k < 6; k++) parts.push({ s, t: Math.random(), v: 0.0014 + Math.random() * 0.0012, o: Math.random() * 6.28 });
    const hw = [88, 62, 62, 62, 62, 82, 82], x0f = (s) => xs[s] + hw[s] + 8, x1f = (s) => xs[s + 1] - hw[s + 1] - 8;
    let y = 175;
    const measure = () => { const n = nodes[1], ic = $('.ico', n); if (n.offsetHeight) y = n.offsetTop - n.offsetHeight / 2 + ic.offsetTop + ic.offsetHeight / 2; };
    function draw() {
      const sl = $('#s-architecture'); if (!sl || !sl.classList.contains('active')) { raf = null; return; }
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 2; ctx.setLineDash([2, 10]);
      for (let s = 0; s < N.length - 1; s++) {
        const hot = sel === s || sel === s + 1;
        ctx.strokeStyle = hot ? 'rgba(244,210,122,.6)' : 'rgba(227,179,65,.24)';
        ctx.beginPath(); ctx.moveTo(x0f(s), y); ctx.lineTo(x1f(s), y); ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const p of parts) {
        if (!Deck.reduce) { p.t += p.v; if (p.t > 1) p.t -= 1; }
        const x0 = x0f(p.s), x1 = x1f(p.s), x = x0 + (x1 - x0) * p.t, yy = y + Math.sin(p.t * 6.28 + p.o) * 7, hot = sel === p.s || sel === p.s + 1;
        ctx.beginPath(); ctx.arc(x, yy, hot ? 5 : 3.6, 0, 6.28);
        ctx.fillStyle = hot ? '#FFE9A8' : '#E3B341'; ctx.shadowColor = '#E3B341'; ctx.shadowBlur = hot ? 18 : 10; ctx.fill();
      }
      ctx.shadowBlur = 0; raf = requestAnimationFrame(draw);
    }
    S.enter['s-architecture'] = () => { paintBrk(); measure(); if (!raf) raf = requestAnimationFrame(draw); };
  };

  /* ---------------------------------------------------------------- 6 sources */
  S.sources = (D) => {
    const g = $('#srcGrid'), bar = $('#shareBar'), lg = $('#shareLegend'), total = D.facts.jobs;
    const cards = C.sources.map((s, i) => {
      const c = h('<div class="scard glass pop" style="--i:' + (i + 1) + '" tabindex="0" role="button" aria-expanded="false"><img class="tile" src="img/' + s.img + '" alt="' + esc(s.name) + '"><h4>' + esc(s.name) + '</h4><div class="cnt num" data-count="' + s.n + '">' + fmt(s.n) + '</div><div class="label" style="margin-top:-6px">jobs · ' + pct(s.n, total) + '</div><div class="how">' + esc(s.how) + '</div><div class="more">' + esc(s.more) + '</div><div class="chips">' + s.tags.map((t) => '<span class="chip">' + esc(t) + '</span>').join('') + '</div></div>');
      c.onclick = () => pick(i);
      c.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(i); } };
      g.appendChild(c); return c;
    });
    function pick(i) { cards.forEach((c, k) => { c.classList.toggle('sel', k === i); c.setAttribute('aria-expanded', k === i); }); }
    pick(0);
    C.sources.forEach((s) => {
      bar.appendChild(h('<i style="flex:' + s.n + ';background:' + s.color + ';opacity:.9" title="' + esc(s.name) + '"></i>'));
      lg.appendChild(h('<span><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + s.color + ';margin-right:8px"></span>' + esc(s.name) + ' ' + fmt(s.n) + '</span>'));
    });
  };

  /* ---------------------------------------------------------------- 7 polite scraper: the project's own back-off rule, simulated */
  S.polite = () => {
    const SC = [
      { label: 'Page loads · 200', steps: [200] },
      { label: 'Busy twice · 503', steps: [503, 503, 200] },
      { label: 'Keeps refusing · 503', steps: 'down' },
      { label: 'Retry-After 90 s · 429', steps: [{ st: 429, ra: 90 }, 200] },
      { label: 'Retry-After 10 min · 429', steps: [{ st: 429, ra: 600 }] },
      { label: 'Blocked · 403', steps: [403] },
    ];
    const CAP = 120; let base = 5, retries = 3, cur = 1;
    const seg = $('#polSeg'), tl = $('#polTl'), out = $('#polOut');
    SC.forEach((s, i) => { const b = h('<button type="button">' + esc(s.label) + '</button>'); b.onclick = () => { cur = i; run(); }; seg.appendChild(b); });
    const step = (sc, attempt) => { const x = sc.steps === 'down' ? 503 : sc.steps[Math.min(attempt, sc.steps.length - 1)]; return typeof x === 'number' ? { st: x } : x; };
    function simulate(sc) {
      const ev = []; let waited = 0;
      for (let a = 0; a <= retries; a++) {
        const s = step(sc, a);
        ev.push({ t: 'req', n: a + 1, st: s.st });
        if (s.st === 200) return { ev, ok: true, waited, tries: a };
        if (s.st !== 429 && s.st !== 503 && s.st < 500) return { ev, blocked: 'HTTP ' + s.st + ' means no. Nothing is retried, no proxy, no disguise.', waited };
        if (a === retries) return { ev, blocked: 'Still refused after ' + retries + ' retr' + (retries === 1 ? 'y' : 'ies') + ' (HTTP ' + s.st + ').', waited };
        let w = base * Math.pow(2, a) + Math.random() * base;
        if (s.ra != null) w = Math.max(w, s.ra);
        if (w > CAP) { ev.push({ t: 'wait', secs: w, bad: true }); return { ev, blocked: 'The site asked to wait ' + Math.round(w) + ' s. The limit is ' + CAP + ' s, so the reader stops.', waited }; }
        ev.push({ t: 'wait', secs: w }); waited += w;
      }
    }
    function run() {
      $$('button', seg).forEach((b, i) => b.classList.toggle('on', i === cur));
      $('#polBase').textContent = base + ' s'; $('#polRet').textContent = retries;
      const r = simulate(SC[cur]);
      $$('.ev,.wait', tl).forEach((n) => n.remove());
      const Wd = 860, reqW = 96, nReq = r.ev.filter((e) => e.t === 'req').length;
      const ws = r.ev.filter((e) => e.t === 'wait').reduce((a, e) => a + Math.min(e.secs, 600), 0);
      const k = ws > 0 ? Math.min((Wd - 20 - nReq * reqW) / ws, 26) : 0;
      let x = 10;
      r.ev.forEach((e) => {
        if (e.t === 'req') {
          const good = e.st === 200;
          tl.appendChild(h('<div class="ev ' + (good ? 'good' : 'bad') + '" style="left:' + ((x + reqW / 2) / Wd * 100) + '%;"><div class="b">' + e.n + '</div>' + (good ? '200 OK' : 'HTTP ' + e.st) + '</div>'));
          x += reqW;
        } else {
          const w = Math.max(14, Math.min(e.secs, 600) * k);
          tl.appendChild(h('<div class="wait' + (e.bad ? ' bad' : '') + '" style="left:' + (x / Wd * 100) + '%;width:' + (w / Wd * 100) + '%"><span>' + Math.round(e.secs * 10) / 10 + ' s</span></div>'));
          x += w;
        }
      });
      out.innerHTML = r.ok
        ? '<span style="color:var(--green)">Page read</span> after ' + r.tries + ' retr' + (r.tries === 1 ? 'y' : 'ies') + (r.waited ? ' and ' + (Math.round(r.waited * 10) / 10) + ' s of patient waiting.' : ', no waiting.')
        : '<span style="color:var(--orange)">Stopped cleanly.</span> ' + esc(r.blocked) + ' <span class="small" style="font-family:var(--sans);font-size:22px;color:var(--mute)">What was already saved is kept.</span>';
    }
    $('#polBaseMinus').onclick = () => { base = Math.max(1, base - 1); run(); };
    $('#polBasePlus').onclick = () => { base = Math.min(15, base + 1); run(); };
    $('#polRetMinus').onclick = () => { retries = Math.max(0, retries - 1); run(); };
    $('#polRetPlus').onclick = () => { retries = Math.min(6, retries + 1); run(); };
    $('#polRun').onclick = run;
    const rules = $('#polRules'); rules.className = 'lis'; rules.style.gap = '7px';
    ['<b>One honest name</b>: the user agent says it is a DEPI project', '<b>Pauses</b> of 4 to 8 s between pages, one request at a time', '<b>429 or 503</b>: wait, doubling each time, plus jitter', '<b>Retry-After</b> from the server is never shortened', '<b>403 or a bot check</b>: stop, never go around it', '<b>Ctrl+C</b> keeps everything saved so far'].forEach((t) => rules.appendChild(h('<div class="li"><span>' + t + '</span></div>')));
    codeBox($('#polCode'), 'polite_backoff', { cls: 'xs' });
    run();
  };

  /* ---------------------------------------------------------------- 8 one record shape */
  S.schema = (D) => {
    const MAP = {
      wuzzuf: { n: 'Wuzzuf', how: 'Selenium opens each search page, BeautifulSoup reads the cards, then every job page is opened for its skills.', rows: [['job title on the card', 'title'], ['company name', 'company'], ['location text', 'location'], ['job type', 'type'], ['link to the job page', 'link'], ['“posted 4 days ago”', 'posted_date (text, silver dates it)'], ['skills on the job page', 'skills'], ['the clock at scrape time', 'scraped_at']] },
      jooble: { n: 'Jooble', how: 'The official API answers in JSON, one keyword at a time. Skills are matched from the title and the text snippet.', rows: [['title', 'title'], ['company', 'company'], ['location', 'location (adds “, Egypt”)'], ['type', 'type'], ['link', 'link'], ['updated', 'posted_date (an ISO date)'], ['title + snippet', 'skills (the skill list)'], ['id', 'external_id'], ['the source name', 'source = “jooble”'], ['the clock at scrape time', 'scraped_at']] },
      forasna: { n: 'Forasna', how: 'Polite HTML requests. One search card already holds everything, and Arabic places and job types are translated.', rows: [['title (Arabic or English)', 'title'], ['url', 'link'], ['company', 'company'], ['location (Arabic)', 'location (English)'], ['jobType (Arabic)', 'type'], ['postedAt', 'posted_date'], ['the title', 'skills'], ['category', 'category (helps the field rules)'], ['id inside the link', 'external_id'], ['the clock at scrape time', 'scraped_at']] },
      bayt: { n: 'Bayt', how: 'An Apify actor exports the listings. The converter accepts several possible key names for each field.', rows: [['title / jobTitle', 'title'], ['url / jobUrl / link', 'link'], ['company / companyName', 'company'], ['location / city / country', 'location'], ['employmentType / jobType', 'type'], ['postedAt / datePosted', 'posted_date'], ['skills or the job text', 'skills'], ['id', 'external_id'], ['the source name', 'source = “bayt”']] },
    };
    const seg = $('#schSeg'), L = $('#schL'), R = $('#schR'), how = $('#schHow');
    const NEW = new Set(['scraped_at', 'source', 'external_id', 'category']);
    const keys = ['wuzzuf', 'jooble', 'forasna', 'bayt'];
    keys.forEach((k, i) => { const b = h('<button type="button">' + MAP[k].n + '</button>'); b.onclick = () => show(k); seg.appendChild(b); });
    function show(k) {
      $$('button', seg).forEach((b, i) => b.classList.toggle('on', keys[i] === k));
      const m = MAP[k]; how.textContent = m.how;
      L.innerHTML = m.rows.map(([a, b]) => '<div class="row2"><span class="k" style="min-width:300px;color:var(--mute)">' + esc(a) + '</span><span class="v">&rarr; ' + esc(b) + '</span></div>').join('');
      const rec = D.samples[k];
      R.innerHTML = '<div class="row2"><span class="v" style="color:var(--dim)">{</span></div>' + Object.keys(rec).map((f) => {
        const v = rec[f]; const s = typeof v === 'string' ? v : JSON.stringify(v);
        const isNew = NEW.has(f) || (f === 'source' || f === 'external_id');
        return '<div class="row2' + (isNew ? ' new' : '') + '" style="padding-left:20px"><span class="k" style="min-width:150px">' + esc(f) + '</span><span class="v' + (AR.test(s) ? ' ar' : '') + '">' + esc(s.length > 70 ? s.slice(0, 68) + '…' : s) + '</span></div>';
      }).join('') + '<div class="row2"><span class="v" style="color:var(--dim)">}</span></div>';
    }
    show('jooble');
  };

  /* ---------------------------------------------------------------- 9 bronze: the bucket explorer */
  S.bronze = (D) => {
    const files = D.bronze, tree = $('#tree'), obj = $('#obj');
    const days = [...new Set(files.map((f) => f.day))].sort();
    const kb = (b) => (b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
    const open = { b: true, w: true, s: false, g: false }; let day = days[days.length - 1], sel = null;
    const SILVER = [['jobs/jobs.parquet', D.facts.jobs, 'The clean jobs table written by silver.py.'], ['job_skills/job_skills.parquet', D.facts.job_skill_rows, 'One row per job and skill.']];
    const GOLD = Object.keys(D.facts.tables).map((t) => [t + '/' + t + '.parquet', D.facts.tables[t], 'Gold table ' + t + ', loaded to SQL Server.']);
    const row = (lvl, ic, name, extra, attrs, cls) => '<div class="nd ' + (cls || '') + '" style="padding-left:' + (10 + lvl * 26) + 'px" ' + attrs + '><span class="ic">' + ic + '</span><span>' + name + '</span>' + (extra ? '<span class="sz">' + extra + '</span>' : '') + '</div>';
    function render() {
      let s = row(0, open.b ? '&#9662;' : '&#9656;', 'bronze', files.length + ' files', 'data-t="b"');
      if (open.b) {
        s += row(1, open.w ? '&#9662;' : '&#9656;', 'wuzzuf/', '', 'data-t="w"');
        if (open.w) days.forEach((d) => {
          const fs = files.filter((f) => f.day === d);
          s += row(2, d === day ? '&#9662;' : '&#9656;', 'ingestion_date=' + d + '/', fs.length + ' files', 'data-t="d" data-d="' + d + '"');
          if (d === day) fs.forEach((f) => { s += row(3, '&#9702;', esc(f.name), kb(f.bytes), 'data-t="f" data-n="' + esc(f.name) + '"', sel && sel.f === f.name ? 'sel' : ''); });
        });
      }
      s += row(0, open.s ? '&#9662;' : '&#9656;', 'silver', '2 objects', 'data-t="s"');
      if (open.s) SILVER.forEach((o, i) => { s += row(1, '&#9702;', o[0], fmt(o[1]) + ' rows', 'data-t="so" data-i="' + i + '"', sel && sel.s === i ? 'sel' : ''); });
      s += row(0, open.g ? '&#9662;' : '&#9656;', 'gold', '6 objects', 'data-t="g"');
      if (open.g) GOLD.forEach((o, i) => { s += row(1, '&#9702;', o[0], fmt(o[1]) + ' rows', 'data-t="go" data-i="' + i + '"', sel && sel.g === i ? 'sel' : ''); });
      tree.innerHTML = s;
    }
    const stat = (v, l) => '<div><div class="v">' + v + '</div><div class="l">' + l + '</div></div>';
    function info() {
      if (sel && sel.f) {
        const f = files.find((x) => x.name === sel.f);
        obj.innerHTML = '<div class="label">Selected object</div><div class="num" style="font-size:44px;line-height:1.1;margin:8px 0 6px;word-break:break-all">' + esc(f.name) + '</div><div class="mono" style="font-size:18px;color:var(--gold2);word-break:break-all">bronze/wuzzuf/ingestion_date=' + f.day + '/' + esc(f.name) + '</div><div class="stats4">' + stat(kb(f.bytes), 'size') + stat(fmt(f.records), 'records') + stat(esc(f.source), 'source') + stat(f.day.slice(5), 'bronze day') + '</div>';
      } else if (sel) {
        const o = sel.s != null ? SILVER[sel.s] : GOLD[sel.g];
        obj.innerHTML = '<div class="label">Selected object</div><div class="num" style="font-size:44px;line-height:1.1;margin:8px 0 6px;word-break:break-all">' + esc(o[0]) + '</div><div class="mono" style="font-size:18px;color:var(--gold2)">' + (sel.s != null ? 'silver/' : 'gold/') + esc(o[0]) + '</div><p class="small" style="margin-top:14px">' + esc(o[2]) + '</p><div class="stats4">' + stat(fmt(o[1]), 'rows') + stat('Parquet', 'format') + '</div>';
      } else {
        const tot = files.reduce((a, f) => a + f.records, 0), by = files.reduce((a, f) => a + f.bytes, 0);
        obj.innerHTML = '<div class="label">The bronze bucket</div><div class="num" style="font-size:50px;line-height:1.05;margin:8px 0 8px">Files exactly as scraped</div><p class="small">Click a day to open it, then click a file. Nothing here is ever edited, so every later step can be replayed.</p><div class="stats4">' + stat(files.length, 'files') + stat(fmt(tot), 'raw records') + stat((by / 1e6).toFixed(1) + ' MB', 'total size') + stat(days.length, 'scrape days') + '</div>';
      }
    }
    tree.addEventListener('click', (e) => {
      const n = e.target.closest('.nd'); if (!n) return; const t = n.dataset.t;
      if (t === 'b') open.b = !open.b; else if (t === 'w') open.w = !open.w; else if (t === 's') open.s = !open.s; else if (t === 'g') open.g = !open.g;
      else if (t === 'd') day = n.dataset.d;
      else if (t === 'f') sel = { f: n.dataset.n }; else if (t === 'so') sel = { s: +n.dataset.i }; else if (t === 'go') sel = { g: +n.dataset.i };
      render(); info();
    });
    render(); info();
    codeBox($('#bronzeCode'), 'bronze_upload', { cls: 'sm', title: CODE.bronze_upload.file + ' · the upload' });
  };

  /* ---------------------------------------------------------------- 10 silver: seven steps */
  S.silver = (D) => {
    const F = D.facts, FU = D.funnel;
    const STEPS = [
      { t: 'Read every file', d: 'All the JSON in bronze, from every day', code: 's1', out: () => '<b>' + FU.files + ' files</b> hold <b>' + fmt(FU.raw) + '</b> raw records. A file without a scrape time gets its folder date.' },
      { t: 'One table, newest wins', d: 'The same link twice? Keep the latest scrape', code: 's2', out: () => fmt(FU.raw) + ' &rarr; <b>' + fmt(FU.byLink) + '</b> after repeated links and exact copies are dropped.' },
      { t: 'A stable job id', d: 'From the link, or source + external id', code: 's3', out: () => fmt(FU.byLink) + ' &rarr; <b>' + fmt(FU.byId) + '</b> with exactly one row per job id.' },
      { t: 'Same job on two sites', d: 'A fixed priority picks the copy to keep', code: 's4', out: () => fmt(FU.byId) + ' &rarr; <b>' + fmt(FU.final) + '</b>: ' + FU.cross + ' cross-site duplicates removed.', go: ['s-dedupe', 'Try the duplicate rule'] },
      { t: 'Clean text, level, field', d: 'Seniority and field come from rules', code: 's5', out: () => 'Field “Other” is only <b>' + (F.other_after * 100).toFixed(1) + '%</b>. Tech roles: <b>' + fmt(Math.round(F.tech_share * F.jobs)) + '</b> (' + (F.tech_share * 100).toFixed(1) + '%).', go: ['s-rules', 'Open the rules playground'] },
      { t: 'Place and date', d: '“Nasr City, Cairo, Egypt”, “13 days ago”', code: 's6', demo: true },
      { t: 'Check and save', d: 'Quality log, then two Parquet files', code: 's7', out: () => 'Writes <b>silver/jobs/jobs.parquet</b> (' + fmt(F.jobs) + ' jobs) and <b>job_skills.parquet</b> (' + fmt(F.job_skill_rows) + ' rows).' },
    ];
    const list = $('#silverSteps'), codeH = $('#silverCode'), outH = $('#silverOut'); let cur = 0;
    STEPS.forEach((s, i) => {
      const d = h('<div class="stp" tabindex="0" role="button"><span class="no">0' + (i + 1) + '</span><div><div class="tt">' + esc(s.t) + '</div><div class="sd">' + esc(s.d) + '</div></div></div>');
      d.onclick = () => pick(i); d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(i); } };
      list.appendChild(d);
    });
    function pick(i) {
      cur = i; const s = STEPS[i];
      $$('.stp', list).forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
      codeBox(codeH, s.code, { cls: 'sm' });
      if (s.demo) demo(); else {
        outH.innerHTML = '<div class="label">What this step does to the data</div><p style="font-size:27px;line-height:1.4;margin-top:10px">' + s.out() + '</p>' + (s.go ? '<button type="button" class="btn" style="margin-top:12px" id="silverGo">' + esc(s.go[1]) + ' &rarr;</button>' : '');
        const g = $('#silverGo'); if (g) g.onclick = () => Deck.goId(s.go[0]);
      }
    }
    function demo() {
      outH.innerHTML = '<div class="label">Try it: the same logic as the Python above</div><div class="row" style="gap:18px;margin-top:10px"><div class="grow"><div class="label" style="font-size:15px">posted text (scraped 28 Nov 2026, 10:55 UTC)</div><input class="inp sm" id="dmDate" value="posted 13 days ago" spellcheck="false" style="margin-top:6px"><div id="dmDateOut" class="small" style="margin-top:8px;color:var(--ink)"></div></div><div class="grow"><div class="label" style="font-size:15px">location text</div><input class="inp sm" id="dmLoc" value="Nasr City, Cairo, Egypt" spellcheck="false" style="margin-top:6px"><div id="dmLocOut" class="small" style="margin-top:8px;color:var(--ink)"></div></div></div>';
      const upd = () => {
        const r = V.parsePosted($('#dmDate').value, '2026-11-28T10:55:23+00:00');
        $('#dmDateOut').innerHTML = r.date ? '<span class="mono gold">' + r.date + '</span> · ' + (r.precision === 'day' ? 'exact day' : 'approximate (' + r.precision + ')') + '<br><span class="dim">' + esc(r.why) + '</span>' : '<span class="orange">empty</span><br><span class="dim">' + esc(r.why) + '</span>';
        const l = V.splitLoc($('#dmLoc').value);
        $('#dmLocOut').innerHTML = '<span class="mono"><span class="gold">district</span> ' + esc(l.district || '–') + '<br><span class="gold">region</span> ' + esc(l.region || '–') + ' · <span class="gold">country</span> ' + esc(l.country || '–') + '</span>';
      };
      $('#dmDate').oninput = upd; $('#dmLoc').oninput = upd; upd();
    }
    pick(0);
  };

  /* ---------------------------------------------------------------- 11 the rules playground */
  S.rules = () => {
    const inp = $('#ruleIn'), res = $('#ruleRes'), ex = $('#ruleEx'), flow = $('#ruleFlow');
    const STEPS = [['English title rules', 'English title rule'], ['Arabic title rules', 'Arabic title rule'], ['The site’s own category', 'site category'], ['Extra rules', 'extra rule'], ['Other', 'no rule matched']];
    flow.innerHTML = STEPS.map((s, i) => (i ? '<span class="ar">&rarr;</span>' : '') + '<span class="st' + (i === 4 ? ' fin' : '') + '" data-via="' + esc(s[1]) + '">' + (i + 1) + ' · ' + esc(s[0]) + '</span>').join('');
    ['Senior Data Engineer', 'Sales Executive', 'Accountant', 'HR Manager', 'Customer Service Agent', 'Site Civil Engineer', 'محلل بيانات', 'مهندس برمجيات أول', 'مدير مبيعات', 'محاسب'].forEach((t) => {
      const b = h('<button type="button" class="' + (AR.test(t) ? 'ar' : '') + '">' + esc(t) + '</button>'); b.onclick = () => { inp.value = t; update(); }; ex.appendChild(b);
    });
    const shorten = (s) => (s.length > 150 ? s.slice(0, 148) + '…' : s);
    function update() {
      const t = inp.value;
      if (!t.trim()) { $$('.st', flow).forEach((e) => e.classList.remove('on')); res.innerHTML = '<div class="box" style="grid-column:1/-1"><div class="label">Waiting for a title</div><div class="big" style="color:var(--dim)">Type, or pick an example above</div></div>'; return; }
      const f = V.classify(t), s = V.seniority(t), tech = V.R.tech.has(f.label);
      $$('.st', flow).forEach((e) => e.classList.toggle('on', e.dataset.via === f.via));
      res.innerHTML =
        '<div class="box"><div class="label">Field</div><div class="big">' + esc(f.label) + '</div><div class="why">' + esc(f.via) + (f.rule ? ' &middot; ' + esc(shorten(f.rule)) : '') + '</div></div>' +
        '<div class="box"><div class="label">Seniority</div><div class="big" style="color:' + (s.label === 'Unspecified' ? 'var(--dim)' : 'var(--gold2)') + '">' + esc(s.label) + '</div><div class="why">' + (s.rule ? 'first rule that matched &middot; ' + esc(shorten(s.rule)) : 'no level word in the title') + '</div></div>' +
        '<div class="box ' + (tech ? 'tech' : '') + '"><div class="label">Tech scope</div><div class="big">' + (tech ? 'In scope' : 'Not tech') + '</div><div class="why">' + (tech ? 'is_tech = 1 in the warehouse' : 'is_tech = 0') + '</div></div>';
    }
    inp.addEventListener('input', update);
    inp.value = 'Senior Data Engineer'; update();
  };

  /* ---------------------------------------------------------------- 12 before / after the rules */
  S.impact = (D) => {
    const F = D.facts, B = F.field_before, A = F.field_after, total = F.jobs;
    const names = Object.keys(A).filter((n) => n !== 'Other').concat(['Other']);
    const max = Math.max(...Object.values(A), ...Object.values(B));
    const host = $('#impBars'), seg = $('#impSeg'), big = $('#impOther'), note = $('#impNote'); let mode = 'after';
    const rows = names.map((n) => {
      const r = h('<div class="hbar' + (n === 'Other' ? ' oth' : '') + '" style="height:31px"><span class="n">' + esc(n) + '</span><span class="t"><i></i></span><span class="c"></span></div>');
      host.appendChild(r); return { n, r, i: $('i', r), c: $('.c', r) };
    });
    [['before', 'Earlier rules'], ['after', 'Today’s rules']].forEach(([k, l]) => { const b = h('<button type="button">' + l + '</button>'); b.onclick = () => set(k); b.dataset.k = k; seg.appendChild(b); });
    function set(m) {
      mode = m; const src = m === 'before' ? B : A;
      $$('button', seg).forEach((b) => b.classList.toggle('on', b.dataset.k === m));
      rows.forEach((o) => {
        const v = src[o.n] || 0;
        o.i.style.width = (v / max * 100) + '%';
        o.i.style.background = o.n === 'Other' ? 'linear-gradient(90deg,#A8541C,var(--orange))' : (m === 'after' && !(o.n in B)) ? 'linear-gradient(90deg,#1B8F7F,var(--teal))' : 'linear-gradient(90deg,var(--gold3),var(--gold2))';
        o.c.textContent = v ? fmt(v) + ' · ' + (v / total * 100).toFixed(1) + '%' : '–';
      });
      big.textContent = ((m === 'before' ? F.other_before : F.other_after) * 100).toFixed(1) + '%';
      note.innerHTML = m === 'before' ? 'Almost <b>1 job in 5</b> had no field. New fields in teal appear on the other side.' : 'New fields (teal) came from real words in the titles, plus the site’s own category. Seniority is still about <b>' + Math.round(F.sen_after_unspecified * 100) + '%</b> “Unspecified”: most titles simply do not say.';
    }
    S.enter['s-impact'] = () => { set('before'); setTimeout(() => set('after'), 900); };
    set('after');
  };

  /* ---------------------------------------------------------------- 13 duplicates: funnel + the real rule */
  S.dedupe = (D) => {
    const FU = D.funnel, host = $('#funnel');
    const steps = [['Raw records in ' + FU.files + ' files', FU.raw], ['After repeated links and exact copies', FU.byLink], ['One row per job id', FU.byId], ['After cross-site duplicates', FU.final]];
    const bars = steps.map(([l, v], i) => {
      const prev = i ? steps[i - 1][1] : null;
      const r = h('<div class="fr"><div class="l"><span>' + esc(l) + '</span><span><b>' + fmt(v) + '</b>' + (prev ? ' <em>&minus;' + fmt(prev - v) + '</em>' : '') + '</span></div><div class="t"><i style="width:100%"></i></div></div>');
      host.appendChild(r); return $('i', r);
    });
    host.className = 'fun';
    const grow = () => bars.forEach((b, i) => { b.style.transition = 'none'; b.style.width = '0%'; void b.offsetWidth; b.style.transition = ''; setTimeout(() => { b.style.width = (steps[i][1] / FU.raw * 100) + '%'; }, 120 + i * 180); });
    S.enter['s-dedupe'] = grow;
    bars.forEach((b, i) => { b.style.width = (steps[i][1] / FU.raw * 100) + '%'; });
    /* the playground */
    const SRC = ['wuzzuf', 'bayt', 'jooble', 'forasna'], NAME = { wuzzuf: 'Wuzzuf', bayt: 'Bayt', jooble: 'Jooble', forasna: 'Forasna' };
    const PRE = [
      ['Same job, two sites', ['wuzzuf', 'Data Analyst', 'Acme'], ['bayt', 'Data  Analyst', 'ACME']],
      ['Same site twice', ['forasna', 'Sales Executive', 'Delta Trading'], ['forasna', 'Sales Executive', 'Delta Trading']],
      ['Hidden employer', ['jooble', 'Accountant', 'Confidential'], ['wuzzuf', 'Accountant', 'Confidential']],
      ['Arabic title', ['forasna', 'محاسب', 'Delta Trading'], ['jooble', 'محاسب', 'Delta Trading']],
      ['Another company', ['wuzzuf', 'Data Analyst', 'Acme'], ['jooble', 'Data Analyst', 'Beta']],
    ];
    const pre = $('#ddPre'), cards = $('#ddCards'), verdict = $('#ddVerdict');
    const recs = [0, 1].map((i) => {
      const c = h('<div class="glass ddc"><div class="label">Record ' + 'AB'[i] + '</div><select class="inp sm" aria-label="Site">' + SRC.map((s) => '<option value="' + s + '">' + NAME[s] + '</option>').join('') + '</select><input class="inp sm" placeholder="Job title" aria-label="Job title" spellcheck="false"><input class="inp sm" placeholder="Company" aria-label="Company" spellcheck="false"></div>');
      cards.appendChild(c);
      return { c, s: $('select', c), t: $$('input', c)[0], co: $$('input', c)[1] };
    });
    function set(p) { [1, 2].forEach((k, i) => { const r = recs[i], v = p[k]; r.s.value = v[0]; r.t.value = v[1]; r.co.value = v[2]; }); calc(); }
    PRE.forEach((p, i) => { const b = h('<button type="button">' + esc(p[0]) + '</button>'); b.onclick = () => { $$('button', pre).forEach((x) => x.classList.remove('on')); b.classList.add('on'); set(p); }; pre.appendChild(b); });
    function calc() {
      recs.forEach((r) => r.c.classList.remove('gone', 'kept'));
      const [a, b] = recs, ka = V.dedupKey(a.t.value, a.co.value), kb = V.dedupKey(b.t.value, b.co.value);
      let msg;
      if (ka === null || kb === null) msg = '<b>No match.</b> A hidden or missing employer, or a title with no English letters, cannot be matched safely, so <b>both stay</b>.';
      else if (ka !== kb) msg = '<b>Different key</b> (<span class="mono gold">' + esc(ka) + '</span> vs <span class="mono gold">' + esc(kb) + '</span>). <b>Both stay.</b>';
      else if (a.s.value === b.s.value) msg = '<b>Same key, same site.</b> Rows of one site are never merged: a company can really post a title twice. <b>Both stay.</b>';
      else {
        const pa = V.PRIORITY[a.s.value], pb = V.PRIORITY[b.s.value], keep = pa <= pb ? a : b, drop = keep === a ? b : a;
        keep.c.classList.add('kept'); drop.c.classList.add('gone');
        msg = '<b>Same key</b> <span class="mono gold">' + esc(ka) + '</span>. Priority Wuzzuf 0, Bayt 1, Jooble 2, Forasna 3: <b>' + NAME[keep.s.value] + ' stays</b>, ' + NAME[drop.s.value] + ' is dropped.';
      }
      verdict.innerHTML = '<div class="label">Verdict</div><p style="font-size:26px;line-height:1.42;margin-top:8px">' + msg + '</p><div class="mono dim" style="font-size:16px;margin-top:10px">key = lower-case the title and the company, keep only a-z and 0-9, join with “|”</div>';
    }
    recs.forEach((r) => { r.s.onchange = calc; r.t.oninput = calc; r.co.oninput = calc; });
    pre.firstChild.classList.add('on'); set(PRE[0]);
  };

  /* ---------------------------------------------------------------- 14 gold: the star schema + stable keys */
  S.gold = (D) => {
    const T = D.facts.tables;
    /* columns copied from the SQL Server diagram screenshot (the real JobMarketDW) */
    const INFO = {
      fact_jobs: { kind: 'Fact', grain: 'one row per job posting', cols: ['job_id (PK)', 'title', 'field', 'seniority', 'link', 'company_key (FK)', 'location_key (FK)', 'date_key (FK)', 'posted_at', 'posted_precision', 'last_seen_at', 'skills_count', 'source', 'is_tech'], at: [26.8, 6.7] },
      fact_job_skills: { kind: 'Fact (bridge)', grain: 'one row per job and skill', cols: ['job_id (PK)', 'skill_key (PK)', 'company_key', 'date_key'], at: [95.8, 31.5] },
      dim_company: { kind: 'Dimension', grain: 'one row per employer name', cols: ['company_key (PK)', 'company_name', 'is_confidential'], at: [95.8, 4] },
      dim_location: { kind: 'Dimension', grain: 'one row per country, region and district', cols: ['location_key (PK)', 'country', 'region', 'district'], at: [27.4, 71.3] },
      dim_date: { kind: 'Dimension', grain: 'one row per calendar day', cols: ['date_key (PK)', 'full_date', 'year', 'month', 'month_name', 'day', 'day_of_week'], at: [60.4, 67.5] },
      dim_skill: { kind: 'Dimension', grain: 'one row per distinct skill', cols: ['skill_key (PK)', 'skill'], at: [95.8, 67.5] },
    };
    const host = $('#goldImg'); V.crop(host, 'img/sql_diagram.jpg', 1600, 758, [175, 40, 1220, 740]);
    const info = $('#goldInfo'), spots = {};
    Object.keys(INFO).forEach((k, i) => {
      const o = INFO[k], b = h('<button type="button" class="hs" style="left:' + o.at[0] + '%;top:' + o.at[1] + '%" aria-label="' + k + '">' + (i + 1) + '</button>');
      b.onclick = () => show(k); host.appendChild(b); spots[k] = b;
    });
    function show(k) {
      const o = INFO[k]; Object.keys(spots).forEach((n) => spots[n].classList.toggle('on', n === k));
      info.innerHTML = '<div class="label">' + o.kind + ' · ' + o.grain + '</div><div class="num" style="font-size:58px;line-height:1.05;margin:8px 0 4px">' + k + '</div><div class="mono gold" style="font-size:22px">' + fmt(T[k]) + ' rows in the snapshot</div><div class="lis two" style="margin-top:14px">' + o.cols.map((c) => '<div class="li"><span>' + esc(c) + '</span></div>').join('') + '</div>';
    }
    show('fact_jobs');
    const kd = $('#keyDemo');
    kd.innerHTML = '<div class="label">Stable keys: the same text always gets the same number</div><div class="row center" style="gap:12px;margin-top:10px"><input class="inp sm" id="kdIn" value="SQL" spellcheck="false" aria-label="Text to hash" style="flex:0 0 230px;width:230px"><div class="exs sm" id="kdEx" style="flex-wrap:nowrap"></div></div><div class="keyn" id="kdOut" style="margin-top:10px;font-size:56px"></div><div class="mono dim" id="kdHex" style="font-size:16px;margin-top:6px;word-break:break-all"></div>';
    const upd = () => { const r = V.stableKey($('#kdIn').value); $('#kdOut').textContent = String(r.key); $('#kdHex').textContent = 'md5("' + r.norm + '") = ' + r.hex.slice(0, 12) + '…  →  int(…, 16)'; };
    ['SQL', 'sql', 'Raya', 'اتصالات مصر'].forEach((t) => { const b = h('<button type="button" class="' + (AR.test(t) ? 'ar' : '') + '">' + esc(t) + '</button>'); b.onclick = () => { $('#kdIn').value = t; upd(); }; $('#kdEx').appendChild(b); });
    $('#kdIn').oninput = upd; upd();
  };

  /* helper used by gold / airflow / model: show only a rectangle of a screenshot */
  V.crop = function (host, src, nw, nh, box) {
    const [x0, y0, x1, y1] = box, bw = x1 - x0, bh = y1 - y0;
    host.style.aspectRatio = bw + ' / ' + bh; host.style.overflow = 'hidden'; host.style.position = 'relative';
    const im = new Image(); im.src = src; im.alt = 'Screenshot'; im.draggable = false;
    im.style.cssText = 'position:absolute;display:block;max-width:none;width:' + (nw / bw * 100) + '%;left:' + (-x0 / bw * 100) + '%;top:' + (-y0 / bh * 100) + '%';
    host.appendChild(im); return im;
  };
})();
