[![Global Liberty Index 2026.2. Map of 184 jurisdictions and five highest scores.](figures/global-2026.2.png)](https://mycroftroark.github.io/global-liberty-index/)

[![DOI 10.5281/zenodo.25167710](https://zenodo.org/badge/DOI/10.5281/zenodo.25167710.svg)](https://doi.org/10.5281/zenodo.25167710)

**2026 edition · 184 jurisdictions**

The [web tables](https://mycroftroark.github.io/global-liberty-index/GLI_2026.2.zip) and the original Zenodo archive both carry the 2026.2 label. The [27 December tables (CSV bundle)](https://mycroftroark.github.io/global-liberty-index/GLI_2026.2_2026-12-27_tables.zip) added five earnings observations. The [first revision of 29 December 2026 UTC](https://mycroftroark.github.io/youth-rights-index/sources.html?status=revised) changes three grades for Albania, Hungary and Uzbekistan, with one additional source clarification. The [second review that day](https://mycroftroark.github.io/youth-rights-index/sources.html?status=provisions) documents 66 records, including [19 grade changes](https://mycroftroark.github.io/youth-rights-index/sources.html?status=adjusted). Compare the previous and current grades in [provisions.csv](provisions.csv). The earlier legal observations and original archive remain available. [Compare coverage and check the youth evidence](https://mycroftroark.github.io/youth-rights-index/#evidence).

[Global rankings](https://mycroftroark.github.io/global-liberty-index/) · [Youth rankings](https://mycroftroark.github.io/youth-rights-index/) · [Standalone youth dataset](https://doi.org/10.5281/zenodo.25167772) · [Compare countries](https://mycroftroark.github.io/global-liberty-index/#compare/SGP,CHE) · [Methodology](https://mycroftroark.github.io/global-liberty-index/#method) · [Download 2026.2](https://mycroftroark.github.io/global-liberty-index/GLI_2026.2.zip)

**How freely can people live, work and use their property?** The Global Liberty Index compares 184 jurisdictions on a libertarian standard of negative liberty. It builds on Cato, Fraser and Heritage, giving more restrictions a separate score and testing specific acts against law and practice.

[Does economic freedom go hand in hand with youth rights?](https://mycroftroark.github.io/youth-rights-index/economic-freedom.html) Compare the two rankings in 184 jurisdictions or [download the paired scores and coverage](https://mycroftroark.github.io/youth-rights-index/freedom-and-youth.csv). [Run the analysis in Colab](https://colab.research.google.com/github/MycroftRoark/youth-rights-index/blob/main/freedom-and-youth.ipynb).

[What the age of majority misses](https://mycroftroark.github.io/youth-rights-index/age-of-majority.html) examines how much legal autonomy young people have in jurisdictions with the same age of majority.

## What the index adds

| Freedom | Question | Share of the global score at full coverage |
| --- | --- | ---: |
| [Immigration and travel](https://mycroftroark.github.io/global-liberty-index/#global/immigration_score) | Can someone enter, accept a job and settle in another country? | 5% |
| [Firearm ownership](https://mycroftroark.github.io/global-liberty-index/#global/firearms_score) | How restrictive are ownership and carry laws, and how widespread is civilian ownership? | 5% |
| [Conscription](https://mycroftroark.github.io/global-liberty-index/#global/conscription_score) | Can the state compel service, and how regularly does it do so? | 3.5% directly through Personal |
| [Youth Rights Index](https://mycroftroark.github.io/youth-rights-index/) | When can young people work, control earnings, travel or live independently? | 10% |

The GLI weights Economic at 45%, Personal at 35% and Other liberties at 20%. Conscription also appears in Fraser’s labour series. The [Youth Rights Index](https://mycroftroark.github.io/youth-rights-index/) is the first global ranking devoted to young people’s legal autonomy across 24 areas of life. Its standalone score also enters the GLI.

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

## How much does the top ten depend on the weights?

Seven jurisdictions stay in the top ten when Economic, Personal and Other each receive one third of the weight. Luxembourg, Malta and Canada enter. Taiwan, Mauritius and Albania leave. Ireland ranks first under both sets of weights. The underlying observations are the same.

<details>
<summary>Reproduce the comparison with two CSV files and Python</summary>

Download the [global scores](https://mycroftroark.github.io/global-liberty-index/data/GLI_Global_Liberty_2026.csv) and [sensitivity results](https://mycroftroark.github.io/global-liberty-index/data/GLI_Sensitivity_2026.csv) from the same edition. For the exact 2026.2 files, use the [archived release](https://doi.org/10.5281/zenodo.25167710). Run this in the directory containing the CSV files. The rows are in different orders, so match them by `iso3`.

```python
import csv
from pathlib import Path

def ranks(filename, field):
    with Path(filename).open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    result = {r["iso3"]: int(r[field]) for r in rows}
    assert len(result) == len(rows) == 184
    return result

base = ranks("GLI_Global_Liberty_2026.csv", "global_rank")
equal = ranks("GLI_Sensitivity_2026.csv", "global_equal_categories_rank")
assert base.keys() == equal.keys()
for key in sorted(base, key=equal.get):
    if (base[key] <= 10) != (equal[key] <= 10):
        print(key, base[key], equal[key])
```

The columns are the jurisdiction code, published rank and equal-weight rank. The script prints only jurisdictions crossing the tenth-place boundary.

</details>

## Data and citation

Global Liberty Index (2026). *Global Liberty Index and Youth Rights Index 2026* (Version 2026.2) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.25167710

[Methodology](https://mycroftroark.github.io/global-liberty-index/data/METHODOLOGY.md) · [Data dictionary](https://mycroftroark.github.io/global-liberty-index/data/DATA_DICTIONARY.md) · [Citation metadata](CITATION.cff) · [Data and sources](https://mycroftroark.github.io/global-liberty-index/#data)

For the revised scores, cite the 29 December 2026 UTC web revision, second review. [Dated CSV bundle](https://mycroftroark.github.io/global-liberty-index/GLI_2026.2_2026-12-29_tables.zip) · [BibTeX](GLI_2026.2_2026-12-29.bib) · [Source for this revision](https://github.com/MycroftRoark/global-liberty-index/tree/6bf2f66af81713a8fd88ed519ae4e3da843796c9). CHANGES.csv in the archive records the cumulative decisions since 2026.1.

The master ZIP includes both workbooks, nine CSV exports, research documentation and a standard-library Python verifier. Unpack into an empty directory and run `python verify.py` there. Use ISO3 to join tables, including XKX for Kosovo. Source years vary. The [license](LICENSE) covers original GLI material only. See RIGHTS.md inside the archive for source credits and [NOTICE.txt](NOTICE.txt) for site assets.

## Run the reader

Use Python 3.10+ and Node 20+ from the repository root. No package installation, service keys or database are required.

```sh
python build.py
node test.js
python -m http.server 8000 --directory _site --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The builder verifies the master, projects source records into one file per jurisdiction and copies the data files byte for byte. The browser fetches evidence only when a country opens. The tests compare all default scores and ranks and three alternative models to the supplied results. The map uses simplified Natural Earth 1:50m boundaries in Equal Earth projection. Flags and fonts are self-hosted.

To reproduce the nine CSV tables, unzip the master and run `python verify.py --export ../gli-results` inside the extracted folder. Use an empty output directory.
