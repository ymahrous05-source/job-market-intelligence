# Airflow (optional) - جدولة التحديث

**Do you need it?** No. `update.cmd` already does the whole job with one command. Airflow only adds *scheduling* (run every night by itself), *retries*, a *history of runs* and a web page (http://localhost:8080). It is a good "orchestration" slide for the project, but the project works without it.

**بالعربي:** مش لازم. `update.cmd` بيعمل كل حاجة. الـ Airflow بيضيف بس: تشغيل أوتوماتيك كل يوم، إعادة محاولة لو فشل، وصفحة بتوريك تاريخ كل تشغيل.

## Run it

1. In `.env` add a **SQL login** (Airflow runs in Linux, so Windows authentication is not possible):
   ```
   SQLSERVER_USER=your_sql_login
   SQLSERVER_PASSWORD=your_password
   ```
   and enable TCP/IP for SQL Server (SQL Server Configuration Manager > Protocols > TCP/IP, port 1433).
2. From the project folder:
   ```
   docker compose -f docker-compose.yml -f airflow/docker-compose.airflow.yml up -d --build
   ```
3. Open http://localhost:8080 (user `admin`; the password: `docker exec jobmarket-airflow cat /opt/airflow/standalone_admin_password.txt`).
4. Switch the DAG `job_market_daily` on. Run it once by hand with the play button to test.

## What it runs

`scrape_jooble` (API) and, only when you set the Airflow Variable `job_market_browser_scrapers = true`, `scrape_browser_sites` (Wuzzuf and Forasna need Chrome, which is not in the container). Then `load_and_rebuild` always runs. The tasks call `src/update_all.py`, so the performance page of the report fills in the same way.

> Honest note: the DAG and the Docker files were written to the Airflow 2.10 documentation but were **not run** by the author (no Docker in the build environment). If a step fails, the log of the task in the Airflow web page shows why; the most common causes are the SQL login, TCP/IP being off, or the MinIO password in `.env`.
