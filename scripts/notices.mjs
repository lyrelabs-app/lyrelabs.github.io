// scripts/notices.mjs
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import resolveAppRoot from './runtime-root.cjs';
import { coreScript, siteDir, sourceRoot, sources } from './sources.mjs';

const text = (path) => readFile(path, 'utf8');
const notice = /(?:^|[-_.])(?:licen[sc]e|notice|copying|copyright|legal)(?:$|[-_.])/i;

async function collect(root, match = notice) {
    if (!existsSync(root)) return [];
    const entries = await readdir(root, { recursive: true, withFileTypes: true });
    const paths = entries
        .filter((file) => file.isFile() && match.test(file.name))
        .map((file) => join(file.parentPath, file.name))
        .sort();
    return Promise.all(paths.map(async (path) => path.slice(root.length + 1) + '\n' + await text(path)));
}

export async function documentationNotices() {
    const { packageNotices } = await coreScript('build/notices.mjs');
    const manifest = JSON.parse(await text(join(siteDir, 'package.json')));
    const names = [...Object.keys(manifest.dependencies), 'prismjs'].filter((name) =>
        !manifest.dependencies[name]?.startsWith('file:'));
    const grammar = await text(join(siteDir, 'src/theme/prism-typst.js'));
    const sections = [
        'LyreLabs documentation',
        await packageNotices(names.map((name) => join(siteDir, 'node_modules', name)), join(siteDir, 'licenses')),
        'Prism Typst\n' + grammar.split('/*')[1].split('*/')[0].trim(),
        'Plotly.js\n' + await text(join(siteDir, 'static/vendor/plotly-LICENSE')),
    ];
    const core = sourceRoot(sources.find(({id}) => id === 'core'));
    const credits = join(core, 'licenses');
    sections.push(...await collect(credits, /./));
    const app = resolveAppRoot(siteDir);
    if (app) {
        const bundled = join(app, 'THIRD-PARTY-NOTICES.txt');
        if (existsSync(bundled)) sections.push('LyreLabs runtime', await text(bundled));
        sections.push(...await collect(join(app, 'vendor')));
    }
    return sections.join('\n\n----------------------------------------\n\n');
}
