[![Global Liberty Index 2026.2. Map of 184 jurisdictions and five highest scores.](figures/global-2026.2.png)](https://mycroftroark.github.io/global-liberty-index/)

[![DOI 10.5281/zenodo.25167710](https://zenodo.org/badge/DOI/10.5281/zenodo.25167710.svg)](https://doi.org/10.5281/zenodo.25167710)

**Edition 2026.2 · 13 December 2026** · [17 evidence decisions](https://mycroftroark.github.io/global-liberty-index/data/CHANGES.csv) · [2026.1 archive on Zenodo](https://doi.org/10.5281/zenodo.25142918)

[Global rankings](https://mycroftroark.github.io/global-liberty-index/) · [Youth rankings](https://youth-rights-index.jmshp.chatgpt.site/) · [Standalone youth dataset](https://doi.org/10.5281/zenodo.25167772) · [Compare countries](https://mycroftroark.github.io/global-liberty-index/#compare/SGP,CHE) · [Methodology](https://mycroftroark.github.io/global-liberty-index/#method) · [Download 2026.2](https://mycroftroark.github.io/global-liberty-index/GLI_2026.2.zip)

**How freely can people live, work and use their property?** The Global Liberty Index compares 184 jurisdictions on a libertarian standard of negative liberty. It builds on Cato, Fraser and Heritage, giving more restrictions a separate score and testing specific acts against law and practice.

## What the index adds

| Freedom | Question | Share of the global score at full coverage |
| --- | --- | ---: |
| [Immigration and travel](https://mycroftroark.github.io/global-liberty-index/#global/immigration_score) | Can someone enter, accept a job and settle in another country? | 5% |
| [Firearm ownership](https://mycroftroark.github.io/global-liberty-index/#global/firearms_score) | How restrictive are ownership and carry laws, and how widespread is civilian ownership? | 5% |
| [Conscription](https://mycroftroark.github.io/global-liberty-index/#global/conscription_score) | Can the state compel service, and how regularly does it do so? | 3.5% directly through Personal |
| [Youth Rights Index](https://youth-rights-index.jmshp.chatgpt.site/) | When can young people work, control earnings, travel or live independently? | 10% |

The GLI weights Economic at 45%, Personal at 35% and Other liberties at 20%. Conscription also appears in Fraser’s labour series. The [Youth Rights Index](https://youth-rights-index.jmshp.chatgpt.site/) is the first global ranking devoted to young people’s legal autonomy across 24 areas of life. Its standalone score also enters the GLI.

[Global map (PNG)](figures/global-2026.2.png) · [Youth map (PNG)](figures/youth-2026.2.png)

<details>
<summary>How the GLI differs from Cato, Fraser and Heritage</summary>

- **Speech and information.** The GLI replaces the inherited media and expression composite with eight tests grounded in law and documented practice. General speech and publication are distinct. For example, Germany scores [3.000 on general peaceful expression](https://mycroftroark.github.io/global-liberty-index/#country/DEU/global/general_peaceful_expression) and [8.000 on publication and media](https://mycroftroark.github.io/global-liberty-index/#country/DEU/global/publication_media). Each link opens the underlying assessment.
- **Individual freedom and political institutions.** The GLI assigns no general points for democracy, free elections, cultural approval or equality of outcomes. The association score uses assembly, civil society entry and exit, and repression. It omits the HFI party component. The GLI also rebuilds rule of law and aggregates two movement series. Some inherited inputs still use expert assessments.
- **Equal treatment and coercion.** A universal prohibition can be perfectly equal. The GLI omits the HFI Relationships category, including its same-sex relationship, divorce and inheritance measures, and uses Fraser components without the gender adjustment. This choice leaves some genuine restrictions on private conduct outside the measured set.
- **Economic freedom.** Heritage’s tax and spending measures carry 15% and 23% of Economic. The other ten measures favour selected Fraser inputs. The property score uses Fraser 2C where available, with no independent reward for stricter intellectual property laws. [Inspect the sources for Singapore](https://mycroftroark.github.io/global-liberty-index/#country/SGP/global/economic_score).

[Source editions and methodology](https://mycroftroark.github.io/global-liberty-index/#method/sources) · [Detailed economic comparison](https://mycroftroark.github.io/global-liberty-index/#method/economy)

</details>

Open a country to inspect its evidence. Coverage shows how much weight has data. Sensitivity shows alternative rankings. Custom weights travel with the URL.

## Data and citation

Global Liberty Index (2026). *Global Liberty Index and Youth Rights Index 2026* (Version 2026.2) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.25167710

[Methodology](https://mycroftroark.github.io/global-liberty-index/data/METHODOLOGY.md) · [Data dictionary](https://mycroftroark.github.io/global-liberty-index/data/DATA_DICTIONARY.md) · [Edition report](https://mycroftroark.github.io/global-liberty-index/data/REPORT.md) · [Citation metadata](CITATION.cff) · [Data and sources](https://mycroftroark.github.io/global-liberty-index/#data)

The master ZIP includes both workbooks, nine CSV exports, research documentation, change records and a standard-library Python verifier. Unpack into an empty directory and run `python verify.py` there. Use ISO3 to join tables, including XKX for Kosovo. Source years vary. The [license](LICENSE) covers original GLI material only. See RIGHTS.md inside the archive for source credits and [NOTICE.txt](NOTICE.txt) for site assets.

## Run the reader

Use Python 3.10+ and Node 20+ from the repository root. No package installation, service keys or database are required.

```sh
python build.py
node test.js
python -m http.server 8000 --directory _site --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The builder verifies the master, projects source records into one file per jurisdiction and copies downloads byte for byte. The browser fetches evidence only when a country opens. The tests compare all default scores and ranks and three alternative models to the supplied results. The map uses simplified Natural Earth 1:50m boundaries in Equal Earth projection. Flags and fonts are self-hosted.

To reproduce the nine CSV tables, unzip the master and run `python verify.py --export ../gli-results` inside the extracted folder. Use an empty output directory.

## Maintain the series

The build verifies GLI_2026.1.zip by SHA-256 and runs update.py with evidence.py and YRI_Evidence.csv to produce GLI_2026.2.zip. The new archive includes the decision log and changes by value. To compare the editions, run `python verify.py --baseline ../GLI_2026.1.zip` inside the extracted 2026.2 folder beside the original archive. After publication, append doi and date-released to the root CITATION.cff and update the DOI badge. The builder checks these additions separately from the archived citation. Build in a clean checkout. Check any source schema or weighting changes against build.py and model.js, update edition-specific expected counts in test.js and run both checks. Never edit generated data in `_site`. Only use a trusted edition because the build runs its verifier.

To regenerate the optional share graphics, run `python figures.py` after building. It uses Pillow and Georgia and Arial font files in the directory specified by `GLI_FONTS` (default `C:/Windows/Fonts`). Update the graphics linked here for each edition. The site skips missing graphics.

GitHub Actions builds and tests each push to main before deploying the static files to Pages. Preserve each formal edition with a version tag, its exact master archive and checksums. Record any archive identifier only after issuance.

