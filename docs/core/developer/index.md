---
title: Developer reference
slug: /developer
sidebar_position: 1
---

# Developer guide

Use [Architecture](architecture.md) to find the module, recipe or plugin that implements the feature you want to change. Once you know where to make the change, check the relevant interface and run its tests.

## Desktop infrastructure

Use [Chelys hosts and recipes](chelys.md) to start a host and describe a runtime for the workspace. The [Chelys benchmarks](reference/chelys-benchmarks.mdx) show how to measure shared builds, typing and file transfers.

## Work on the application

1. Install dependencies in the target application directory with `npm ci` using Node.js 24 or later.
2. Run `npm run build:local` inside `lyrelabs` for the full workbench, or `npm run build` inside a standalone application directory.
3. Run the relevant [tests and contract checks](testing.md) for your edits.

Always run application npm scripts from the owning repository root. The full workbench combines cross-pack integration fixtures alongside each domain pack. When invoking `node tests/...`, `node scripts/...`, or Python maintenance scripts directly, run them inside `lyrelabs/.lyrelabs/generated/` after a build, remembering that `.lyrelabs/generated/` is disposable and regenerated on every build while all edits belong in the owning source repositories.

## Platform and contribution guides

| Goal | Guide |
| --- | --- |
| Understand core, recipe, and plugin ownership | [Architecture](architecture.md) |
| Add a computational or interactive operation | [Flow coverage](reference/flow-coverage.md) |
| Add a runtime or task backend | [Execution](execution.md) |
| Add a compiler for the IDE, Evaluation, and Flows | [Register a document compiler](execution.md#register-a-document-compiler) |
| Work with datasets, portable archives, or linked files | [Data and storage](data-and-storage.md) |
| Configure guest access, consent, and branding links | [Accounts and guest sessions](authentication.md) |
| Add a colour palette or responsive layout | [Layouts and palettes](themes.mdx) |
| Register a workspace plugin | [Plugins](reference/plugins.md) |
| Add a simulation provider or scientific viewer | [Simulation and viewers](reference/simulation-and-viewers.md) |
| Develop numerical model interoperability | [Numerical modelling](reference/numerical-modelling.md) |
| Inspect cross-app and per-app benchmarks | [Import compatibility](reference/import-compatibility.mdx), [Viewer compatibility](reference/viewer-compatibility.mdx), [Publication benchmarks](reference/publication-benchmarks.mdx), [Execution benchmarks](reference/execution-benchmarks.mdx), [Evaluation benchmarks](reference/evaluation-benchmarks.mdx) |
| Stage verified downloadable browser assets | [Asset downloads](reference/asset-downloads.md) |
| Build the documentation portal and generate captures | [Build the documentation](documentation.md) |
| Author a project walkthrough or example capture plan | [Project walkthroughs](project-walkthroughs.md) |
| Discover project commands and visual feedback APIs | [Project commands and visual feedback](chat-commands.md) |

## Reference contracts

Review [Resource limits](reference/resource-limits.md) before buffering or storing large assets, and check [Behaviour defaults](reference/behaviour-defaults.md) before changing timers, defaults, or interaction rules. Follow [UI standards](ui/standards.md), [Icon semantics](ui/icons.md), and the [icon dictionary](ui/icon-dictionary.csv) so new controls stay consistent across pages.

For workspace controls and step-by-step instructions, see the [user guide](../user/index.mdx).
