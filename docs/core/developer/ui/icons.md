# Icon semantics and registry

Select every icon from the shared registry (`core/src/workspace/icon-glyphs.ts`) by the user action it represents rather than its page location. Keeping glyph semantics and stroke geometry consistent allows users to recognize recurring actions across all workspace surfaces without re-reading tooltips.

## Semantic conventions

| Category | Expected glyph mapping |
| --- | --- |
| Workspace pages and plugins | Assign distinct glyphs to sibling pages and plugins: `explore`, `session`, `dataset`, `environment` (Environments), `protocol` (Experiments), `transform-vertex` (CAD), `circuit` (Circuits), `cpu` (Models), `chart` (Evaluation), `workflow` (Flows), `code` (IDE), `edit-file` (JupyterLite), `debug` (Tasks), `file` (Publication), `viewer-tools` (Document viewers), `chat` (Chat), `walkthrough` (Walkthroughs), and `plugin` (Plugins) |
| Navigation commands | Use the destination glyph for both the page and its resources. Choose `session` for Open session and Open design session, `workflow` for Open experiment flow and `environment` for Open Environments. Use `ActionMenu` to group variants of the same command. |
| Files and folders | Closed glyphs represent objects (`file`, `folder`), while open glyphs represent file and directory pickers (`open-file`, `open-folder`) |
| Saving and data transfer | Use `save` on every Save button (never mix `save` and `save-file` across primary save actions), `save-all` for Save all, `import` for Import, `upload` for sending bytes, `download` for fetching a file, and `export` for export choices. Use `share` for participant invitations and `cloud-upload` for publishing a dataset to remote storage. |
| Recurring utility actions | Pair every recurring command with its standard glyph (`refresh` for Refresh, `plus` for New or Create, `pencil` for Edit, `trash` for Delete, `search` for Search, `settings` for Settings) instead of unstyled text-only buttons |
| Duplication | Copy (`copy`) writes to the clipboard, while duplicate (`duplicate`) creates an independent managed resource |
| Storage and scope | Keep distinct glyphs for `dataset`, `project-local`, `project-remote`, `hard-drive` (browser storage), `cloud-storage` (remote storage), and `settings` (cogwheel) |
| Connections | `link` indicates links or references, `connect` indicates live external services, and `connector` indicates Flow graph edges |

Point closed disclosure chevrons toward the inline end of the line (right in LTR locales and left in RTL locales) and point open chevrons downward. Mirror navigation and dock icons to match the control they open or move, keep playback controls, execution icons, and physical coordinate axes direction-independent across locales, and use `panel-bottom` for the IDE execution pane.
