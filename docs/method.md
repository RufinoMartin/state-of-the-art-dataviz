# Streamgraph · method and sources

For the other exhibits, see [Collection checks and examples](collection.md) and the case-specific **Data & sources** panels.

## Read the picture

Each case has five mutually exclusive categories and equally spaced reporting periods. Months are displayed as units, not adjusted for the number of days. A period's count determines the vertical thickness at the centre of its slot. The renderer starts the upper boundary half the total above the centre line. Each band starts where the preceding one ends. The order and overall scale stay fixed when the window changes. Focusing one series is a different view: the baseline becomes zero and the vertical scale is fitted to that series' full-period peak.

The renderer interpolates each thickness using cubic curves with slope limiting at extrema, then stacks the resulting boundaries. Short flat end caps fill the two outer half slots. Contour lines are texture, not observations. The paths are not a continuous estimate: read values at the labelled observations. The exact table and rankings sum original counts inside the inclusive window, never path areas. Equal totals share a rank. A pin is an inspection, not a filter. Selecting a pin outside the current range resets the window; isolated series do not remove other categories from the denominator.

## Observations and limitations

**National parks · published.** Pamela Ziesler, 2026, *NPS Visitor Use Statistics Data Package, 2025*, National Park Service, DOI 10.57830/2317666. Accessed 24 December 2026. The package is marked CC0 1.0.[1][2] The reviewed file is `Main_Data.csv` (not the state file). Select `Year=2025`, `Statistic=TRV` (recreation visits), park codes `ACAD, YELL, ZION, JOTR, EVER` and months 1–12. The retained extract includes the full input's SHA-256. `python -B src/visuals/streamgraph/cases/parks/prepare.py` is an optional, networked, read-only comparison against the frozen file; it does not run on build. Stop on any difference and review the edition before changing the extract. The developer-only `--create` mode refuses to overwrite an existing extract.

These five parks illustrate different seasons; they are not the national top five. Visits need not represent distinct people. Estimation practice and counting procedures vary.[3] Cross-checks: annual values for Zion, Yellowstone and Acadia, plus the July Yellowstone count, agree with the agency’s separate publications.[4][5] This is reconciliation with the same publisher, not independent measurement.

**LLM usage · synthetic v1.** Each completed call contributes output tokens to one workload. The fixture uses a weekly profile, quieter weekends, a reporting cycle and additional Code assist demand from 15 April. Values are in whole millions. The comparison uses the preceding window of equal length when it exists. Output is neither all billable tokens nor a proxy for unique users.

**Bank support · synthetic v1.** Tickets by arrival hour and primary issue. A fixed baseline and two bell-shaped peaks per issue are rounded to integer tickets. The morning and evening windows are equally long. The leading issue changes from account access to card payments. Handling times and staffing requirements are not observed.

## Credits and boundaries

The paired graphic was inspired by Tamás Varga's *Flood Phenomena in Europe*, via Dataviz Inspiration.[6][7] The centred layout follows a documented stacking convention.[8] No original images, workbooks, fonts, library code or upstream demonstration data are bundled. The portfolio uses browser APIs, Python standard library and Node's built-in test runner. No external package, install hook, CDN, tracker or runtime data service is required. The one-file build uses an explicit allowlist and a script hash. The local preview serves only the built page on IPv4 loopback. External references open only when selected. The CC0 designation applies to the NPS dataset, not the portfolio code.

Before adding any package, document the gap and fallback. Check official ownership, exact version, rights, source against published artifact, integrity and attestations, malware scan and advisories for direct and transitive components. Inspect hooks before execution in isolation, lock versions, and block if unresolved. Repeat on updates. No scan proves absence of malware.

## Sources

1. [NPS edition and CC0 licence](https://irma.nps.gov/DataStore/Reference/Profile/2317666)
2. [NPS metadata and measure codes · XML](https://irma.nps.gov/DataStore/DownloadFile/756961?Reference=2317666)
3. [NPS visitor use methods](https://www.nps.gov/subjects/socialscience/visitor-use-statistics-dashboard.htm)
4. [Annual visitation release](https://home.nps.gov/orgs/1207/03-13-26-2025-visitation-statsitics.htm/index.htm)
5. [July Yellowstone release](https://www.nps.gov/yell/learn/news/25016.htm)
6. [Varga · Tableau Public](https://public.tableau.com/app/profile/tam.s.varga/viz/FloodPhenomenainEurope/FloodPhenomenainEurope)
7. [Dataviz Inspiration · gallery entry 142](https://www.dataviz-inspiration.com/?viz=142)
8. [D3 · stacking offsets](https://d3js.org/d3-shape/stack)