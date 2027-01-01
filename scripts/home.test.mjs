// scripts/home.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';

import { figure } from '../src/home/figures.ts';
import { tools } from '../src/home/tools.ts';
import disulfides from './crambin.cjs';

test('the Lorenz projection follows the reference solution and keeps both lobes in view', () => {
    const { data, layout } = JSON.parse(figure('lorenz', false, 41, 385).content);
    // DOP853 from (1,1,1) to t = 20, rtol = 1e-12, atol = 1e-13.
    // Compare at the start of the displayed path, before chaotic divergence.
    assert.ok(Math.abs(data[0].x[0] - 13.7932) < 0.002);
    assert.ok(Math.abs(data[0].y[0] - 34.90161) < 0.002);
    assert.equal(layout.yaxis.scaleanchor, 'x');
    for (const key of ['x', 'y']) {
        const [min, max] = layout[key + 'axis'].range;
        const points = data.flatMap((segment, i) => {
            if (i) assert.equal(segment[key][0], data[i - 1][key].at(-1));
            return segment[key];
        });
        assert.ok(points.every((value) => value > min && value < max));
    }
    const x = data.flatMap((segment) => segment.x);
    assert.ok(Math.min(...x) < -15 && Math.max(...x) > 15);
});

test('the three annotated distances match the deposited 1CRN sulfur pairs', async () => {
    const root = resolve(import.meta.dirname, '..', process.env.LYRELABS_EXAMPLES_ROOT || '../examples', 'apps/scilyre');
    const archive = await readFile(resolve(root, 'projects/molecular-structure-starter/1.0.0/molecular-structure-starter.zip'));
    const pdb = await readFile(resolve(root, 'sources/scientific-scilyre/1.0.0/1crn-complete-atoms.pdb'));
    // SG atom serials from https://files.rcsb.org/download/1CRN.pdb
    const pairs = [[20, 282], [26, 229], [116, 188]];
    const atoms = new Map(pdb.toString().split('\n').filter((line) => line.startsWith('ATOM'))
        .map((line) => [Number(line.slice(6, 11)), line.slice(30, 54).trim().split(/\s+/).map(Number)]));
    const marks = disulfides(archive, pdb);
    assert.deepEqual(marks.map((a) => a.geometry.vertices), pairs.map((pair) => pair.map((id) => atoms.get(id))));
    assert.deepEqual(marks.map((a) => a.label), [
        'Cys3–Cys40 · S–S 2.004 Å', 'Cys4–Cys32 · S–S 2.035 Å', 'Cys16–Cys26 · S–S 2.051 Å',
    ]);
});

test('each tool has one source, an app and enough information for both directory views', () => {
    assert.equal(new Set(tools.map(tool => tool.repository.toLowerCase())).size, tools.length);
    for (const { app, name, repository, mark, summary, description } of tools) {
        assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
        assert.ok([app, name, mark, summary, description].every(value => value.trim()));
        assert.doesNotMatch(repository, /filepizza|swiftlatex|webr-wasm|texlyre-templates/i);
    }
});

test('the directory includes the numerical kernels and bibliography links', () => {
    const code = tools.filter(tool => tool.app === 'codelyre').map(tool => tool.name);
    assert.ok(code.includes('xOctave Wasm') && code.includes('Julia Wasm'));
    for (const name of ['julia-wasm', 'xoctave-wasm']) {
        const tool = tools.find(tool => tool.repository === 'lyrelabs-app/' + name);
        assert.ok(tool && !tool.documentation);
    }
    const bibliography = tools.find(tool => tool.npm === 'bib-editor');
    assert.equal(bibliography?.upstream, 'bibtex-tidy');
});
