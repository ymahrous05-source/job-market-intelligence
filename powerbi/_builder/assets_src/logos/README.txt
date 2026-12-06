Real logos for the Cover page
=============================
Copy the logo files into this folder, named exactly (png, jpg or webp; a transparent or white background is best):

  data sources : wuzzuf  jooble  forasna  bayt
  tools        : python  docker  minio  sqlserver  powerbi  airflow

Then close Power BI, double-click  powerbi\add_logos.cmd  (or run  python apply_logos.py  from _builder) and open JobMarket.pbip again.
A tile without a file shows the name in plain type. The glow colours of the Cover background are taken from the logos in this folder,
so a new logo also changes the background a little.

The six tool logos that ship here were drawn from the open icon sets Iconify "logos", devicon and Simple Icons
(logos and trademarks belong to their owners and are shown only to name the tools the project uses).
The four job-site logos (Wuzzuf, Jooble, Forasna, Bayt) were supplied by the project team; the Forasna one is cropped from a banner, so replace it with a sharper file when you have one.

Optional portrait: forasna_man.png (the man from the Forasna banner) is shown in the Forasna tile next to the logo. Delete the file to show the logo alone.
The same logos are redrawn as small header chips (chip_<key>.png) on the other pages.
