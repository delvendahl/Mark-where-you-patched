# Mark where you patched

An interactive viewer for the Allen Mouse Brain Atlas (CCF v3) for **annotating
and recording coordinates** — for example, marking where you patched a cell.
Click anywhere on a coronal slice to read out the brain region and its CCF /
Bregma coordinates, record the point with an optional note, and export the
results as CSV / JSON / image / SVG.

> This tool is built on public data from the Allen Institute for Brain Science.
> It is an independent project and is **not affiliated with or endorsed by** the
> Allen Institute. See [NOTICE](NOTICE) for data attribution and terms.
## Our Paper

[BiorXiv](https://www.biorxiv.org/content/10.64898/2026.07.31.741703v1)

> **Mapping excitatory synaptic plasticity evoked by single-dose psilocybin in mice**  
> Ziming Li, Crystal Weber, Francesca Sellitti, Linda D Simmler
> doi: https://doi.org/10.64898/2026.07.31.741703

If you find this work useful, please cite:

> Li, Z., Weber, C., Sellitti, F., & Simmler, L. D. (2026).
> Mapping excitatory synaptic plasticity evoked by single-dose psilocybin in mice. bioRxiv.
> <https://doi.org/10.64898/2026.07.31.741703>


## Features

- Browse coronal slices of the Allen CCF (25 µm) average template with region contours
- Search brain regions by name or acronym
- Click to identify the region and read pixel / CCF (µm) / Bregma (mm) coordinates
- Record points with notes; edit and delete them in a table
- Export to CSV, JSON, image (PNG), and SVG; import previously exported JSON
- Multilingual UI (English / 中文 / Deutsch / Français / Italiano)

## Quick start

No build needed to *use* the app — just download the raw html file in the [Releases](https://github.com/Simmler-lab/Mark-where-you-patched/releases/tag/raw_html) and open the prebuilt, self-contained page:

```text
brain_atlas_viewer.html
```

Open it in a modern browser. It embeds all atlas data; an internet connection
is only needed the first time to load Plotly / three.js / pako from their CDNs.

## Building from source

The prebuilt HTML is generated from the Allen data with the Python pipeline:

```bash
pip install allensdk numpy scikit-image
python brain_atlas_viewer.py
```

This downloads the Allen CCF reference space via `allensdk`, caches per-slice
data under `atlas_cache/`, and injects `template.html` + `styles.css` +
`script.js` into a standalone `brain_atlas_viewer.html`.

The large atlas inputs (`*.nrrd`, `annotation/`, `atlas_cache/`) are **not
committed** to keep the repo small — see [.gitignore](.gitignore). They are
downloaded / regenerated automatically on first run.

## Repository layout

| Path | Description |
| --- | --- |
| `brain_atlas_viewer.html` | Prebuilt, self-contained app (ready to open) |
| `brain_atlas_viewer.py` | Build script: Allen data → standalone HTML |
| `template.html`, `styles.css`, `script.js` | Source templates injected by the build |
| `structures.json` | Allen structure ontology (region tree) |
| `manifest.json` | AllenSDK reference-space manifest |

## Data & license

- **Code** in this repository is released under the [MIT License](LICENSE).
- **Allen Institute atlas data** (structure ontology, reference/annotation
  volumes, and anything derived from them, including the data embedded in
  `brain_atlas_viewer.html`) is governed by the
  [Allen Institute Terms of Use](https://alleninstitute.org/legal/terms-use/),
  **not** the MIT license.

### How to cite the atlas data

Per the [Allen Institute Citation Policy](https://alleninstitute.org/legal/citation-policy/),
cite both the data resource and its primary publication:

> © 2017 Allen Institute for Brain Science. Allen Mouse Brain Common Coordinate
> Framework (CCFv3). Available from: <https://atlas.brain-map.org/>
>
> Wang, Q., Ding, S.-L., Li, Y., et al. (2020). The Allen Mouse Brain Common
> Coordinate Framework: A 3D Reference Atlas. *Cell*, 181(4), 936–953.e20.
> <https://doi.org/10.1016/j.cell.2020.04.007>

See [NOTICE](NOTICE) for full attribution details.
