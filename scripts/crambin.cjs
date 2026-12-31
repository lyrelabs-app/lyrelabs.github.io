// scripts/crambin.cjs
const { createHash } = require('node:crypto');
const { unzipSync, strFromU8 } = require('fflate');

// Keep the marks attached to the same atoms as the SciLyre project. SSBOND
// identifies the residue pairs. Lengths use the SG coordinates in the viewer.
module.exports = function disulfides(archive, pdb) {
    const hash = createHash('sha256').update(pdb).digest('hex');
    const records = unzipSync(archive, { filter: ({ name }) => name.endsWith('/records/0.jsonl') });
    const record = Object.values(records)
        .flatMap((data) => strFromU8(data).trim().split('\n').map((line) => JSON.parse(line)))
        .find((row) => row.assets?.some((asset) => asset.hash === hash));
    if (!record) throw Error('The SciLyre project does not contain the supplied 1CRN structure');
    const marks = record.fields['lyrelabs.viewer.annotations'].items.filter(
        (a) => a.assetHash === hash && a.geometry.type === 'spatial-distance',
    );
    const lines = pdb.toString().split('\n');
    const sulfur = new Map(lines.filter((line) => line.startsWith('ATOM') &&
        line.slice(12, 16).trim() === 'SG' && line.slice(17, 20) === 'CYS').map((line) => [
        line.slice(21, 27).trim().replace(/ +/, ' '), [30, 38, 46].map((i) => Number(line.slice(i, i + 8))),
    ]));
    const bonds = lines.filter((line) => line.startsWith('SSBOND'));
    if (bonds.length !== 3) throw Error('Expected the three disulfides in 1CRN');
    return bonds.map((line) => {
        const pair = [line.slice(15, 22), line.slice(29, 36)].map((field) =>
            field.trim().replace(/ +/, ' '));
        const vertices = pair.map((residue) => sulfur.get(residue));
        const mark = marks.find(({ geometry }) => geometry.frame === 'pdb-cartesian' &&
            geometry.units === 'angstrom' && JSON.stringify(geometry.vertices) === JSON.stringify(vertices));
        if (!mark || vertices.some((v) => !v)) throw Error('Missing SG measurement for ' + line);
        const length = Math.hypot(...vertices[0].map((x, i) => x - vertices[1][i]));
        return { ...mark, label: pair.map((id) => 'Cys' + id.split(' ')[1]).join('–') +
            ' · S–S ' + length.toFixed(3) + ' Å' };
    });
};
