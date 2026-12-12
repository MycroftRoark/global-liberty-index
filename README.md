# Global Liberty Index & Youth Rights Index

[Explore Global Liberty](https://mycroftroark.github.io/global-liberty-index/) · [Explore Youth Rights](https://mycroftroark.github.io/global-liberty-index/#youth) · [Compare jurisdictions](https://mycroftroark.github.io/global-liberty-index/#compare/IRL,TON) · [Download edition 2026.1](GLI_2026.1.zip)

**How much freedom does a person actually have?** The Global Liberty Index measures the freedom to act peacefully, exercise control over one's body and property, and associate voluntarily in 184 jurisdictions. Its libertarian standard applies to young people as well as adults.

Economic freedom alone cannot tell us whether someone can leave home, work independently, criticize the government, move across a border or refuse compulsory service. The Global Liberty Index extends the comparative work of Fraser, Heritage and Cato with independent legal assessments and makes those choices visible down to the individual indicator.

## Two indices, one edition

- **Global Liberty** weights economic freedom at 45%, personal freedom at 35% and other liberties at 20%. Youth Rights contributes 10% of the whole where all components are observed.
- **Youth Rights** combines 24 legal facets with eight core inputs, weighted 70/30. The same model appears in both workbooks.
- **Freedom of expression and information** breaks the question into eight tests. Follow the evidence from a score through the assessment to its sources.

Open a country to inspect the evidence. Switch the table to Coverage or Sensitivity to examine missing observations. An observed zero stays in the model. Missing values have no weight. Custom scenarios are shareable via the URL and never overwrite published results.

## Data and citation

Global Liberty Index (2026). *Global Liberty Index and Youth Rights Index* (Version 2026.1) [Data set]. https://github.com/MycroftRoark/global-liberty-index

[Methodology](https://mycroftroark.github.io/global-liberty-index/data/METHODOLOGY.md) · [Data dictionary](https://mycroftroark.github.io/global-liberty-index/data/DATA_DICTIONARY.md) · [Edition report](https://mycroftroark.github.io/global-liberty-index/data/REPORT.md) · [Citation metadata](CITATION.cff) · [Data and sources](https://mycroftroark.github.io/global-liberty-index/#data)

The master ZIP includes both workbooks, nine CSV exports, research documentation, change records and a standard-library Python verifier. Unpack into an empty directory and run `python verify.py` there. Use ISO3 to join tables, including XKX for Kosovo. Source years vary. The [license](LICENSE) covers Global Liberty Index-original material only. See RIGHTS.md inside the archive for source credits and [NOTICE.txt](NOTICE.txt) for site assets.

## Run the reader

Use Python 3.10+ and Node 20+ from the repository root. No package installation, service keys or database are required.

```sh
python build.py
node test.js
python -m http.server 8000 --directory _site --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The builder verifies the master, projects source records into one file per jurisdiction and copies downloads byte for byte. The browser fetches evidence only when a country opens. The tests compare all default scores and ranks and three alternative models to the supplied results. The map uses simplified Natural Earth 1:50m boundaries in Equal Earth projection. Flags and fonts are self-hosted.

## Maintain the series

The only data source is the versioned GLI ZIP. For a new edition, replace that archive, mirror its CITATION.cff and LICENSE at the root, and update the edition references above. Build in a clean checkout. Check any source schema or weighting changes against build.py and model.js, update edition-specific expected counts in test.js and run both checks. Never edit generated data in `_site`. Only use a trusted edition because the build runs its verifier.

GitHub Actions builds and tests each push to main before deploying the static files to Pages. Preserve each formal edition with a version tag, its exact master archive and checksums. Record any archive identifier only after issuance.
