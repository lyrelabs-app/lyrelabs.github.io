// scripts/sources.mjs
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const siteDir = resolve(import.meta.dirname, '..');
const config = JSON.parse(readFileSync(join(siteDir, 'docs.sources.json'), 'utf8'));
if (config.schemaVersion !== 1 || !Array.isArray(config.sources))
    throw Error('Invalid documentation sources');
export const sources = process.env.LYRELABS_DOCS_SOURCES
    ? JSON.parse(process.env.LYRELABS_DOCS_SOURCES)
    : config.sources;
export const scoped = config.sources.some((entry) => !sources.some(({ id }) => id === entry.id));
const ids = new Set();
for (const { id } of sources) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id))
        throw Error(`Invalid or duplicate source: ${id}`);
    ids.add(id);
}

export function sourceRoot(source) {
    const override = process.env[`LYRELABS_${source.id.toUpperCase().replaceAll('-', '_')}_ROOT`];
    if (override) return resolve(override);
    const sibling = resolve(siteDir, source.local);
    return existsSync(sibling) ? sibling : join(siteDir, '.sources', source.id);
}

export function docsRootFor(source) {
    if (source.docs) {
        const centralized = resolve(siteDir, source.docs);
        if (existsSync(centralized)) return centralized;
    }
    const defaultCentralized = join(siteDir, 'docs', source.id);
    if (existsSync(join(defaultCentralized, 'docs.manifest.json'))) return defaultCentralized;
    return sourceRoot(source);
}

export async function coreScript(relative) {
    const core = sourceRoot(sources.find((source) => source.id === 'core'));
    process.env.LYRELABS_DOCS_SITE = siteDir;
    process.env.LYRELABS_DOCS_SOURCES = JSON.stringify(
        sources.map((source) => ({
            ...source,
            local: sourceRoot(source),
            docs: docsRootFor(source),
        })),
    );
    return import(pathToFileURL(join(core, 'scripts', relative)).href);
}
