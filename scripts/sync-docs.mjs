// scripts/sync-docs.mjs
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

import { guideColours, palettes } from './palettes.mjs';
import { coreScript, docsRootFor, scoped, siteDir, sourceRoot, sources } from './sources.mjs';

async function guideBranding(themes, pair) {
    const icon = process.env.LYRELABS_DOCS_ICON || 'img/lyrelabs.svg';
    if (process.env.LYRELABS_DOCS_ICON && process.env.LYRELABS_DOCS_TINT_LOGO !== 'true')
        return { icon, src: icon, srcDark: null };
    const svg = await readFile(join(siteDir, 'static', icon), 'utf8');
    const tinted = (id) => {
        const { accent } = themes.find((theme) => theme.id === id).colours;
        return 'data:image/svg+xml,' + encodeURIComponent(svg.replaceAll('currentColor', accent));
    };
    return { icon, src: tinted(pair.light), srcDark: tinted(pair.dark) };
}

const destination = join(siteDir, '.synced-docs');
const staging = await mkdtemp(destination + '-');
const metadata = join(siteDir, 'src/generated');
const pages = new Map();
const owners = {};
const navigation = [];
const plugins = [];
const selection = JSON.parse(process.env.LYRELABS_DOCS_PLUGINS || '{}');
const available = (id) => !selection.disabled?.includes(id) &&
    (!Array.isArray(selection.enabled) || selection.enabled.includes(id));
const visible = (id) => available(id) && !selection.hiddenPages?.includes(id);
const codeBlocks = new Map();
const pluginIds = new Set();
const pluginDir = join(metadata, 'plugins');
const localPath = (path) =>
    typeof path === 'string' &&
    path.split('/').every((part) => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part));

function fetchSource(source, checkout) {
    const match = /^github:([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)#([a-zA-Z0-9_./-]+)$/.exec(
        source.source,
    );
    if (!match) throw Error(`Expected a tagged GitHub source for ${source.id}`);
    const paths = ['scripts/docs', 'assets'];
    if (source.id === 'core') paths.push('scripts', 'packages/themes', 'translations');
    if (source.id === 'examples') paths.push('apps');
    execFileSync(
        'git',
        [
            'clone',
            '--depth=1',
            '--branch',
            match[2],
            '--filter=blob:none',
            '--sparse',
            `https://github.com/${match[1]}.git`,
            checkout,
        ],
        { stdio: 'inherit' },
    );
    execFileSync('git', ['sparse-checkout', 'set', ...paths], { cwd: checkout, stdio: 'inherit' });
}

