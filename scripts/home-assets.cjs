// scripts/home-assets.cjs
const { copyFile, mkdir, readFile, writeFile } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { build } = require('esbuild');
const disulfides = require('./crambin.cjs');
const { unzipSync } = require('fflate');

// Publish the same curated files as the scientific projects, including source credits.
module.exports = ({ siteDir }) => ({
    name: 'home-assets',
    async postBuild({ outDir }) {
        const root = resolve(siteDir, process.env.LYRELABS_EXAMPLES_ROOT || '../examples', 'apps/scilyre');
        const sources = join(root, 'sources/scientific-scilyre/1.0.0');
        const target = join(outDir, 'assets/explore');
        await mkdir(target, { recursive: true });
        // Bundle the same browser API as the guides. Leave lazy renderers split
        // and the app's service worker at its original URL and scope.
        const app = process.env.LYRELABS_DOCS_RUNTIME_ROOT;
        if (app) {
            await build({
                entryPoints: [join(app, 'src/embed/docs-api.js')],
                outdir: target,
                bundle: true,
                splitting: true,
                format: 'esm',
                target: 'es2022',
                minify: true,
                plugins: [{
                    name: 'app-registration',
                    setup(builder) {
                        builder.onResolve({ filter: /\/register-sw\.js$/ }, () => ({
                            path: new URL('register-sw.js', process.env.LYRELABS_APP_URL).href,
                            external: true,
                        }));
                    },
                }],
            });
        }
        await copyFile(join(siteDir, 'src/home/arm.urdf'), join(target, 'arm.urdf'));
        for (const file of ['1crn-complete-atoms.pdb', 'hubble_deep_field.jpg']) {
            await copyFile(join(sources, file), join(target, file));
        }
        const marks = disulfides(
            await readFile(join(root, 'projects/molecular-structure-starter/1.0.0/molecular-structure-starter.zip')),
            await readFile(join(sources, '1crn-complete-atoms.pdb')),
        );
        await writeFile(join(target, 'crambin.json'), JSON.stringify(marks));
        const credits = await Promise.all([
            'hubble_deep_field.jpg.md', 'molecular-provenance.md',
            'les-miserables-network.md', 'karate-networkx-LICENSE.txt',
        ].map((file) => readFile(join(sources, file), 'utf8')));
        await writeFile(join(target, 'credits.txt'), credits.join('\n\n'));

        // The project already includes the community layout and weighted edges.
        const archive = join(root, 'projects/relationship-network-starter/1.0.0/relationship-network-starter.zip');
        const entries = unzipSync(await readFile(archive));
        const records = Object.keys(entries).find((key) => key.endsWith('/records/0.jsonl'));
        const { assets } = Buffer.from(entries[records]).toString().trim().split('\n')
            .map((line) => JSON.parse(line))
            .find((record) => record.id === 'les-miserables-communities');
        const file = Object.keys(entries).find((key) => key.endsWith('/assets/' + assets[0].hash));
        await writeFile(join(target, 'novel.network.json'), entries[file]);
    },
});
