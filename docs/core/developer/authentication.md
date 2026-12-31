---
title: Accounts and guest sessions
---

# Accounts and guest sessions

Configure `auth` in the host application's `lyrelabs.app.ts`. By default the build combines Core's privacy notice with `assets/privacy-policy.md` from each installed pack. Give each section a level-two heading with the app name. Add the paragraphs to the pack's translations and put provider links on separate lines.

For a deployment with its own policy, set `auth.privacyPolicy.source` to a Markdown or HTML file. This replaces the combined text. Change the version when you revise the policy so returning guests can review it.

```ts
auth: {
    approvals: {
        login: { minimumAge: 16, privacy: true },
        registration: { minimumAge: 16, privacy: true },
        guest: { minimumAge: 16 },
    },
    privacyPolicy: {
        source: './assets/privacy-policy.md',
        version: '2026-12',
        requireConsentForGuest: true,
    },
    modes: {
        fullAccount: true,
        demo: { enabled: true, label: 'Open demo workspace' },
        guest: {
            enabled: true,
            label: 'Continue as guest',
            maxSessionMinutes: 120,
            warningMinutesBeforeExpiry: 10,
            allowUpgradeToAccount: true,
            disabledPlugins: ['chat'],
            disabledCapabilities: ['storage.remote', 'chelys.connect'],
            maxLocalStorageMB: 2,
        },
    },
},
```

## Account approvals

Each application sets independent acknowledgement rules for sign-in, account creation, and guest sessions (TeXlyre uses the profile shown above). Omitting a rule skips that check. Account imports follow `login` rules, guest upgrades follow `registration` rules, and guest privacy prompts read `privacyPolicy.requireConsentForGuest` alongside `privacyPolicy.version`. Selecting **Read policy** opens a modal without clearing form inputs, and the public anchor `<base-path>#privacy-policy` (such as `/texlyre/#privacy-policy`) works prior to sign-in. Minimum-age checks record self-declaration only and never collect dates of birth.

## Demo workspace

Set `demo.enabled` to offer a demo on the sign-in screen. Without a template, `#local` opens an accountless workspace. To supply project files, set `seedTemplateId` to an entry in the same-origin catalogue, such as `solar-notebook` in TeXlyre. The demo opens the project's guide unless the visitor finished it or selected **Don’t show again**.

The browser stores a separate working copy for each app, template and mode. Visitors can restore the original files under **Settings → General → Projects**. Set `resetOnReload: true` for a fresh copy on every reload. Close duplicate demo tabs before resetting.

Use `initialViews` to select a starting file or request exploration on the first live connection. For example, the LyreLabs demo sets `live: { startExploration: true }`. The camera still requires permission. Only enable automatic runs for trusted templates. A read-only demo disables editing controls, but plugins still run and manage their caches.

## Session lifecycle

Demo mode runs without an account, whereas guest mode allocates a temporary project library with a unique owner ID after presenting storage rules and any required privacy consent (re-prompting returning guests whenever `privacyPolicy.version` changes). When the session timer expires or the user chooses to upgrade (requiring both `fullAccount` and `allowUpgradeToAccount`), upgrading preserves the guest owner ID, project links, local file revisions, and preferences while keeping Chelys pairing and password-encrypted secrets unavailable to guests prior to upgrade.

Omitting `maxSessionMinutes` defaults guest sessions to 24 hours (`null` disables expiry), while `warningMinutesBeforeExpiry` defaults to 10 minutes (`0` suppresses the warning). Ending or expiring a guest session purges that guest's account record, project catalogue, settings, scientific datasets, model files, file revisions, recordings, and evaluation reports from browser storage while leaving collaboration rooms, external device folders, and shared application caches intact. Storage errors can interrupt cleanup, so shared kiosks still require an OS or browser profile reset policy. `maxLocalStorageMB` bounds localStorage data (settings, project metadata, recipe preferences), while IndexedDB uses the browser quota. `disabledPlugins` and `disabledCapabilities` enforce client-side UI and runtime gates without substituting for server-side access control.

## Branding and privacy

Configure documentation links in `branding.docs` and footer links in `branding.footer.links` using `{ label, href }` objects whose labels exist in your translation catalogues. Both sets of links and the compiled privacy policy appear on the sign-in screen and under **Settings > About**. Ensure the privacy policy accurately documents the storage backends, collaboration providers, and external endpoints enabled in your deployment.

Set `branding.assetsDir` relative to the application root and provide a square SVG favicon, 192 px and 512 px install PNGs, and paired light/dark wordmarks and compact brand marks. Packs can also ship extra static assets via `assets.staticDirs` in `lyrelabs.pack.ts`.

```ts
branding: {
    assetsDir: './assets/application',
    icons: {
        faviconSvg: 'favicon.svg',
        icon192: 'icon-192.png',
        icon512: 'icon-512.png',
        logoDark: 'brand-logo-dark.svg',
        logoLight: 'brand-logo-light.svg',
        brandIconDark: 'brand-icon-dark.svg',
        brandIconLight: 'brand-icon-light.svg',
    },
    docs: [
        { label: 'Lab handbook', href: 'https://example.org/handbook/' },
        { label: 'Research data guide', href: 'https://example.org/data/' },
    ],
    footer: {
        links: [{ label: 'Contact support', href: 'mailto:support@example.org' }],
        poweredByCore: false,
    },
},
```