try {
    await rm(pluginDir, { recursive: true, force: true });
    for (const source of sources) {
        const checkout = sourceRoot(source);
        if (
            !existsSync(checkout) &&
            process.argv.includes('--fetch') &&
            checkout === join(siteDir, '.sources', source.id)
        )
            fetchSource(source, checkout);
        const docsDir = docsRootFor(source);
        const manifestRel =
            docsDir !== checkout && source.manifest?.startsWith('docs/')
                ? source.manifest.slice('docs/'.length)
                : source.manifest || 'docs.manifest.json';
        if (!localPath(manifestRel)) throw Error(`Invalid manifest path for ${source.id}`);
        const file = resolve(docsDir, manifestRel);
        if (!existsSync(file))
            throw Error(
                `Missing ${file}. Place docs under docs/${source.id}/ or install the sibling repository.`,
            );
        const manifest = JSON.parse(await readFile(file, 'utf8'));
        if (manifest.id !== source.id || !Array.isArray(manifest.sections) || !manifest.title)
            throw Error(`Invalid docs manifest: ${file}`);
        for (const plugin of manifest.plugins ?? []) {
            if (
                !localPath(plugin.entry) ||
                !plugin.entry.startsWith('plugins/') ||
                !/^[a-z][a-z0-9-]*$/.test(plugin.id) ||
                pluginIds.has(plugin.id)
            )
                throw Error('Invalid or duplicate docs plugin: ' + plugin.id);
            pluginIds.add(plugin.id);
            if (!existsSync(join(dirname(file), plugin.entry)))
                throw Error('Missing docs plugin: ' + plugin.entry);
            for (const [language, component] of Object.entries(plugin.codeBlocks ?? {})) {
                if (
                    !/^[a-z][a-z0-9-]*$/.test(language) ||
                    !localPath(component) ||
                    !component.startsWith('plugins/') ||
                    codeBlocks.has(language)
                )
                    throw Error('Invalid or duplicate code block renderer: ' + language);
                codeBlocks.set(language, './plugins/' + source.id + '/' + component);
            }
            plugins.push({ ...plugin, owner: source.id });
        }
        if (manifest.plugins?.length) {
            await cp(join(dirname(file), 'plugins'), join(pluginDir, source.id, 'plugins'), {
                recursive: true,
            });
        }
        for (const section of manifest.sections) {
            const required = manifest.navigation?.[section]?.requiresPlugin;
            if (required && !available(required)) continue;
            if (!localPath(section) || !/^(user|developer)\//.test(section))
                throw Error(`Invalid chapter: ${section}`);
            const route = section.replace(/\.mdx?$/, '');
            if (pages.has(route))
                throw Error(
                    `Duplicate chapter ${section} from ${source.id} and ${pages.get(route)}`,
                );
            pages.set(route, source.id);
            owners[section] = relative(siteDir, dirname(file)).replaceAll('\\', '/');
            const target = join(staging, section);
            await mkdir(dirname(target), { recursive: true });
            await copyFile(join(dirname(file), section), target);
            if (/\.mdx?$/.test(section)) {
                const entry = manifest.navigation?.[section] ?? {};
                navigation.push({
                    id: route,
                    category: entry.category ?? manifest.title,
                    order: entry.order ?? 1000,
                });
            }
        }
    }
    // Published benchmark totals are from the workbench. A scoped guide links
    // to the selected reports without attributing a full-run total to one app.
    if (scoped) {
        for (const kind of ['import', 'viewer']) {
            const path = 'developer/reference/' + kind + '-compatibility.mdx';
            const reports = Object.keys(owners).filter((name) =>
                name.startsWith('developer/reference/' + kind + '-results/'),
            );
            if (!reports.length) {
                delete owners[path];
                const index = navigation.findIndex((item) => item.id === path.slice(0, -4));
                if (index >= 0) navigation.splice(index, 1);
                await rm(join(staging, path), { force: true });
                continue;
            }
            const title = kind === 'import' ? 'Import compatibility' : 'Viewer compatibility';
            const lines = ['# ' + title, '', 'Results for the installed tools', ''];
            for (const report of reports) {
                const text = await readFile(join(staging, report), 'utf8');
                const label = text.match(/^# (.+)$/m)?.[1];
                lines.push(
                    '- [' + label + '](./' + report.slice('developer/reference/'.length) + ')',
                );
            }
            lines.push(
                '',
                '## Reproduce the checks',
                '',
                'Run `npm run docs:benchmarks -- --list` in the app directory to see the available suites. Use `npm run docs:benchmarks -- --browser` to include the browser checks.',
                '',
            );
            await writeFile(join(staging, path), lines.join('\n'));
        }
    }
    const { filterGuideMedia, guidePlans } = await coreScript('capture/catalogue.mjs');
    const plans = guidePlans(sources.map(sourceRoot));
    for (const section of Object.keys(owners)) {
        if (!/\.mdx?$/.test(section)) continue;
        const file = join(staging, section);
        let body = await readFile(file, 'utf8');
        body = body.replace(
            /^<!-- page: (!?)([\w.-]+) -->\n([\s\S]*?)^<!-- endpage -->$/gm,
            (_, inverse, page, content) => visible(page) !== Boolean(inverse) ? content.trimEnd() : '',
        );
        if (body.includes('<!-- page:') || body.includes('<!-- endpage -->'))
            throw Error('Unclosed page section in ' + section);
        if (section.startsWith('user/')) body = filterGuideMedia(body, plans);
        // An app can refer readers to a chapter owned by a different app.
        // In an isolated build keep the label without a dead link. The full site
        // still applies Docusaurus' strict cross-repository link checks.
        if (scoped || selection.disabled?.length || Array.isArray(selection.enabled)) {
            if (/\/index\.mdx?$/.test(section)) {
                body = body
                    .split('\n')
                    .filter((line) => {
                        if (!line.startsWith('| ')) return true;
                        const links = [...line.matchAll(/\]\(([^():#\s]+\.mdx?)(?:#[^)]*)?\)/g)];
                        return (
                            !links.length ||
                            links.some(
                                ([, target]) =>
                                    owners[
                                        relative(
                                            staging,
                                            resolve(dirname(file), target),
                                        ).replaceAll('\\', '/')
                                    ],
                            )
                        );
                    })
                    .join('\n');
            }
            body = body.replace(
                /\[([^\]]+)\]\(([^():#\s]+\.mdx?)(?:#[^)]*)?\)/g,
                (link, title, target) => {
                    const chapter = relative(staging, resolve(dirname(file), target)).replaceAll(
                        '\\',
                        '/',
                    );
                    return owners[chapter] ? link : title;
                },
            );
        }
        await writeFile(file, body);
    }
    await mkdir(metadata, { recursive: true });
    const { assemblePrivacyNotice } = await coreScript('build/privacy.mjs');
    const base = sourceRoot(sources.find(({ id }) => id === 'core'));
    const config = (await import(pathToFileURL(join(base, 'lyrelabs.app.ts')).href)).default;
    const notice = assemblePrivacyNotice(base, sources.map(sourceRoot));
    await writeFile(join(metadata, 'privacy.md'), notice.trimEnd() + '\n\nVersion ' + config.auth.privacyPolicy.version + '\n');
    const renderers = [...new Set(codeBlocks.values())];
    await writeFile(
        join(metadata, 'code-blocks.ts'),
        [
            ...renderers.map(
                (file, i) => 'import Block' + i + ' from ' + JSON.stringify(file) + ';',
            ),
            'export default {',
            ...[...codeBlocks].map(
                ([language, file]) =>
                    JSON.stringify(language) + ': Block' + renderers.indexOf(file) + ',',
            ),
            '};',
            '',
        ].join('\n'),
    );
    await rm(join(siteDir, 'static/compiler'), { recursive: true, force: true });
    const themes = await palettes(sources.map(sourceRoot));
    const pair = process.env.LYRELABS_DOCS_THEMES
        ? JSON.parse(process.env.LYRELABS_DOCS_THEMES)
        : config.defaultTheme.system;
    await writeFile(join(metadata, 'theme.css'), guideColours(themes, pair));
    for (const [name, values] of [
        ['branding', await guideBranding(themes, pair)],
        ['docs-owners', owners],
        ['palettes', themes],
        ['navigation', navigation],
        ['plugins', plugins],
    ])
        await writeFile(join(metadata, `${name}.json`), JSON.stringify(values, null, 2) + '\n');
    await rm(destination, { recursive: true, force: true });
    await rename(staging, destination);
    console.log(`Synced ${pages.size} files from ${sources.length} documentation sources.`);
} finally {
    await rm(staging, { recursive: true, force: true });
}
