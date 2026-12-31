// scripts/runtime-root.cjs
const { existsSync } = require('node:fs');
const { join, resolve } = require('node:path');

module.exports = function resolveAppRoot(siteDir) {
    const candidates = [
        process.env.LYRELABS_DOCS_RUNTIME_ROOT,
        process.env.LYRELABS_APP_ROOT &&
            join(process.env.LYRELABS_APP_ROOT, '.lyrelabs/generated/app'),
        resolve(siteDir, '../lyrelabs/.lyrelabs/generated/app'),
        resolve(siteDir, '../texlyre/.lyrelabs/generated/app'),
    ].filter(Boolean);
    return candidates.find((dir) => existsSync(join(dir, 'src/embed/docs-api.js')));
};
