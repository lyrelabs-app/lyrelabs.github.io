# Interface localization

## Store translations alongside the code that uses them

Each application and domain pack keeps its own `translations/` directory (or a custom directory declared via `translationsDir` in `lyrelabs.pack.ts`). English catalogues map complete English source strings as keys, with matching German translations maintained in the same repository while leaving filenames, user project content, protocol constants, and code identifiers untranslated.

| Message category | Owning directory |
| --- | --- |
| Shared commands, workspace navigation, and reusable controls | `core/translations/` |
| Bibliography cleaner, citation lookup, and `texlyre-viewers` tools | `texlyre/translations/` |
| Notebook cells, execution panels, and debugger controls | `codelyre/translations/` |
| PsychoPy import prompts and protocol warnings | `explyre/translations/` |
| Product taglines, custom documentation links, and host overrides | Host application `translations/` |

Place labels for shared controls inside `core/translations/` so every standalone application inherits them alongside its own pack, while the combined workbench keeps workbench-specific strings in `lyrelabs/translations/`. Render interface copy with `t()` (or `uiText()`), and pass deferred dialog text with `message(key, ...values)` or `uiMessage` so dialog services classify actions using stable keys while translating at display time. Write complete sentences, preserve positional (`{{0}}`) and named (`{{name}}`) placeholders, and rely on active locale plural suffixes (`_one`, `_other`, etc.) with values interpolated as plain text.

## Add a language

Name dictionaries with standard BCP 47 tags such as `pt-BR.json`, `ar.json`, or `az-Arab-IR.json`. For example, translating custom links from [Branding and privacy](../authentication.md#branding-and-privacy) into German uses this structure:

```json
{
    "Lab handbook": "Laborhandbuch",
    "Research data guide": "Leitfaden für Forschungsdaten",
    "Contact support": "Support kontaktieren"
}
```

English, German, Arabic and Simplified Chinese use a separate catalogue in each pack. Keep shared labels in the core catalogue and tool labels in the pack that provides the tool.

For a language specific to one app, list its locale in `appLocales` in `lyrelabs.pack.ts`. TeXlyre’s Spanish and Italian catalogues cover the shared interface, IDE and publication tools. Combined builds fall back to English for packs lacking that locale, and standalone builds omit locales without a matching catalogue. Translate documentation links by exact label text and privacy notices by plain paragraph text (without Markdown heading prefixes), updating dictionaries whenever privacy copy changes.

## Resolve competing translations

During composition, the build loads `core` first, installed packs in declaration order next, and the host application last. To adjust precedence among packs without altering pack order, configure `translationPriority` in `lyrelabs.app.ts`:

```ts
translationPriority: ['cadlyre', 'texlyre'],
```

Listed packs override unlisted packs (so `texlyre` wins over `cadlyre` above), while host overrides always win overall. List each pack ID at most once, omitting `core` and the host. Within a single contributor, regional catalogues override parent catalogues sharing the same script, remaining gaps fall back to English, and the browser downloads only the active locale JSON.

Run `npm run generate` and inspect `.lyrelabs/generated/translation-sources.json` and `translation-report.json` to review resolution order, overrides, in-scope missing keys, and out-of-scope fallbacks. Builds verify every required message and plural slot within scope and emit merged locale catalogues plus the `base-en.json` translator template under `dist/web/translations/` (and `dist/extension/translations/` when enabled).

## Register dynamic recipe labels

When a recipe constructs UI labels dynamically outside static manifests, add `scripts/i18n/contributions/<recipe-id>.mjs` in the owning pack exporting `collectMessages(add)` and calling `add(message, source)` for each label (as CADLyre does for import messages and feature titles). The build loads these hooks only when the corresponding recipe is installed.

## Translate counts

Keep the unsuffixed key as a fallback and supply locale-appropriate plural forms derived from `Intl.PluralRules` (`_one` and `_other` for English and German, or `_zero`, `_one`, `_two`, `_few`, `_many`, and `_other` for Arabic). The generated `base-en.json` lists every required slot for translators without appearing in the UI language menu. Pass the numeric count as `{{0}}` or `{{count}}` and keep all other placeholders intact (the zero, singular, and dual forms may omit the literal numeral when the wording expresses quantity directly).

## Select a language

Set `settings.language` in a [user data profile](../authentication.md#account-and-device-defaults) to a locale tag or `'auto'` for browser negotiation (explicit user choices override defaults). The shell updates document `lang` and `dir` automatically from the resolved script (including explicit script tags such as `az-Arab` and `az-Latn`). Style controls with CSS logical properties, wrap user-authored text in `dir="auto"` or `<bdi>`, keep timelines, source editors, and coordinate axes independent of interface mirroring, and check both narrow mobile and desktop widths.

## Check a change

Run `npm run i18n:full` inside the owning standalone application and again inside `lyrelabs/`, inspecting `.lyrelabs/generated/translations/` immediately afterward before another CLI command overwrites it, and edit source dictionaries directly.

| npm script | Purpose |
| --- | --- |
| `i18n:detect`, `i18n:preview` | Locate raw visible strings missing translation wrappers |
| `i18n:fix` | Preview auto-wrapped sources in `.lyrelabs/generated/` before copying reviewed edits back to source |
| `i18n:extract` | Scan components, manifests, and registries, writing `message-sources.json` and `logs/english-additions.json` |
| `i18n:catalogue`, `i18n:catalogue:check` | Compile the active registry and verify English presentation strings for all nodes, tools, models, viewers, settings, and reports |
| `i18n:validate`, `i18n:coverage` | Validate syntax, placeholders, and plural slots, reporting English fallbacks as coverage gaps |
| `i18n:missing` | Emit `logs/missing-keys.json` and fail on incomplete catalogues |
| `i18n:full` | Run extraction, detection, validation, coverage, and missing-key checks together |

For interpolated error templates, compare `logs/diagnostics.json` against the pack's `translations/diagnostics.json`, adding approved templates to both that list and locale dictionaries (unrecognized external errors display verbatim). Because static scans cannot always separate interface copy from project data inside dynamic expressions, verify dynamic messages live in each target language.
