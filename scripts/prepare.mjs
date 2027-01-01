// scripts/prepare.mjs
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { strToU8, zipSync } from 'fflate';

import { coreScript, siteDir } from './sources.mjs';
import { documentationNotices } from './notices.mjs';
import './sync-docs.mjs';

const { missingRequiredMedia, publishMediaCatalogue } = await coreScript(
    'docs/media-catalogue.mjs',
);

if (process.argv.includes('--require-media')) {
    const missing = await missingRequiredMedia();
    if (missing.length)
        throw Error(
            `Missing generated documentation media (${missing.length}): ${missing.join(', ')}. Run npm run capture:docs -- --skip-existing before building. Use npm run build for a text-only preview.`,
        );
}
const media = await publishMediaCatalogue();
const dest = join(siteDir, 'static/downloads');
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
const notices = await documentationNotices();
await writeFile(join(dest, 'third-party-notices.txt'), notices);
const filenames = await readdir(join(siteDir, '.synced-docs'), {
    recursive: true,
    withFileTypes: true,
});
const files = filenames.filter((entry) => entry.isFile());
const docsDir = join(siteDir, '.synced-docs');
const origin = process.env.LYRELABS_DOCS_URL || 'http://localhost:3000';
const base = (process.env.LYRELABS_DOCS_BASE_URL || '').replace(/^\/+|\/+$/g, '');
const palettes = JSON.parse(await readFile(join(siteDir, 'src/generated/palettes.json'), 'utf8'));
const paletteTable = [
    '| Palette | ID | Background | Panel | Text | Accent |',
    '| --- | --- | --- | --- | --- | --- |',
    ...palettes.map(({ displayName, id, colours }) =>
        [displayName, id, colours.bg, colours.panel, colours.text, colours.accent].join(' | '),
    ),
].join('\n');
const downloadLink = /\]\(\/(downloads\/third-party-notices\.txt|img\/architecture\/[\w-]+\.(?:png|drawio))\)/g;
const absolute = (path) => new URL([base, path].filter(Boolean).join('/'), origin + '/').href;
for (const [audience, archive] of [
    ['user', 'lyrelabs-user-guide'],
    ['developer', 'lyrelabs-developer-reference'],
]) {
    const archiveFiles = { 'third-party-notices.txt': strToU8(notices) };
    for (const entry of files) {
        const source = join(entry.parentPath, entry.name);
        const rel = relative(docsDir, source).replaceAll('\\', '/');
        if (!rel.startsWith(audience + '/')) continue;
        const name = rel.slice(audience.length + 1).replace(/\.mdx$/, '.md');
        if (!/\.mdx?$/.test(rel)) {
            archiveFiles[name] = new Uint8Array(await readFile(source));
            continue;
        }
        // Docusaurus applies the page trailing slash to relative download links.
        // Use the published URL on the web and a sibling file in each offline guide.
        const raw = await readFile(source, 'utf8');
        const pageSource = raw.replace(
            downloadLink,
            (_, path) => `](${absolute(path)})`,
        );
        if (pageSource !== raw) await writeFile(source, pageSource);
        const original = raw
            .replace(/^---\n[\s\S]*?\n---\n+/, '')
            .replace(/\.mdx(?=[)#])/g, '.md');
        const used = new Set();
        const render = (web) => {
            const location = (path) =>
                web ? absolute(path) : relative(dirname(name), path).replaceAll('\\', '/');
            const shot = (id) => {
                const item = media.screenshots[id];
                if (!item) return '';
                used.add(item.src);
                return `![${item.alt}](${location(item.src)})`;
            };
            const clip = (id) => {
                const item = media.walkthroughs[id];
                if (!item) return '';
                used.add(item.poster);
                return `![${item.title}](${location(item.poster)})\n\n[${item.title}](${absolute(item.src)})\n\n${item.description}`;
            };
            return original
                .replace(downloadLink, (_, path) => {
                    if (path.startsWith('img/')) used.add(path);
                    else if (!web) path = 'third-party-notices.txt';
                    return `](${location(path)})`;
                })
                .replace(/^import (?:Tabs|TabItem|ThemedImage) from '@theme\/\w+';\n/gm, '')
                .replace(/^<TabItem [^>]*label="([^"]+)"[^>]*>$/gm, '### $1')
                .replace(/^<\/?Tabs[^>]*>$|^<\/TabItem>$/gm, '')
                .replace(/<ThemedImage\s+alt="([^"]+)"[\s\S]*?light: require\('@site\/static\/([^']+)'\)[\s\S]*?\/>/g, (_, alt, path) => {
                    used.add(path);
                    return `![${alt}](${location(path)})`;
                })
                .replace(/<PlotlyChart[\s\S]*?\/>/g, (tag) => {
                    const titleMatch = tag.match(/title="([^"]+)"/);
                    const captionMatch = tag.match(/caption="([^"]+)"/);
                    const heading = titleMatch ? titleMatch[1] : 'Interactive chart';
                    const caption = captionMatch?.[1] ?? 'Open the web guide to explore the chart.';
                    return `> ${heading}\n>\n> ${caption}`;
                })
                .replace(/<Screenshot id="([^"]+)" \/>/g, (_, id) => shot(id))
                .replace(/<Walkthrough id="([^"]+)" \/>/g, (_, id) => clip(id))
                .replace(/<PaletteGallery \/>/g, paletteTable)
                .replace(/<WorkspaceCarousel \/>/g, '')
                .replace(/<WalkthroughGallery \/>/g, () =>
                    Object.keys(media.walkthroughs).map(clip).join('\n\n'),
                )
                .replace(
                    /<UIPath path="([^"]+)"(?: external)? \/>/g,
                    (_, path) =>
                        `**${path.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll(' > ', ' → ')}**`,
                )
                .replace(
                    /^:::([a-z]+)\n([\s\S]*?)\n:::/gm,
                    (_, type, body) =>
                        `> **${type.toUpperCase()}**\n> ${body.replaceAll('\n', '\n> ')}`,
                )
                .replace(/^```([a-z]+) (?:run|compile)$/gm, '```$1');
        };
        archiveFiles[name] = strToU8(
            render(false).replace(
                /\]\((\.\.\/)+(user|developer)\/([^():#\s]+\.md)(#[^)]*)?\)/g,
                (_, _parent, targetAudience, target, hash = '') =>
                    `](${absolute('docs/' + targetAudience + (target === 'index.md' ? '' : '/' + target.replace(/\.md$/, '')) + '/')}${hash})`,
            ),
        );
        for (const path of used)
            archiveFiles[path] = new Uint8Array(await readFile(join(siteDir, 'static', path)));
        const page = join(dest, 'pages', audience, name);
        await mkdir(dirname(page), { recursive: true });
        // A single downloaded Markdown page uses absolute documentation-site asset URLs.
        const web = render(true).replace(
            /\]\(([^():#\s]+\.md)(#[^)]*)?\)/g,
            (_, target, hash = '') => {
                const local = join(dirname(name), target)
                    .replaceAll('\\', '/')
                    .replace(/\.md$/, '')
                    .replace(/\/index$/, '');
                const route = local === 'index' ? '' : '/' + local;
                return `](${absolute('docs/' + audience + route + '/')}${hash})`;
            },
        );
        await writeFile(page, web);
    }
    await writeFile(join(dest, archive + '.zip'), zipSync(archiveFiles, { level: 3 }));
}
// Docusaurus resolves linked non-Markdown assets; the original CSV remains in its source folder.
