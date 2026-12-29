// docs/core/plugins/lyrelabs-runtime/index.cjs
// Unified Docusaurus plugin staging the LyreLabs browser API (Explore viewers,
// IDE file previews, and browser compilers/typesetters) into static/runtime/lyrelabs/.
const { existsSync } = require('node:fs');
const { cp, mkdir, readFile, rm, writeFile } = require('node:fs/promises');
const { dirname, join, relative, resolve } = require('node:path');
const ts = require('typescript');

async function stageModules(app, target, entries) {
    const visited = new Set();
    async function stage(file) {
        if (visited.has(file) || !existsSync(file)) return;
        visited.add(file);
        const rel = relative(app, file);
        if (rel.startsWith('..')) return;
        const dest = join(target, rel);
        await mkdir(dirname(dest), { recursive: true });
        await cp(file, dest);
        if (!/\.(?:m?js)$/.test(file)) return;
        const text = await readFile(file, 'utf8');
        const imports = ts
            .preProcessFile(text, true, true)
            .importedFiles.map((entry) => entry.fileName);
        for (const [, worker] of text.matchAll(
            /new URL\(['"]([^'"]+\.m?js)['"],\s*import\.meta\.url\)/g,
        ))
            imports.push(worker);
        for (const [, dyn] of text.matchAll(/import\(\s*['"]([^'"]+\.m?js)['"]\s*\)/g))
            imports.push(dyn);
        for (const name of imports) {
            if (name.startsWith('.') && /\.(?:m?js)$/.test(name))
                await stage(resolve(dirname(file), name));
        }
    }
    for (const entry of entries) await stage(join(app, entry));
}

function resolveAppRoot(siteDir) {
    const candidates = [
        process.env.LYRELABS_DOCS_RUNTIME_ROOT,
        process.env.LYRELABS_APP_ROOT &&
            join(process.env.LYRELABS_APP_ROOT, '.lyrelabs/generated/app'),
        resolve(siteDir, '../lyrelabs/.lyrelabs/generated/app'),
        resolve(siteDir, '../texlyre/.lyrelabs/generated/app'),
    ].filter(Boolean);
    return candidates.find((dir) => existsSync(join(dir, 'src/embed/docs-api.js')));
}

