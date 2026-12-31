// scripts/indexnow.mjs
import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../public/', import.meta.url);
const file = (await readdir(root)).find(name => /^[a-f0-9]{48}\.txt$/.test(name));
if (!file) throw Error('Missing IndexNow verification file');
const key = await readFile(new URL(file, root), 'utf8');
if (file !== key + '.txt') throw Error('Invalid IndexNow verification file');
const links = [...new Set(process.argv.slice(2))].map(value => new URL(value));
const origin = links[0]?.origin;
if (!links.length || links.length > 10000 || links.some(url =>
    url.protocol !== 'https:' || url.origin !== origin || url.username || url.password || url.hash
)) throw Error('Supply up to 10,000 HTTPS URLs on one published site');
const verification = await fetch(origin + '/' + file, { redirect: 'error' });
if (!verification.ok || await verification.text() !== key)
    throw Error('Publish the verification file at the site root before submitting URLs');
const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: links[0].hostname, key, urlList: links }),
});
if (!response.ok) throw Error('IndexNow returned ' + response.status);
console.log('Submitted', links.length, 'URLs for', origin);
