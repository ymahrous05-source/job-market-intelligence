"""Daily refresh of the job-market warehouse.

    scrape_jooble ----\
                       >--> load_and_rebuild   (new files -> bronze -> silver -> gold -> SQL Server)
    scrape_browser ---/

* scrape_jooble     Jooble API (needs JOOBLE_API_KEY in .env).
* scrape_browser    Wuzzuf + Forasna need Google Chrome, which the container does not have. It runs only when the Airflow
                    Variable  job_market_browser_scrapers  is "true" (install Chrome in the image first), otherwise it is skipped.
* load_and_rebuild  always runs (even when a scraper failed) and loads every new file of data/.

Every task calls the same command line the team uses by hand (src/update_all.py), so Airflow adds scheduling, retries,
history and a web page, but no second copy of the logic.
"""
from __future__ import annotations

import os
from datetime import datetime, timedelta

from airflow import DAG
from airflow.models import Variable
from airflow.operators.bash import BashOperator
from airflow.operators.python import ShortCircuitOperator
from airflow.utils.trigger_rule import TriggerRule

PROJECT = os.environ.get("PROJECT_DIR", "/opt/project")
RUN = f"cd {PROJECT} && python src/update_all.py"

with DAG(
    dag_id="job_market_daily",
    description="Scrape the job sites, then rebuild bronze / silver / gold / SQL Server",
    start_date=datetime(2026, 1, 1),
    schedule="0 3 * * *",                 # every day at 03:00 (change here)
    catchup=False,
    max_active_runs=1,
    default_args={"retries": 1, "retry_delay": timedelta(minutes=10)},
    tags=["depi", "job-market"],
) as dag:
    scrape_jooble = BashOperator(task_id="scrape_jooble", bash_command=f"{RUN} --sources jooble --scrape-only")

    browser_enabled = ShortCircuitOperator(
        task_id="browser_scrapers_enabled",
        python_callable=lambda: Variable.get("job_market_browser_scrapers", default_var="false").lower() == "true",
    )
    scrape_browser = BashOperator(task_id="scrape_browser_sites", bash_command=f"{RUN} --sources wuzzuf,forasna --scrape-only")
    browser_enabled >> scrape_browser

    load_and_rebuild = BashOperator(
        task_id="load_and_rebuild",
        bash_command=f"{RUN} --skip-scrape",
        trigger_rule=TriggerRule.NONE_FAILED_MIN_ONE_SUCCESS,
    )
    [scrape_jooble, scrape_browser] >> load_and_rebuild
