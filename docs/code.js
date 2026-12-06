/* Code shown on the slides. Every line is copied from the project's source files (lines starting with "# …" are cuts).
   build/verify_code.py checks that each shown line exists in the named file. */
window.CODE = (function () {
  const K = {};
  const add = (id, file, lang, src, hot) => { K[id] = { file, lang, src: src.replace(/^\n/, ''), hot: hot || [] }; };

  add('bronze_upload', 'src/load_json_to_bronze.py', 'py', `
    day = ingestion_date or date.today()

    client = get_minio_client()
    if not client.bucket_exists("bronze"):
        client.make_bucket("bronze")

    key = f"wuzzuf/ingestion_date={day}/{p.name}"
    client.fput_object("bronze", key, str(p), content_type="application/json")
    log.info(f"Uploaded: bronze/{key}")`, [7, 8]);

  add('s1', 'src/silver.py', 'py', `
def load_bronze_json_records(client, bucket_name):
    records = []
    objects = client.list_objects(bucket_name, recursive=True)
    for obj in objects:
        if not obj.object_name.endswith(".json"):
            continue
# …
            m = re.search(r"ingestion_date=(\\d{4}-\\d{2}-\\d{2})", obj.object_name)
            fallback_ts = f"{m.group(1)}T00:00:00+00:00" if m else None
# …
                    rec.setdefault("scraped_at", fallback_ts)  # only for old files
# …
    return records`, [3, 4, 8, 9, 11]);

  add('s2', 'src/silver.py', 'py', `
def build_initial_silver_df(records):
    df = pd.DataFrame(records)
    # records written before multi-source support have no "source": they all come from Wuzzuf
    df["source"] = df["source"].fillna("wuzzuf") if "source" in df.columns else "wuzzuf"
    if "scraped_at" in df.columns:
        df["scraped_at"] = pd.to_datetime(df["scraped_at"], utc=True, errors="coerce", format="ISO8601")
        df = df.sort_values("scraped_at", kind="stable", na_position="first")
    if "link" in df.columns:
        df = df.drop_duplicates(subset=["link"], keep="last")  # newest snapshot wins
    df = df.drop_duplicates(keep="last").reset_index(drop=True)
    return df`, [6, 7, 9]);

  add('s3', 'src/silver.py', 'py', `
def add_job_id(df):
    """Wuzzuf: the id inside the link. Other sources: "<source>-<external_id>" (or a hash of the link)."""
    df = df.copy()
    if "link" in df.columns:
        df["job_id"] = df["link"].astype("string").str.extract(r"/(?:jobs/p|internship)/([A-Za-z0-9]+)-")[0]
# …
            for idx in df.index[other]:
                key = str(ext.get(idx) or "").strip()
                if not key or key.lower() in {"nan", "none", "<na>"}:
                    key = hashlib.md5(str(df.at[idx, "link"]).encode("utf-8")).hexdigest()[:16]
                df.at[idx, "job_id"] = f"{df.at[idx, 'source']}-{key}"[:50]`, [5, 10, 11]);

  add('s4', 'src/silver.py', 'py', `
SOURCE_PRIORITY = {"wuzzuf": 0, "bayt": 1, "jooble": 2, "forasna": 3, "dubizzle": 4}
def _dedup_key(title, company):
    norm = lambda v: re.sub(r"[^a-z0-9]+", " ", str(v).lower()).strip()
    t, c = norm(title), norm(company)
    if not t or c in {"", "n a", "nan", "none", "confidential", "confidential company"}:
        return None            # a hidden or missing employer cannot be matched safely
    return f"{t}|{c}"
def drop_cross_source_duplicates(df):
    """Drop a posting when a higher-priority source lists the same title at the same company.
    Rows of the same source are never merged (one company can really post a title twice)."""
    rank = df["source"].map(SOURCE_PRIORITY).fillna(9)
    best = rank.groupby(key).min()
    drop = key.notna() & (rank > best_rank)`, [1, 5, 6, 12, 13]);

  add('s5', 'src/silver.py', 'py', `
        df["is_confidential"] = (
            df["company"].fillna("").str.lower().str.contains(r"^confidential(?:\\s+company)?$", regex=True)
        )
# …
        df["seniority"] = "Unspecified"
        rules = SENIORITY_RULES
        for pattern, label in rules:
            mask = (df["seniority"] == "Unspecified") & titles_lower.str.contains(
                pattern, regex=True, na=False
            )
            df.loc[mask, "seniority"] = label
# …
        df["field"] = [classify_field(t, c) for t, c in zip(df["title"], cats)]
        df["in_scope"] = df["field"].isin(TECH_FIELDS)`, [1, 2, 5, 7, 11, 13, 14]);

  add('s6', 'src/silver.py', 'py', `
def split_location(raw):
    parts = [p.strip() for p in raw.split(",") if p.strip()]
    country = parts[-1]
    region = parts[-2] if len(parts) >= 2 else pd.NA
    district = parts[-3] if len(parts) >= 3 else pd.NA
# …
def parse_posted_date(raw, scraped_at):
    match = re.search(r"(\\d+|an?|one)\\s+(minute|hour|day|week|month|year)s?\\s+ago", text)
# …
    if unit == "day":
        return (scraped_at - pd.Timedelta(days=n)).normalize()
    if unit == "month":
        return (scraped_at - pd.Timedelta(days=30 * n)).normalize()`, [3, 4, 5, 8, 10, 11, 12, 13]);

  add('s7', 'src/silver.py', 'py', `
    log.info(f"Jobs count: {total_jobs} | Job-Skills rows: {total_skills}")
    log.info(f"Null job_id: {null_job_ids} | Duplicate job_id: {dup_job_ids}")
    log.info(f"Field 'Other': {other_field_pct}% | Missing posted_at: {missing_posted_pct}%")
    log.info(f"Duplicate (job_id, skill): {dup_job_skills}")
# …
    write_parquet_to_minio(minio_client, jobs_df, SILVER_BUCKET, "jobs/jobs.parquet")
    write_parquet_to_minio(minio_client, job_skills_df, SILVER_BUCKET, "job_skills/job_skills.parquet")`, [1, 2, 3, 4, 6, 7]);

  add('stable_key', 'src/gold.py', 'py', `
def _stable_key(value: str) -> int:
    normalized = str(value).strip().lower()
    digest = hashlib.md5(normalized.encode("utf-8")).hexdigest()
    return int(digest[:12], 16)`, [2, 3, 4]);

  /* the warehouse load: one block per step of the transaction */
  add('m1', 'src/loadWH.py', 'py', `
def read_gold_table(client: Minio, bucket: str, table_name: str) -> pd.DataFrame:
    obj_name = f"{table_name}/{table_name}.parquet"
    resp = client.get_object(bucket, obj_name)
    try:
        return pd.read_parquet(io.BytesIO(resp.read()), engine="pyarrow")`, [2, 3, 5]);
  add('m2', 'src/loadWH.py', 'py', `
    conn = pyodbc.connect(get_sqlserver_conn_str(), autocommit=False)

    try:
        with conn.cursor() as cur:
            cur.fast_executemany = True  # must be set on the cursor that runs executemany`, [1, 5]);
  add('m3', 'src/loadWH.py', 'py', `
CLEAR_ORDER = ["fact_job_skills", "fact_jobs", "dim_date", "dim_company", "dim_skill", "dim_location"]  # FK safe

def clear_gold(cursor: pyodbc.Cursor) -> None:
    for table in CLEAR_ORDER:
        cursor.execute(f"DELETE FROM gold.[{table}]")`, [1, 5]);
  add('m4', 'src/loadWH.py', 'sql', `
        MERGE gold.[{table}] AS target
        USING (VALUES ({placeholders})) AS source ({col_list})
            ON {on_clause}
        WHEN MATCHED THEN
            UPDATE SET {update_set}
        WHEN NOT MATCHED BY TARGET THEN
            INSERT ({col_list})
            VALUES ({source_col_list});`, [1, 2, 3, 4, 5, 6, 7, 8]);
  add('m5', 'src/loadWH.py', 'py', `
MAX_LEN = {"link": 2000, "title": 500, "company_name": 400, "skill": 200, "district": 100, "region": 100,
           "country": 100, "field": 100, "seniority": 50, "source": 30, "job_id": 50}
# …
    return ", ".join(["CAST(? AS NVARCHAR(4000))" if is_text_column(df[c]) else "?" for c in cols])`, [1, 2, 4]);
  add('m6', 'src/loadWH.py', 'py', `
        conn.commit()
        log.info("Loaded Gold layer from MinIO to SQL Server successfully.")
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()`, [1, 3, 4, 5]);

  add('m_guard', 'src/loadWH.py', 'py', `
            if FULL_REFRESH:
                if tables["fact_jobs"].empty:
                    log.warning("Gold fact_jobs is empty; skipping the full refresh so SQL Server is not wiped.")
                else:
                    clear_gold(cur)`, [2, 3, 5]);
  add('m_orphan', 'src/loadWH.py', 'py', `
    if not tables["fact_jobs"].empty and not tables["fact_job_skills"].empty:
        valid_jobs = set(tables["fact_jobs"]["job_id"].dropna())
        tables["fact_job_skills"] = tables["fact_job_skills"][
            tables["fact_job_skills"]["job_id"].isin(valid_jobs)
        ].copy()`, [2, 4]);

  add('polite_backoff', 'src/page_reader.py', 'py', `
def backoff_seconds(attempt: int, policy: FetchPolicy, retry_after: float | None) -> float:
    """Exponential backoff with jitter; a Retry-After from the server is never shortened."""
    wait = policy.backoff_base * (2 ** attempt) + random.uniform(0, policy.backoff_base)
    if retry_after is not None:
        wait = max(wait, retry_after)
    return wait`, [3, 4, 5]);
  add('polite_stop', 'src/page_reader.py', 'py', `
            if status not in RETRY_STATUSES and status < 500:
                raise Blocked(f"HTTP {status} from {url}")          # 403 and the like: do not retry
# …
        if wait > policy.backoff_cap:
            raise Blocked(f"the site asked to wait {wait:.0f}s (limit {policy.backoff_cap:.0f}s) at {url}")`, [1, 2, 4, 5]);

  add('airflow', 'airflow/dags/job_market_dag.py', 'py', `
with DAG(
    dag_id="job_market_daily",
    schedule="0 3 * * *",                 # every day at 03:00 (change here)
    catchup=False,
    max_active_runs=1,
    default_args={"retries": 1, "retry_delay": timedelta(minutes=10)},
) as dag:
    scrape_jooble = BashOperator(task_id="scrape_jooble", bash_command=f"{RUN} --sources jooble --scrape-only")
# …
    scrape_browser = BashOperator(task_id="scrape_browser_sites", bash_command=f"{RUN} --sources wuzzuf,forasna --scrape-only")
    browser_enabled >> scrape_browser
# …
        bash_command=f"{RUN} --skip-scrape",
        trigger_rule=TriggerRule.NONE_FAILED_MIN_ONE_SUCCESS,
    [scrape_jooble, scrape_browser] >> load_and_rebuild`, [3, 4, 5, 8, 10, 11, 13, 14]);

  return K;
})();
