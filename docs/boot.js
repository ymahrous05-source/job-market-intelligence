/* Boot: load the data files, start every widget once (so the overview thumbnails show real content), then start the deck. */
(function () {
  'use strict';
  const D = Deck.data;
  const FILES = ['market', 'facts', 'skills_graph', 'egypt', 'rules', 'bronze', 'measures', 'tests', 'samples', 'zip', 'funnel', 'testcode', 'pbip', 'report', 'design', 'testrun'];
  /* one initialiser per interactive slide, in slide order; a missing one is skipped */
  const WIDGETS = [
    'cover', 'question', 'numbers', 'team', 'architecture',
    'sources', 'polite', 'schema',
    'bronze', 'silver', 'rules', 'impact', 'dedupe', 'gold',
    'merge', 'model', 'dax', 'pbip',
    'desktop', 'report', 'design', 'dashboard', 'map', 'skills',
    'commands', 'airflow', 'perf', 'tests', 'share', 'lessons',
    'roadmap', 'demo', 'qa', 'thanks',
  ];
  function fail(msg, err) {
    console.error(msg, err || '');
    try { V.toast(msg); } catch (e) { /* ignore */ }
  }
  Deck.on('enter', (slide) => {
    const f = S.enter && S.enter[slide.id];
    if (f) { try { f(slide); } catch (e) { console.error('enter ' + slide.id, e); } }
  });
  Promise.all(FILES.map((n) => V.load(n).then((v) => { D[n] = v; })))
    .then(() => {
      V.initRules(D.rules);
      WIDGETS.forEach((w) => {
        if (typeof S[w] !== 'function') return;
        try { S[w](D); } catch (e) { console.error('widget ' + w, e); }
      });
    })
    .catch((e) => fail('A data file did not load, so the live parts are empty. Reload the page.', e))
    .then(() => {
      const c = document.getElementById('ovClose');
      if (c) c.onclick = () => document.getElementById('bGrid').click();
      Deck.start();
    });
})();
