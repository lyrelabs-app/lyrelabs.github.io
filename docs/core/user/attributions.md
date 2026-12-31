---
title: Attributions
---

# Attributions

The [third-party notices](/downloads/third-party-notices.txt) include copyright statements, licence texts and acknowledgements for the documentation and the tools compiled with this edition. Both offline guides include the same file. For a standalone app, see `THIRD-PARTY-NOTICES.txt`, `licenses/` and the licence files beside each component in `vendor/`.

## Documentation and syntax highlighting

| Component | Credit |
| --- | --- |
| Documentation site | [Docusaurus](https://docusaurus.io/) and [React](https://react.dev/) by Meta Open Source and contributors, MIT |
| Code blocks | [Prism](https://prismjs.com/) and [Prism React Renderer](https://github.com/FormidableLabs/prism-react-renderer), MIT |
| Typst syntax | [Prism Typst](https://github.com/Mc-Zen/prism-typst) © 2024–2025 Mc-Zen, MIT. The site registers the grammar with Docusaurus. |
| BibTeX syntax | [PrismJS BibTeX](https://github.com/SaswatPadhi/prismjs-bibtex) by Saswat Padhi, MIT |
| Local search | [Docusaurus Search Local](https://github.com/easyops-cn/docusaurus-search-local) © 2020 优维科技, MIT |
| Browser examples | [TypeScript](https://github.com/microsoft/TypeScript), Apache 2.0, and [fflate](https://github.com/101arrowz/fflate), MIT |
| Interactive charts | [Plotly.js](https://github.com/plotly/plotly.js), MIT |

## LyreLabs and Explore

The 3D examples use [Three.js](https://threejs.org/) (MIT). The image viewer uses [OpenSeadragon](https://openseadragon.github.io/) (BSD 3-Clause), and video playback uses [hls.js](https://github.com/video-dev/hls.js/) (Apache 2.0). The gaze tools include work by the GNM Gaze Lab contributors (© 2026, MIT).

### SciLyre

- **Map viewer.** [Leaflet](https://leafletjs.com/) uses the BSD 2-Clause licence. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
- **Hubble eXtreme Deep Field.** [Original image](https://esahubble.org/images/heic1214a/) by NASA, ESA, G. Illingworth, D. Magee, and P. Oesch (University of California, Santa Cruz), R. Bouwens (Leiden University), and the HUDF09 Team. The viewer uses the scikit-image copy. See the [ESA/Hubble reuse terms](https://esahubble.org/copyright/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Crambin.** The molecular viewer uses the protein coordinates and bond records from [PDB entry 1CRN](https://doi.org/10.2210/pdb1CRN/pdb), available under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The labels identify the three disulfide bonds in the deposited structure.
- **Les Misérables.** Donald E. Knuth compiled the character coappearance data for [The Stanford GraphBase](https://www-cs-faculty.stanford.edu/~knuth/sgb.html). The example adds a layout and community assignments to the [NetworkX transcription](https://networkx.org/documentation/stable/reference/generated/networkx.generators.social.les_miserables_graph.html) (BSD 3-Clause).

### CADLyre and SimLyre

The CAD viewer uses [Open CASCADE Technology](https://dev.opencascade.org/license) under LGPL 2.1 with the Open CASCADE exception. [URDF Loader](https://github.com/gkjohnson/urdf-loaders) (Apache 2.0) loads robot descriptions. The simulation tools include [MuJoCo](https://github.com/google-deepmind/mujoco) (Apache 2.0) and code from [MuJoCo WASM](https://github.com/zalo/mujoco_wasm) (MIT).

### ExpLyre and MLyre

The hand-control example uses [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) (Apache 2.0). Models and training data have separate terms. Check the model card or dataset source before redistributing the files.

## TeXlyre

### Typesetting and document conversion

The LaTeX examples use [TeX Live](https://tug.org/texlive/) through [TeXlyre-BusyTeX](https://www.npmjs.com/package/texlyre-busytex) (AGPL 3.0). The bibliography examples use [BibLaTeX](https://ctan.org/pkg/biblatex) and [Biber](https://ctan.org/pkg/biber). The font examples use [Latin Modern](https://ctan.org/pkg/lm), [Libertinus](https://github.com/alerque/libertinus) and [Fira](https://github.com/mozilla/Fira). Check the licence for each TeX Live package and font you use.

The Typst examples use [Typst](https://typst.app/) through [TeXlyre’s distribution of typst.ts](https://www.npmjs.com/package/@texlyre/typst.ts). The HTML compiler uses [Typbase](https://www.npmjs.com/package/@typbase/engine). The [publishing guide](publishing.mdx) also uses [Pandoc](https://pandoc.org/) and [Asciidoctor.js](https://docs.asciidoctor.org/asciidoctor.js/latest/) for document conversion.

### Document templates

| Template | Source and credit |
| --- | --- |
| Appreciated Letter, Charged IEEE and Dashing Dept News | [Typst GmbH](https://github.com/typst/templates), MIT-0 |
| arXiv preprint | [George Kour](https://github.com/kourgeorge/arxiv-style), © 2020, MIT |
| Beamer Metropolis | [Matthias Vogelgesang](https://github.com/matze/mtheme), © 2015–2017, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Beamer Clean & Simple | [Karl-Ludwig Besser](https://github.com/klb2/beamer-presentation-template), © 2023, Apache 2.0 |
| ltx-talk Metropolis | TeXlyre Templates, © 2026, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), based on [Metropolis](https://github.com/matze/mtheme) |
| Touying Metropolis | [Touying Metropolis theme](https://github.com/touying-typ/touying/blob/main/themes/metropolis.typ) |
| IEEE conference paper | [IEEE conference templates](https://www.ieee.org/conferences/publishing/templates) |
| Rover Resume | Adapted from [Subidit’s Rover Resume](https://github.com/subidit/rover-resume), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Tufte handout and book layouts | [Kevin Godby, Bil Kleb and Bill Wood](https://github.com/Tufte-LaTeX/tufte-latex), © 2007–2015, Apache 2.0 |
| Video and audio in SVG | `video-svg` and `audio-svg`, © 2026, MIT |

### Editors and language support

The workspace adapts [Feather icons](https://github.com/feathericons/feather) by Cole Bemis and [Lucide icons](https://lucide.dev/license) by the Lucide contributors. See the MIT and ISC notices in the application’s `licenses/` directory.

[CodeMirror](https://codemirror.net/) uses the MIT licence. The PDF viewer uses [PDF.js](https://mozilla.github.io/pdf.js/) under Apache 2.0. Its character maps and standard fonts include separate Adobe, Foxit and Liberation notices.

TextMate grammars retain their individual licences in `vendor/grammars/`. The optional [LilyPond grammar](https://github.com/jeandeaual/vscode-lilypond-syntax) by Alexis Jeandeau is available under [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/).

## Services and trademarks

The names and marks in workspace screenshots identify the corresponding tools. The providers retain their respective trademarks.

| Integration | Credit |
| --- | --- |
| Windows downloads | Microsoft supplied the [Microsoft Store badge](https://apps.microsoft.com/badge). |
| Git hosting | [GitHub](https://github.com/logos), [GitLab](https://about.gitlab.com/press/), [Gitea](https://github.com/go-gitea/gitea/blob/main/LICENSE) and [Forgejo](https://forgejo.org/docs/latest/license/). The Gitea artwork credits the Gitea and Gogs authors. Caesar Schinas created the Forgejo logo under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). |
| Reference libraries | [Zotero](https://www.zotero.org/support/brand) is a trademark of the Corporation for Digital Scholarship. [OpenAlex](https://openalex.org/) and the [JabRef authors](https://github.com/JabRef/jabref/blob/main/LICENSE) provide their respective artwork. |
| Diagrams and text | [draw.io](https://www.drawio.com/trust/terms-of-use/) and diagrams.net are marks of draw.io Ltd. [Milkdown](https://github.com/Milkdown/milkdown/blob/main/LICENSE) and [TikZ Editor](https://github.com/DominikPeters/tikz-editor/blob/master/LICENSE) by Dominik Peters use the MIT licence. |
