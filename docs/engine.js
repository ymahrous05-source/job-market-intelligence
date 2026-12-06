/* Engine: stage scaling, navigation, overview, speaker notes, laser pointer, ambient canvas, shared helpers. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ejmi:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ejmi:' + k, JSON.stringify(v)); } catch (e) { /* storage can be blocked */ } },
  };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the six speakers and the acts they own ---------- */
  const ACTS = [
    { id: 'story', name: 'The story', sp: 0 },
    { id: 'collect', name: 'Collect', sp: 1 },
    { id: 'clean', name: 'Land & clean', sp: 2 },
    { id: 'model', name: 'Warehouse & model', sp: 3 },
    { id: 'show', name: 'Report & insights', sp: 4 },
    { id: 'run', name: 'Run & trust', sp: 5 },
    { id: 'close', name: 'Close', sp: 0 },
  ];
  const TEAM0 = [
    { name: 'Mohamed Rady', role: 'Pipeline Orchestration' },
    { name: 'Mahmoud Elmaasarawy', role: 'Data Ingestion' },
    { name: 'Ahmed AbdElsattar', role: 'Data Transformation' },
    { name: 'Mostafa AboElnoaaman', role: 'Data Architect & Modeler' },
    { name: 'Youssef Mahrous', role: 'BI & Visualization' },
    { name: 'Mohamed Elblehy', role: 'Quality & Governance' },
  ];
  const team = store.get('team', null) || TEAM0.map((t) => Object.assign({}, t));
  while (team.length < 6) team.push(Object.assign({}, TEAM0[team.length]));
  const photos = store.get('photos', {});

  const Deck = { $, $$, esc, store, ACTS, team, photos, reduce, hooks: { enter: [], ready: [] }, cur: -1, slides: [], data: {} };
  window.Deck = Deck;
  Deck.on = (ev, fn) => { (Deck.hooks[ev] = Deck.hooks[ev] || []).push(fn); };
  Deck.emit = (ev, ...a) => (Deck.hooks[ev] || []).forEach((f) => { try { f(...a); } catch (e) { console.error(e); } });
  Deck.saveTeam = () => { store.set('team', team); store.set('photos', photos); updateSpeaker(); };

  /* ---------- tiny syntax highlighter (python / sql / dax / bash) ---------- */
  const KW = {
    py: 'def class return if else elif for in while import from as with try except raise not and or is None True False lambda yield pass continue break finally global assert',
    sql: 'SELECT FROM WHERE MERGE INTO USING ON WHEN MATCHED THEN UPDATE SET INSERT VALUES NOT TARGET AS CREATE TABLE NULL DEFAULT PRIMARY KEY CONSTRAINT REFERENCES IF EXEC SCHEMA IN AND OR IS BY DECLARE BEGIN END',
    dax: 'VAR RETURN TRUE FALSE IF',
    sh: '',
  };
  const REX = {
    py: /(#.*$)|("""[\s\S]*?"""|f?'(?:\\.|[^'\\])*'|f?"(?:\\.|[^"\\])*")|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()|\b([A-Za-z_]\w*)\b/g,
    sql: /(--.*$)|('(?:''|[^'])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()|\b([A-Za-z_]\w*)\b/g,
    dax: /(\/\/.*$)|("(?:""|[^"])*")|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][\w.]*)(?=\()|\b([A-Za-z_]\w*)\b|(\[[^\]]+\])/g,
    sh: /(#.*$)|("(?:\\.|[^"\\])*"|'[^']*')|(--?[a-z][\w-]*)|\b(\.\\?[\w.]+\.cmd)\b/g,
    json: /("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|(-?\b\d+(?:\.\d+)?\b)|\b(true|false|null)\b/g,
    tmdl: /(\/\/\/.*$)|('(?:''|[^'])*'|"(?:""|[^"])*")|\b(\d+(?:\.\d+)?)\b|\b(table|column|measure|partition|relationship|expression|model|annotation|ref|cultureInfo|culture|mode|source|dataType|sourceColumn|formatString|displayFolder|isHidden|crossFilteringBehavior|fromColumn|toColumn|summarizeBy|lineageTag)\b/g,
  };
  function hlLine(line, lang) {
    const rx = REX[lang];
    if (!rx) return esc(line);
    const kws = new Set((KW[lang] || '').split(' '));
    let out = '', last = 0, m;
    rx.lastIndex = 0;
    while ((m = rx.exec(line))) {
      out += esc(line.slice(last, m.index));
      const t = m[0];
      let cls = '';
      if (lang === 'sh') { cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 't'; }
      else if (lang === 'json') { cls = m[1] ? 't' : m[2] ? 's' : m[3] ? 'n' : 'k'; }
      else if (lang === 'tmdl') { cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : 'k'; }
      else if (m[1]) cls = 'c';
      else if (m[2]) cls = 's';
      else if (m[3]) cls = 'n';
      else if (m[4]) cls = (lang === 'dax' || kws.has(t.toUpperCase())) ? 'f' : 'f';
      else if (m[5]) cls = (kws.has(lang === 'py' ? t : t.toUpperCase())) ? 'k' : '';
      else if (m[6]) cls = 't';
      out += cls ? '<span class="' + cls + '">' + esc(t) + '</span>' : esc(t);
      last = m.index + t.length;
      if (t.length === 0) rx.lastIndex++;
    }
    return out + esc(line.slice(last));
  }
  Deck.code = function (src, lang, title) {
    const lines = String(src).replace(/\n$/, '').split('\n');
    const body = lines.map((l, i) => '<span class="ln" data-l="' + (i + 1) + '">' + (hlLine(l, lang) || '&#8203;') + '</span>').join('');
    return (title ? '<div class="codebar"><i></i><i></i><i></i><span>' + esc(title) + '</span></div>' : '') + '<div class="code">' + body + '</div>';
  };
  /* highlight a set of lines: Deck.hot(codeEl, [3,4,5]) */
  Deck.hot = function (root, list) {
    const set = new Set(list || []);
    $$('.ln', root).forEach((n) => {
      const on = set.has(+n.dataset.l);
      n.classList.toggle('hot', on);
      n.classList.toggle('dimmed', set.size > 0 && !on);
    });
  };

  /* ---------- counters ---------- */
  function runCounters(slide) {
    $$('[data-count]', slide).forEach((el) => {
      const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suffix || '';
      const fmt = (v) => pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (reduce) { el.textContent = fmt(to); return; }
      const t0 = performance.now(), dur = 1500;
      cancelAnimationFrame(el._raf);
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(to * e);
        if (p < 1) el._raf = requestAnimationFrame(tick);
      };
      el._raf = requestAnimationFrame(tick);
    });
  }
  Deck.runCounters = runCounters;

  /* ---------- stage scaling ---------- */
  const stage = $('#stage');
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    Deck.scale = s;
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- slides ---------- */
  Deck.slides = $$('.slide', stage);
  Deck.slides.forEach((s, i) => { s.dataset.i = i; });
  const idOf = (s) => s.id;
  let busy = null;

  function actOf(slide) { return ACTS.find((a) => a.id === slide.dataset.act) || ACTS[0]; }

  function go(i, dir) {
    i = Math.max(0, Math.min(Deck.slides.length - 1, i));
    if (i === Deck.cur) return;
    const old = Deck.slides[Deck.cur], nw = Deck.slides[i];
    dir = dir || (i > Deck.cur ? 'next' : 'prev');
    stage.classList.toggle('dir-prev', dir === 'prev');
    if (old) {
      old.classList.remove('active');
      old.classList.add('leaving');
      const o = old;
      setTimeout(() => o.classList.remove('leaving'), 460);
    }
    nw.classList.remove('leaving');
    nw.classList.add('active');
    Deck.cur = i;
    try { history.replaceState(null, '', '#' + idOf(nw)); } catch (e) { /* ignore */ }
    updateHud();
    runCounters(nw);
    Deck.emit('enter', nw, i);
    store.set('last', idOf(nw));
  }
  Deck.go = go;
  Deck.goId = (id, dir) => { const i = Deck.slides.findIndex((s) => s.id === id); if (i >= 0) go(i, dir); };
  Deck.next = () => go(Deck.cur + 1, 'next');
  Deck.prev = () => go(Deck.cur - 1, 'prev');

  /* ---------- HUD ---------- */
  const hud = $('#hud'), topbar = $('#topbar'), prog = $('#prog'), progBar = $('i', prog), count = $('#count'), actname = $('#actname');
  const ICON = {
    prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
    notes: '<svg viewBox="0 0 24 24"><path d="M5 5h14v10H9l-4 4z"/><path d="M9 9h6M9 12h4"/></svg>',
    laser: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.6-2.5 2-2.5 3.7M12 17h.01"/></svg>',
  };
  hud.innerHTML =
    '<div class="grp"><button id="bPrev" title="Previous (←)" aria-label="Previous slide">' + ICON.prev + '</button><button id="bNext" title="Next (→)" aria-label="Next slide">' + ICON.next + '</button></div>' +
    '<span id="actname"></span><div id="prog" title="Jump to a slide"><i></i></div><span id="count"></span>' +
    '<div class="grp"><button id="bGrid" title="Overview (G)" aria-label="Overview">' + ICON.grid + '</button><button id="bNotes" title="Speaker notes (N)" aria-label="Speaker notes" aria-pressed="false">' + ICON.notes + '</button>' +
    '<button id="bLaser" title="Laser pointer (L)" aria-label="Laser pointer" aria-pressed="false">' + ICON.laser + '</button><button id="bFull" title="Fullscreen (F)" aria-label="Fullscreen">' + ICON.full + '</button><button id="bHelp" title="Shortcuts (?)" aria-label="Shortcuts">' + ICON.help + '</button></div>';
  const progEl = $('#prog'), progFill = $('#prog i');
  Deck.slides.forEach((s, i) => {
    if (i > 0 && Deck.slides[i - 1].dataset.act !== s.dataset.act) {
      const b = document.createElement('b'); b.style.left = (i / (Deck.slides.length - 1)) * 100 + '%'; progEl.appendChild(b);
    }
  });
  progEl.addEventListener('click', (e) => {
    const r = progEl.getBoundingClientRect();
    go(Math.round(((e.clientX - r.left) / r.width) * (Deck.slides.length - 1)));
  });
  function updateHud() {
    const n = Deck.slides.length, s = Deck.slides[Deck.cur];
    $('#prog i').style.width = (Deck.cur / (n - 1)) * 100 + '%';
    $('#count').textContent = String(Deck.cur + 1).padStart(2, '0') + ' / ' + n;
    $('#actname').textContent = actOf(s).name;
    updateSpeaker();
    if ($('#notes').classList.contains('open')) fillNotes();
    $('#bPrev').disabled = Deck.cur === 0; $('#bPrev').style.opacity = Deck.cur === 0 ? .35 : 1;
    $('#bNext').disabled = Deck.cur === n - 1; $('#bNext').style.opacity = Deck.cur === n - 1 ? .35 : 1;
    document.title = 'Egypt Job Market Intelligence';
  }
  function initials(i) { const n = (team[i].name || '').trim(); const p = n.split(/\s+/); return (p[0] ? p[0][0] : String(i + 1)) + (p[1] && !/^\d+$/.test(p[1]) ? p[1][0] : ''); }
  function updateSpeaker() {
    const s = Deck.slides[Deck.cur]; if (!s) return;
    const a = actOf(s), t = team[a.sp];
    topbar.innerHTML = '<div class="sp" style="font-family:var(--mono);font-size:13px;letter-spacing:.2em;color:var(--gold);text-transform:uppercase">Egypt Job Market Intelligence · DEPI</div>' +
      '<div class="sp" style="display:flex;align-items:center;gap:10px;background:rgba(10,15,36,.78);border:1px solid rgba(227,179,65,.25);padding:5px 14px 5px 6px;border-radius:99px;font-size:14px">' +
      '<span style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#F4D27A,#B98A1E);color:#1B1405;display:grid;place-items:center;font-family:var(--serif);font-size:17px;overflow:hidden">' +
      (photos[a.sp] ? '<img alt="" src="' + photos[a.sp] + '" style="width:100%;height:100%;object-fit:cover">' : esc(initials(a.sp))) + '</span>' +
      '<span><span style="color:var(--dim);font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase">presenting</span><br>' + esc(t.name) + '</span></div>';
  }
  Deck.updateSpeaker = updateSpeaker;

  /* ---------- overview ---------- */
  const ov = $('#ov');
  function buildOverview() {
    const wrap = $('.acts', ov); wrap.innerHTML = '';
    ACTS.forEach((a) => {
      const list = Deck.slides.map((s, i) => [s, i]).filter(([s]) => s.dataset.act === a.id);
      if (!list.length) return;
      const row = document.createElement('div'); row.className = 'actrow';
      row.innerHTML = '<h4>' + esc(a.name) + ' · ' + esc(team[a.sp].name) + '</h4><div class="thumbs"></div>';
      const th = $('.thumbs', row);
      list.forEach(([s, i]) => {
        const b = document.createElement('button'); b.className = 'th' + (i === Deck.cur ? ' cur' : ''); b.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + (s.dataset.title || s.id));
        const cl = document.createElement('div'); cl.className = 'tcl';
        const c = s.cloneNode(true); c.removeAttribute('id'); $$('[id]', c).forEach((n) => n.removeAttribute('id'));
        c.classList.remove('active', 'leaving'); c.classList.add('thumbslide'); cl.appendChild(c); b.appendChild(cl);
        const sp = document.createElement('span'); sp.textContent = String(i + 1).padStart(2, '0') + '  ' + (s.dataset.title || ''); b.appendChild(sp);
        b.addEventListener('click', () => { closeOverview(); go(i); });
        th.appendChild(b);
      });
      wrap.appendChild(row);
    });
    requestAnimationFrame(() => $$('.th', ov).forEach((b) => { const k = b.clientWidth / 1920; $('.tcl', b).style.transform = 'scale(' + k + ')'; }));
  }
  function openOverview() { buildOverview(); ov.classList.add('open'); const c = $('.th.cur', ov); if (c) c.scrollIntoView({ block: 'center' }); }
  function closeOverview() { ov.classList.remove('open'); }
  const toggleOverview = () => (ov.classList.contains('open') ? closeOverview() : openOverview());
  window.addEventListener('resize', () => { if (ov.classList.contains('open')) $$('.th', ov).forEach((b) => { $('.tcl', b).style.transform = 'scale(' + b.clientWidth / 1920 + ')'; }); });

  /* ---------- notes + timer ---------- */
  const notes = $('#notes');
  let t0 = null, timerOn = false;
  function fmtT(ms) { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function fillNotes() {
    const s = Deck.slides[Deck.cur], a = actOf(s), t = team[a.sp];
    const nt = $('aside.notes', s);
    const next = Deck.slides[Deck.cur + 1];
    notes.innerHTML = '<div class="nt"><div class="who"><b>' + esc(t.name) + '</b>' + esc(a.name) + '<br>Slide ' + (Deck.cur + 1) + ' · ' + esc(s.dataset.title || '') + '<br><span style="color:var(--dim)">Next: ' + esc(next ? next.dataset.title || '' : 'end') + '</span></div>' +
      '<div class="txt">' + (nt ? nt.innerHTML : '<p>No notes for this slide.</p>') + '</div><div class="tm" id="tm" title="Click to reset the timer">' + fmtT(t0 ? Date.now() - t0 : 0) + '</div></div>';
    $('#tm').addEventListener('click', () => { t0 = Date.now(); });
  }
  setInterval(() => { const e = $('#tm'); if (e && t0) e.textContent = fmtT(Date.now() - t0); }, 500);
  function toggleNotes() {
    const open = !notes.classList.contains('open');
    notes.classList.toggle('open', open); $('#bNotes').setAttribute('aria-pressed', open);
    if (open) { if (!t0) t0 = Date.now(); fillNotes(); }
  }

  /* ---------- laser, fullscreen, help ---------- */
  const laser = document.createElement('div'); laser.id = 'laser'; document.body.appendChild(laser);
  window.addEventListener('mousemove', (e) => { laser.style.left = e.clientX + 'px'; laser.style.top = e.clientY + 'px'; });
  function toggleLaser() { const on = document.body.classList.toggle('laser'); $('#bLaser').setAttribute('aria-pressed', on); }
  function toggleFull() {
    try {
      if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen || function () { return Promise.reject(); }).call(document.documentElement).catch(() => {});
    } catch (e) { /* not available */ }
  }
  const hint = $('#hint');
  function showHint(html, ms) { hint.innerHTML = html; hint.classList.add('show'); clearTimeout(hint._t); hint._t = setTimeout(() => hint.classList.remove('show'), ms || 5000); }
  const HELP = '<kbd>←</kbd><kbd>→</kbd> move &nbsp; <kbd>G</kbd> overview &nbsp; <kbd>N</kbd> notes &amp; timer &nbsp; <kbd>L</kbd> laser &nbsp; <kbd>F</kbd> fullscreen';
  Deck.hint = showHint;

  $('#bPrev').onclick = Deck.prev; $('#bNext').onclick = Deck.next; $('#bGrid').onclick = toggleOverview; $('#bNotes').onclick = toggleNotes;
  $('#bLaser').onclick = toggleLaser; $('#bFull').onclick = toggleFull; $('#bHelp').onclick = () => showHint(HELP, 7000);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { if (ov.classList.contains('open')) return; e.preventDefault(); Deck.next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { if (ov.classList.contains('open')) return; e.preventDefault(); Deck.prev(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(Deck.slides.length - 1);
    else if (k === 'g' || k === 'G') toggleOverview();
    else if (k === 'Escape') { if (ov.classList.contains('open')) closeOverview(); else if (notes.classList.contains('open')) toggleNotes(); }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'l' || k === 'L') toggleLaser();
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === '?' || k === 'h' || k === 'H') showHint(HELP, 7000);
  });
  let sx = null;
  window.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 70 && !e.target.closest('input,textarea,.scroll,#ov')) (dx < 0 ? Deck.next : Deck.prev)();
  }, { passive: true });
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && Deck.slides[Deck.cur] && Deck.slides[Deck.cur].id !== id) Deck.goId(id); });

  /* idle hide of the chrome */
  let idleT;
  function wake() { hud.classList.remove('idle'); topbar.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (!ov.classList.contains('open') && !notes.classList.contains('open')) { hud.classList.add('idle'); topbar.classList.add('idle'); } }, 3200); }
  window.addEventListener('mousemove', wake); window.addEventListener('keydown', wake); window.addEventListener('touchstart', wake, { passive: true });
  wake();

  /* ---------- ambient particles ---------- */
  (function ambient() {
    const cv = $('#amb'), cx = cv.getContext('2d');
    let W, H, P = [];
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cx.setTransform(1, 0, 0, 1, 0, 0);
      const n = Math.min(80, Math.round((innerWidth * innerHeight) / 24000));
      P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25 * dpr, vy: (Math.random() - .5) * .25 * dpr, r: (Math.random() * 1.6 + .6) * dpr, c: Math.random() < .55 ? '227,179,65' : Math.random() < .5 ? '45,212,191' : '139,124,246' }));
    }
    size(); window.addEventListener('resize', size);
    let last = 0;
    function frame(t) {
      requestAnimationFrame(frame);
      if (document.hidden || t - last < 33) return; last = t;
      cx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        cx.fillStyle = 'rgba(' + p.c + ',.55)'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
      }
      const L = 150 * (window.devicePixelRatio || 1);
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d = Math.hypot(dx, dy);
        if (d < L) { cx.strokeStyle = 'rgba(' + P[i].c + ',' + (0.16 * (1 - d / L)) + ')'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(P[i].x, P[i].y); cx.lineTo(P[j].x, P[j].y); cx.stroke(); }
      }
    }
    if (reduce) { frame(100); } else requestAnimationFrame(frame);
  })();

  /* ---------- start ---------- */
  Deck.start = function () {
    const id = location.hash.slice(1);
    const startI = Math.max(0, Deck.slides.findIndex((s) => s.id === id));
    go(startI, 'next');
    setTimeout(() => showHint(HELP, 6500), 1400);
    Deck.emit('ready');
  };
})();