Translate custom link labels in the application's [translation catalogues](reference/localization.md), then rebuild and verify light and dark themes across sign-in, the project dashboard, and the workspace header.

## Account and device defaults

Define `userdataProfiles` in `lyrelabs.app.ts` using one shared schema across the workbench and standalone apps. Object properties merge field by field (so setting a palette preserves layout and chat defaults), while arrays replace earlier arrays in full.

| Layer | Applied when |
| --- | --- |
| `default` | Every launch |
| `local` | Build selects the local profile |
| `mobile` | Device matches `mobileMedia` on startup |
| `localMobile` | Both local profile and mobile viewport match |
| `userdata.local.json` | Host serves this public overlay with `enableLocalOverrides` enabled |
| `userdata.local.mobile.json` | Host serves this public overlay with `enableLocalOverrides` enabled on mobile |

Later matching layers win per field. Setting `layout: 'auto'` follows window resizes without mutating saved account preferences, whereas an explicit layout stays locked.

```ts
userdataProfiles: {
    envPrefix: 'LYRELABS_',
    enableLocalOverrides: true,
    mobileMedia: '(max-width: 768px)',
    default: {
        version: '2.0.0',
        settings: {
            language: 'auto',
            'lyrelabs-workspace': { theme: 'dark', layout: 'auto' },
            'plugin.ide.editor-font-size': 14,
            'plugin.ide.languages.latex.math-preview': 'hover',
            'plugin.ide.languages.typst.typst.save': false,
            'lyrelabs-compilers': {
                busytex: { format: 'pdf', options: { engine: 'xetex', cache: 'reuse' } },
                'browser.typst': { format: 'pdf', options: { pdfTags: true } },
            },
        },
        properties: {
            'lyrelabs-workspace:global': { page: 'ide' },
            'lyrelabs-docks:global': { navigation: { width: 240 } },
            'lyrelabs-preview:global': { continuous: true, fps: 5 },
        },
        secrets: [],
        records: {},
    },
    local: { settings: { 'collab-signaling-servers': 'ws://localhost:4444' } },
    mobile: {
        settings: { 'plugin.ide.editor-font-size': 16 },
        properties: { 'lyrelabs-sidebarExpanded:global': false },
    },
    localMobile: { settings: { 'plugin.ide.editor-word-wrap': true } },
},
```

Select the local profile by setting `useLocal: true` or passing `<ENV_PREFIX>USERDATA_PROFILE=local` at build time (such as `TEXLYRE_USERDATA_PROFILE=local`), independently of the CLI `--local` flag for sibling checkouts.

### Find the available keys

Run `npm run generate` in the target application and inspect `.lyrelabs/generated/userdata.json`, `userdata.mobile.json`, `userdata.local.json`, and `userdata.local.mobile.json` to see every resolved key contributed by enabled plugins, languages, recipes, and compilers before host overlays run. Copy only the specific keys you wish to override into your profile.

Plugin preferences follow `plugin.<plugin-id>.<setting-id>` and disappear automatically when their plugin is excluded. `lyrelabs-docks:global` sets default `width`, `height`, `collapsed`, and `pinned` values per dock ID (`navigation`, `ide-explorer`, `ide-output`, `explore-datasets`), subject to panel size bounds and per-project overrides. `lyrelabs-preview:global` configures `continuous`, MIME-specific overrides like `continuousByMime: { 'application/pdf': false }`, and `zoom` (`0.25` to `4`). `lyrelabs-explore:global` configures timeline and viewport layout, `lyrelabs-workspace:global.recipeProperties` stores recipe preferences, `lyrelabs-compilers` sets initial browser compiler formats and options without bypassing execution permissions, `language` accepts an installed locale ID or `'auto'`, and `lyrelabs-network` initializes offline policy on unconfigured browsers.

### Override a deployment

Place `userdata.local.json` or `userdata.local.mobile.json` alongside the deployed `index.html`, or stage them at build time from the app root or via `<ENV_PREFIX>USERDATA_JSON` and `<ENV_PREFIX>USERDATA_MOBILE_JSON` (environment variables take precedence over root files). Both files are excluded from offline precaching and fetched without HTTP caching, and setting `enableLocalOverrides: false` disables both fetches.

```json
{
    "version": "2.0.1",
    "settings": {
        "collab-signaling-servers": "wss://signaling.example.org",
        "lyrelabs-workspace": { "theme": "light" }
    },
    "properties": {
        "lyrelabs-sidebarExpanded:global": false
    },
    "forceUpdate": {
        "settings": ["collab-signaling-servers"],
        "properties": []
    },
    "secrets": [],
    "records": {}
}
```

Builds reject unknown public keys, invalid types, and non-empty `secrets` or `records`. Missing or malformed runtime overlays degrade safely to compiled layers, and unknown runtime fields are ignored. Because every bundled profile is publicly readable in client assets, never place passwords, API tokens, personal data, or private keys in profiles.

### Update existing accounts

Existing users keep their saved preferences unless a key appears in `forceUpdate` alongside an incremented `version` string, which applies the new default once and then keeps subsequent user edits for that version. Keep `version` aligned across desktop and mobile layers to prevent repeated migrations across devices. Eligible forced keys cover account settings, plugin setting IDs, `lyrelabs-disabled-plugins-v2`, `lyrelabs-notification-levels`, `lyrelabs-workspace`, `lyrelabs-workspace:global`, and `lyrelabs-sidebarExpanded:global` (forcing an object key replaces that entire object while project files, device settings, and private stores stay untouched).
