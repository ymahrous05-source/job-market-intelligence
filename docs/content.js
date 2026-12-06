/* Content: every sentence and number below comes from the project's own code, data snapshot (29 Nov 2026) or tests. */
window.C = (function () {
  const C = {};

  C.personas = [
    { id: 'grad', label: 'Fresh graduate', cards: [
      { q: 'Which fields hire the most people right now?', a: 'Sales, Marketing &amp; Product leads with <b>1,575</b> openings (22.5%), then Engineering with <b>1,219</b>.', pages: ['Overview', 'Roles'] },
      { q: 'Which skills should I learn for a data role?', a: 'SQL appears in <b>233</b> postings, Python in <b>200</b> and Power BI in <b>84</b>.', pages: ['Skills', 'Tech Spotlight'] },
      { q: 'Is there work outside Cairo?', a: 'Cairo holds <b>51.5%</b> of postings. Giza has 1,170, Sharqia 374 and Alexandria 313.', pages: ['Geography'] } ] },
    { id: 'emp', label: 'Employer / HR', cards: [
      { q: 'Who else is hiring, and how loudly?', a: 'Raya posts the most openings (<b>90</b>), then Mashreq (<b>71</b>) and Capgemini (<b>56</b>).', pages: ['Employers'] },
      { q: 'Is demand rising or falling?', a: 'Daily and weekly postings are plotted on exact dates, which <b>84%</b> of postings carry.', pages: ['Trends'] },
      { q: 'What level are companies asking for?', a: 'About <b>70%</b> of titles state no level. Where they do, Manager (842) and Senior (751) lead.', pages: ['Roles'] } ] },
    { id: 'gov', label: 'Policy maker', cards: [
      { q: 'How concentrated is hiring?', a: 'Greater Cairo (Cairo, Giza, Qalyubia) holds <b>71.9%</b> of all postings.', pages: ['Geography'] },
      { q: 'Which sectors carry the market?', a: 'Sales, Marketing &amp; Product <b>22.5%</b>, Engineering <b>17.4%</b>, Supply Chain &amp; Operations <b>11.6%</b>.', pages: ['Overview'] },
      { q: 'Where is hiring thin?', a: 'Beyond the big three: Sharqia 374, Dakahlia 56, Suez 50. Each governorate has its own bubble.', pages: ['Geography', 'Explorer'] } ] },
    { id: 'edu', label: 'Educator', cards: [
      { q: 'What should the curriculum add?', a: 'Soft skills matter: Communication appears in <b>176</b> postings, more than Software Development (133).', pages: ['Skills'] },
      { q: 'How big is the data and tech market?', a: 'Data, software and IT roles are <b>970</b> postings, <b>13.8%</b> of the market.', pages: ['Tech Spotlight'] },
      { q: 'How many skills does a job ask for?', a: 'The warehouse tracks <b>2,179</b> distinct skills across 10,165 job-skill links.', pages: ['Skills', 'Data & Refresh'] } ] },
  ];

  C.bigNums = [
    { v: 4, l: 'Job sites', d: 'Wuzzuf · Jooble · Forasna · Bayt' },
    { v: 7010, l: 'Job postings', d: 'cleaned and de-duplicated' },
    { v: 2331, l: 'Named employers', d: 'plus confidential ones, labelled' },
    { v: 2179, l: 'Distinct skills', d: '10,165 job-skill links' },
    { v: 19, l: 'Fields of work', d: 'from 4 rule sets, one “Other”' },
    { v: 27, l: 'Governorates', d: 'every one drawn on the map' },
    { v: 12, l: 'Report pages', d: 'cover · home · 8 analysis · data · performance' },
    { v: 85, l: 'DAX measures', d: 'no number is typed by hand' },
  ];

  C.arch = [
    { key: 'src', name: 'Job sites', sub: '4 sources', title: 'Four sites, four shapes', jump: 's-sources', go: 'Open Collect',
      what: 'Wuzzuf, Jooble, Forasna and Bayt list jobs in different formats, languages and levels of detail.',
      bullets: ['Wuzzuf: Selenium + BeautifulSoup', 'Jooble: official REST API', 'Forasna: polite HTML requests, Arabic titles', 'Bayt: Apify export (optional, paid)'], out: 'data/&lt;source&gt;_&lt;date&gt;.json', tech: 'Selenium · requests · BeautifulSoup · Apify' },
    { key: 'raw', name: 'Raw files', sub: 'data/*.json', title: 'One JSON file per run', jump: 's-schema', go: 'Open the schema',
      what: 'Every scraper writes a timestamped file. Stop it with Ctrl+C and the records collected so far are kept.',
      bullets: ['The same fields for every source', 'scraped_at, source and external_id added', 'Nothing is ever overwritten'], out: 'wuzzuf_…json · jooble_…json · forasna_…json', tech: 'JSON' },
    { key: 'bronze', name: 'Bronze', sub: 'as scraped', title: 'Bronze: the untouched copy', jump: 's-bronze', go: 'Open Bronze',
      what: 'Files are uploaded to MinIO exactly as they came, under an ingestion date. Anything downstream can be replayed from here.',
      bullets: ['S3-compatible bucket running in Docker', 'Each file is uploaded once, by name and size', 'ingest_dates.json remembers the day'], out: 'bronze/…/ingestion_date=YYYY-MM-DD/file.json', tech: 'MinIO · Docker · boto-style S3 API' },
    { key: 'silver', name: 'Silver', sub: 'clean', title: 'Silver: one clean table', jump: 's-silver', go: 'Open Silver',
      what: 'Pandas cleans, classifies and de-duplicates every record into two tables: jobs and job_skills.',
      bullets: ['Field, seniority and skills from rules', 'Governorate and district from free text', 'Relative dates turned into real dates', 'Cross-site duplicates removed'], out: 'silver/jobs/jobs.parquet · job_skills.parquet', tech: 'Python · pandas · PyArrow' },
    { key: 'gold', name: 'Gold', sub: 'star schema', title: 'Gold: ready to analyse', jump: 's-gold', go: 'Open Gold',
      what: 'Four dimensions and two facts with stable keys (a hash of the lower-cased value), saved as Parquet in the gold bucket.',
      bullets: ['dim_date · dim_company · dim_location · dim_skill', 'fact_jobs · fact_job_skills', 'is_tech marks the data and tech scope'], out: 'gold/&lt;table&gt;/&lt;table&gt;.parquet', tech: 'Python · pandas · PyArrow' },
    { key: 'sql', name: 'SQL Server', sub: 'JobMarketDW', title: 'The warehouse', jump: 's-merge', go: 'Open the load',
      what: 'Gold is loaded into schema gold of the JobMarketDW database in one transaction that mirrors the snapshot.',
      bullets: ['Clear, then MERGE, then commit', 'Any error rolls everything back', 'Dimensions first, facts second'], out: 'JobMarketDW.gold.*', tech: 'SQL Server · pyodbc · fast_executemany' },
    { key: 'pbi', name: 'Power BI', sub: '12 pages', title: 'The report', jump: 's-report', go: 'Open the report',
      what: 'A PBIP project: a semantic model with 85 measures and a 12-page report. Open it, connect, press Refresh.',
      bullets: ['Star schema with relationships ready', 'Insight sentences are DAX measures', 'Every page updates on Refresh'], out: 'JobMarket.pbip', tech: 'Power BI Desktop · TMDL · PBIR' },
  ];

  C.sources = [
    { id: 'wuzzuf', name: 'Wuzzuf', img: 'src_wuzzuf.png', tags: ['Selenium', 'BeautifulSoup', 'one page per job'], n: 2190, how: 'Selenium drives Chrome through the search pages and BeautifulSoup reads every job card.',
      more: '32 data, BI and AI search queries by default; broad mode adds 93 whole-market queries. Each job page gives title, company, location, type, link, posted date and skills.', color: '#60A5FA' },
    { id: 'jooble', name: 'Jooble', img: 'src_jooble.png', tags: ['REST API', 'JSON', '90 calls max per run'], n: 1724, how: 'The official REST API, one keyword at a time, then each job page for the full text.',
      more: '28 data and tech keywords by default; broad mode adds 93 whole-market queries. The free key allows about 100 calls a day, so a hard cap of 90 requests per run protects it.', color: '#8B7CF6' },
    { id: 'forasna', name: 'Forasna', img: 'src_forasna.png', tags: ['HTML requests', 'Arabic titles', 'no detail page'], n: 2803, how: 'Polite HTML requests and BeautifulSoup. The biggest source, with Arabic titles.',
      more: 'One search card holds title, company, place, type, category and exact time, so no detail page is opened. The site’s category helps the field rules when an Arabic title is unclear.', color: '#F472B6' },
    { id: 'bayt', name: 'Bayt', img: 'src_bayt.png', tags: ['Apify actor', 'paid', 'optional'], n: 293, how: 'An Apify actor exports the listings. Paid and optional.',
      more: 'Switched on with --with-bayt and an APIFY_TOKEN. When two sites list the same title at the same company, one copy is kept by a fixed priority: Wuzzuf, Bayt, Jooble, Forasna.', color: '#E3B341' },
  ];

  return C;
})();