module.exports = function lyrelabsRuntime({ siteDir }) {
    return {
        name: 'lyrelabs-runtime',
        async loadContent() {
            const app = resolveAppRoot(siteDir);
            const target = join(siteDir, 'static/runtime/lyrelabs');
            await rm(target, { recursive: true, force: true });
            await mkdir(target, { recursive: true });

            const shared = process.env.LYRELABS_DOCS_SHARED_RUNTIME === '1';
            const result = {
                appPath: shared ? new URL(process.env.LYRELABS_APP_URL).pathname : null,
                ready: false,
                compilers: [],
                viewers: [],
                hasTypeScript: false,
            };

            // Stage standalone TypeScript compiler for isolated JS/TS code blocks.
            const tsSource = require.resolve('typescript/lib/typescript.js');
            if (existsSync(tsSource)) {
                await mkdir(join(target, 'vendor'), { recursive: true });
                await cp(tsSource, join(target, 'vendor/typescript.js'));
                result.hasTypeScript = true;
            }

            if (!app) return result;

            // Stage unified docs-api.js and its complete ESM dependency graph (all compilers + 24 viewports).
            if (!shared) await stageModules(app, target, ['src/embed/docs-api.js']);

            // Stage compiler vendor assets that exist in the compiled app.
            const compilerChecks = [
                [
                    'latex',
                    'browser.busytex',
                    'vendor/simulation/texlyre-busytex',
                    ['busytex.wasm', 'runner.js'],
                ],
                ['typst', 'browser.typst', 'vendor/typst', ['runtime.mjs', 'compiler.wasm', 'fonts.json']],
                ['pandoc', 'browser.pandoc', 'vendor/pandoc', []],
                ['asciidoctor', 'browser.asciidoctor', 'vendor/asciidoctor', []],
            ];
            for (const [lang, id, assetDir, required] of compilerChecks) {
                const srcDir = join(app, assetDir);
                if (
                    existsSync(srcDir) &&
                    required.every((file) => existsSync(join(srcDir, file)))
                ) {
                    if (!shared) await cp(srcDir, join(target, assetDir), { recursive: true });
                    result.compilers.push(lang);
                    if (lang === 'pandoc') {
                        result.compilers.push('markdown', 'quarto', 'djot', 'asciidoc');
                    }
                    if (lang === 'asciidoctor' && !result.compilers.includes('asciidoc')) {
                        result.compilers.push('asciidoc');
                    }
                }
            }
            // Deduplicate enabled compiler language tags.
            result.compilers = [...new Set(result.compilers)];

            // Stage viewer vendor assets (Leaflet, Plotly, Three/mesh, OpenSeadragon, PDF.js, etc.) if present.
            for (const asset of [
                'vendor/leaflet',
                'vendor/plotly-strict.min.js',
                'vendor/mesh-asset-scene.mjs',
                'vendor/simulation-scene.mjs',
                'vendor/urdf-scene.mjs',
                'vendor/dxf-parser.mjs',
                'vendor/fzstd.mjs',
                'vendor/openseadragon',
                'vendor/hls.min.js',
                'vendor/pdf.mjs',
                'vendor/pdf.worker.mjs',
                'vendor/cmaps',
                'vendor/standard_fonts',
            ]) {
                const from = join(app, asset);
                if (!shared && existsSync(from)) {
                    await cp(from, join(target, asset), { recursive: true });
                }
            }

            // Stage scoped LyreLabs theme tokens, control primitives, and viewport CSS
            // so Explore & IDE viewers match the real application in both light and dark modes
            // without leaking rules into the surrounding Docusaurus chrome.
            const keyframes = [];
            const extractKeyframes = (css) => {
                let out = '';
                let i = 0;
                while (i < css.length) {
                    const idx = css.indexOf('@keyframes', i);
                    if (idx < 0) {
                        out += css.slice(i);
                        break;
                    }
                    out += css.slice(i, idx);
                    const open = css.indexOf('{', idx);
                    if (open < 0) {
                        out += css.slice(idx);
                        break;
                    }
                    let depth = 1;
                    let j = open + 1;
                    for (; j < css.length && depth > 0; j++) {
                        if (css[j] === '{') depth++;
                        else if (css[j] === '}') depth--;
                    }
                    keyframes.push(css.slice(idx, j));
                    i = j;
                }
                return out;
            };

            const coreStyles = [
                resolve(app, '../src/styles'),
                resolve(siteDir, '../core/src/styles'),
            ].find((dir) => existsSync(dir));
            const coreThemes = [
                resolve(app, '../packages/themes'),
                resolve(siteDir, '../core/packages/themes'),
            ].find((dir) => existsSync(dir));

            const cssChunks = [];
            if (coreStyles) {
                const varsPath = join(coreStyles, 'shared/variables.css');
                if (existsSync(varsPath)) {
                    const varsCss = (await readFile(varsPath, 'utf8')).replace(
                        /:root\b/g,
                        '.lyre-viewer-host',
                    );
                    cssChunks.push(varsCss);
                }
            }
            if (coreThemes) {
                const lightTokens = join(coreThemes, 'palette-light/tokens.css');
                const darkTokens = join(coreThemes, 'palette-dark/tokens.css');
                if (existsSync(lightTokens)) {
                    cssChunks.push(
                        (await readFile(lightTokens, 'utf8')).replace(
                            /:root\.light\b/g,
                            '.lyre-viewer-host',
                        ),
                    );
                }
                if (existsSync(darkTokens)) {
                    cssChunks.push(
                        (await readFile(darkTokens, 'utf8')).replace(
                            /:root\b/g,
                            "html[data-theme='dark'] .lyre-viewer-host",
                        ),
                    );
                }
            }

            const scopedBodies = [
                `
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
.actions, .control-group, .between, .transport {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: var(--gap);
    flex-wrap: wrap;
    min-width: 0;
    max-width: 100%;
}
.between { justify-content: space-between; }
.muted { color: var(--muted); }
.check-control, .inline-control {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: var(--small-font);
    color: var(--text);
}
.check-control input { margin: 0; flex: none; accent-color: var(--accent); }
input:is([type="checkbox"], [type="radio"], [type="range"]) { accent-color: var(--accent); }
`,
            ];
            if (coreStyles) {
                for (const rel of [
                    'shared/buttons.css',
                    'shared/icons.css',
                    'shared/forms.css',
                    'shared/menus.css',
                    'shared/selection-controls.css',
                    'components/scientific.css',
                    'components/viewer.css',
                ]) {
                    const file = join(coreStyles, rel);
                    if (existsSync(file)) {
                        scopedBodies.push(extractKeyframes(await readFile(file, 'utf8')));
                    }
                }
            }

            cssChunks.push(keyframes.join('\n'));
            cssChunks.push(
                `.lyre-viewer-host {\n    display: flex;\n    flex-direction: column;\n    font-family: var(--ifm-font-family-base);\n    font-size: var(--body-font);\n    color: var(--text);\n    background: var(--bg);\n${scopedBodies.join('\n')}\n}`,
            );
            cssChunks.push(`
.lyre-viewer-host > .research-viewport,
.lyre-viewer-host > .spatial-viewport,
.lyre-viewer-host > .viewer-stage,
.lyre-viewer-host > .graph-viewport-plot,
.lyre-viewer-host > .lyre-docs-table-viewer {
    flex: 1 1 0;
    width: 100%;
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
}
.lyre-viewer-host > .research-viewport > .research-viewport-surface,
.lyre-viewer-host > .research-viewport > .spatial-scene-surface,
.lyre-viewer-host > .spatial-scene-surface {
    flex: 1 1 0;
    min-height: 0;
}
.lyre-viewer-host .spatial-camera-tools {
    opacity: 0.92;
    pointer-events: auto;
}
.lyre-viewer-host .spatial-camera-tools :is(button, summary) {
    background: var(--panel);
    color: var(--text);
    border: 1px solid var(--line);
}
.lyre-viewer-host .spatial-camera-tools :is(button, summary):hover {
    border-color: var(--accent);
    color: var(--accent);
}
`);
            await writeFile(join(target, 'viewer.css'), cssChunks.join('\n'), 'utf8');

            // Discover registered viewport IDs from the staged recipe viewports.
            const bundledPath = join(app, 'src/catalogue/generated/bundled-viewports.js');
            if (existsSync(bundledPath)) {
                const text = await readFile(bundledPath, 'utf8');
                for (const [, rel] of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
                    const vpFile = resolve(dirname(bundledPath), rel);
                    if (!existsSync(vpFile)) continue;
                    const vpText = await readFile(vpFile, 'utf8');
                    const idMatch = vpText.match(/\bid:\s*['"]([^'"]+)['"]/);
                    if (idMatch) result.viewers.push(idMatch[1]);
                }
            }

            result.ready = true;
            return result;
        },
        async contentLoaded({ content, actions }) {
            actions.setGlobalData(content);
        },
    };
};
