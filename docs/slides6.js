/* Power BI Desktop walkthrough: real screenshots, in build order */
(() => {
  const { $, esc } = Deck, V = window.V, S = window.S;
  const h = V.h;
  const STEPS = [
    ['connect', 'Get data', 'Home → Get data → SQL Server', 'We connect Power BI Desktop to the SQL Server that holds the warehouse, with our Windows sign-in. No password is typed in the report.'],
    ['database', 'Pick the database', 'Server, database JobMarketDW, Import mode', 'The database is JobMarketDW. Import mode copies the data into the report, so it opens fast and the Refresh button pulls fresh data.'],
    ['load', 'Load the gold tables', 'The Navigator loads the gold tables', 'Only the gold schema is loaded: the fact tables and the dimensions. Bronze and silver stay in MinIO.'],
    ['tables', 'Tables in the model', 'The Data pane after loading', 'The gold tables appear in the Data pane, ready for relationships and measures.'],
    ['rels', 'Check relationships', 'Manage relationships', 'The list of relationships between the facts and the dimensions. In this early screenshot, two on fact_job_skills show as Inactive; the model view slide shows the final model.'],
    ['measure', 'Write a DAX measure', 'Skill Demand % in the formula bar', 'Measures are written in DAX in the formula bar. This one divides the jobs that mention a skill by all jobs, with DIVIDE so a zero never errors.'],
    ['visuals', 'First visuals', 'Bars by field and by region', 'The first charts on a blank page, built from the measures: total jobs by field, jobs with a skill, jobs by region.'],
    ['topn', 'Filter: Top N', 'Top 10 skills with a Top N filter', 'A Top N filter keeps long lists readable. The slicers on the page change every visual.'],
    ['home', 'The Home page', 'The finished Home page in Desktop', 'The designed Home page: a headline, four big numbers, the posting split by source, and buttons to the other pages. The numbers are from the database on that day.'],
    ['explorer', 'The Explorer page', 'The Explorer table in Desktop', 'Every posting in one filterable table, with the field, level, region, source, posting date and a link back to the original ad.'],
  ];
  S.desktop = () => {
    const list = $('#dkList'), shot = $('#dkShot'), info = $('#dkInfo'); if (!list) return;
    const btns = STEPS.map((st, i) => {
      const b = h('<button type="button"><span class="n">' + String(i + 1).padStart(2, '0') + '</span>' + esc(st[1]) + '</button>');
      b.onclick = () => pick(i); list.appendChild(b); return b;
    });
    function pick(i) {
      const st = STEPS[i]; btns.forEach((b, k) => b.classList.toggle('on', k === i));
      shot.innerHTML = '<img src="img/pbi_' + st[0] + '.jpg" alt="Power BI Desktop screenshot: ' + esc(st[1]) + '">';
      info.innerHTML = '<div><div class="mono gold" style="font-size:20px">STEP ' + (i + 1) + ' / ' + STEPS.length + '</div><h3 style="font-size:46px;margin-top:8px">' + esc(st[1]) + '</h3></div>'
        + '<div class="label">' + esc(st[2]) + '</div>'
        + '<p style="font-size:23px;line-height:1.42;color:var(--ink)">' + esc(st[3]) + '</p>'
        + '<p class="small dim">A real screenshot from our Power BI Desktop.</p>';
    }
    pick(0);
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const k = btns.findIndex((b) => b.classList.contains('on')) + (e.key === 'ArrowDown' ? 1 : -1);
      if (k >= 0 && k < btns.length) { e.preventDefault(); e.stopPropagation(); pick(k); btns[k].focus(); }
    });
  };
})();
