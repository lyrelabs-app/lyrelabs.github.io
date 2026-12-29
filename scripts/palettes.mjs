// scripts/palettes.mjs
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function palettes(roots) {
    const themes = [];
    for (const root of roots) {
        const directory = join(root, 'packages/themes');
        if (!existsSync(directory)) continue;
        for (const name of await readdir(directory)) {
            const file = join(directory, name, 'theme.json');
            if (!existsSync(file)) continue;
            const { id, kind, displayName, base, tokensCss, order } = JSON.parse(await readFile(file, 'utf8'));
            if (kind !== 'palette') continue;
            const css = await readFile(join(directory, name, tokensCss), 'utf8');
            const tokens = Object.fromEntries(
                Array.from(css.matchAll(/--([\w-]+):\s*(#[\da-f]{3,8})\s*;/gi), ([, key, value]) => [key, value]),
            );
            themes.push({ id, displayName, base, order, tokens });
        }
    }
    const bases = Object.fromEntries(themes.map(({ id, tokens }) => [id, tokens]));
    return themes.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
        .map(({ id, displayName, base, tokens }) => ({
            id, displayName, colours: { ...bases[base], ...tokens },
        }));
}
