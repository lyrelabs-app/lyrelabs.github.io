// scripts/browser-smoke.mjs

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

import { coreScript, scoped, siteDir, sources } from './sources.mjs';

const { withChromiumPage } = await coreScript('browser/cdp.mjs');

const enabled = (id) => sources.some((source) => source.id === id);
const root = resolve(import.meta.dirname, '../build');
const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.webm': 'video/webm',
    '.zip': 'application/zip',
    '.md': 'text/markdown',
    '.mjs': 'text/javascript',
    '.wasm': 'application/wasm',
    '.svg': 'image/svg+xml',
};
const server = createServer(async (request, response) => {
    try {
        let path = resolve(
            root,
            `.${decodeURIComponent(new URL(request.url, 'http://localhost').pathname)}`,
        );
        if (!path.startsWith(`${root}/`) && path !== root) throw Error('Invalid path');
        if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
        response.setHeader('Content-Type', types[extname(path)] ?? 'application/octet-stream');
        response.end(await readFile(path));
    } catch {
        response.statusCode = 404;
        response.end('Not found');
    }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
try {
    const catalogue = JSON.parse(
        await readFile(new URL('../src/generated/media.json', import.meta.url), 'utf8'),
    );
    await withChromiumPage(async (page) => {
        const wait = async (expression, timeout = 15000) => {
            const end = Date.now() + timeout;
            while (Date.now() < end) {
                if (await page.evaluate(expression).catch(() => false)) return;
                await sleep(100);
            }
            throw Error(
                `Documentation check timed out: ${expression}\n${await page.evaluate('document.body.innerText.slice(0,2000)')}`,
            );
        };
        const go = async (path, selector) => {
            await page.command('Page.navigate', { url: url + path });
            await wait(
                `Boolean(document.querySelector(${JSON.stringify(selector)})) && document.readyState === 'complete'`,
            );
            await sleep(400);
        };
        const save = async (name) => {
            if (!process.env.DOCS_SCREENSHOTS) return;
            await mkdir(process.env.DOCS_SCREENSHOTS, { recursive: true });
            await writeFile(
                join(process.env.DOCS_SCREENSHOTS, `${name}.png`),
                await page.screenshot(),
            );
        };
        const checkCarousel = async () => {
            const states = await page.evaluate(`(async () => {
                const carousel = document.querySelector('.workspace-carousel');
                if (!carousel) return [];
                const states = [];
                const select = async (dot) => {
                    dot.click();
                    await new Promise(requestAnimationFrame);
                    const end = performance.now() + 10000;
                    while (carousel.querySelector('[aria-busy=true]')) {
                        if (performance.now() > end) throw Error('Preview did not load');
                        await new Promise(requestAnimationFrame);
                    }
                    if (carousel.querySelector('[role=status]')) throw Error('Preview unavailable');
                    const image = carousel.querySelector('.preview-stack > div:last-of-type img');
                    await image.decode();
                    return image;
                };
                for (const dot of carousel.querySelectorAll('.carousel-dots button')) {
                    const image = await select(dot);
                    states.push({
                        caption: carousel.querySelector('.carousel-caption [aria-hidden=false]')?.innerText,
                        label: dot.getAttribute('aria-label'),
                        src: image.src,
                        alt: image.alt,
                        height: carousel.offsetHeight,
                    });
                }
                const first = carousel.querySelector('.carousel-dots button');
                if (first) await select(first);
                return states;
            })()`);
            assert.equal(new Set(states.map(({ src }) => src)).size, states.length);
            for (const state of states) {
                assert.equal(state.caption, state.label);
                assert.notEqual(state.caption, state.alt);
                assert.equal(state.height, states[0].height);
            }
        };
        await page.viewport(1440, 900);
        await go('/', '.home-hero');
        await save('home');
        for (
            let i = 0;
            i < 3 && (await page.evaluate("document.documentElement.dataset.theme !== 'dark'"));
            i++
        ) {
            await page.evaluate("document.querySelector('button[aria-label*=Switch]').click()");
            await sleep(300);
        }
        await wait("document.documentElement.dataset.theme === 'dark'");
        const darkSecondaryContrast = await page.evaluate(`(() => {
            const btn = document.querySelector('.home-actions .button--secondary');
            if (!btn) return true;
            const color = getComputedStyle(btn).color;
            const match = color.match(/\\d+/g);
            if (!match) return true;
            const [r, g, b] = match.map(Number);
            return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
        })()`);
        assert.ok(
            darkSecondaryContrast,
            'Expected high-contrast light text on secondary button in dark mode',
        );
        await save('home-dark');
        await checkCarousel();
        if (await page.evaluate('document.querySelectorAll(".carousel-dots button").length > 1')) {
            const preview = await page.evaluate(`(async () => {
                const image = document.querySelector('.preview-stack > div:last-of-type img');
                await image.decode();
                const link = image.closest('a');
                return {
                    src: image.src,
                    href: link.href,
                    box: link.getBoundingClientRect().toJSON(),
                    pixels: image.getBoundingClientRect().toJSON(),
                    ratio: image.naturalWidth / image.naturalHeight,
                    fit: getComputedStyle(image).objectFit,
                };
            })()`);
            const { box, pixels, ratio } = preview;
            assert.equal(preview.href, preview.src);
            const shot = Object.values(catalogue.screenshots)
                .flatMap((entry) => [entry, ...entry.variants])
                .find((entry) => preview.src.endsWith(entry.src));
            if (shot?.framing) {
                const { x, y, width, height } = shot.framing;
                assert.ok(Math.abs(pixels.width / ratio - pixels.height) < 1);
                assert.ok(pixels.left + (x - width / 2) * pixels.width >= box.left - 1);
                assert.ok(pixels.top + (y - height / 2) * pixels.height >= box.top - 1);
                assert.ok(pixels.left + (x + width / 2) * pixels.width <= box.right + 1);
                assert.ok(pixels.top + (y + height / 2) * pixels.height <= box.bottom + 1);
            } else assert.equal(preview.fit, 'contain');
            await page.evaluate('document.querySelector("[aria-label=\'Next preview\']").click()');
            await wait(
                `document.querySelector(".preview-stack > div:last-of-type img").src!==${JSON.stringify(preview.src)}`,
            );
        }
        await go('/docs/user/getting-started/', '.theme-doc-markdown');
        const clip = catalogue.walkthroughs['example-project'];
        if (clip) {
            await wait('Boolean(document.querySelector(".guide-video-poster img"))');
            assert.ok(
                await page.evaluate(
                    'Array.from(document.images).filter(i=>i.complete).every(i=>i.naturalWidth>0)',
                ),
            );
            await page.evaluate('document.querySelector(".guide-video-poster").click()');
            await wait(
                'document.querySelector("video")?.loop && document.querySelector("video")?.muted',
            );
            await page.evaluate("document.querySelector('button[aria-label*=Switch]').click()");
            await wait("document.documentElement.dataset.theme === 'light'");
            if (clip.variants?.some((v) => v.theme === 'light' && v.language === 'en'))
                await wait(
                    "(document.querySelector('video source')?.src || document.querySelector('.guide-video-poster img')?.src || '').includes('/variants/light/en/')",
                );
            for (
                let i = 0;
                i < 3 && (await page.evaluate("document.documentElement.dataset.theme !== 'dark'"));
                i++
            ) {
                await page.evaluate("document.querySelector('button[aria-label*=Switch]').click()");
                await sleep(300);
            }
            await wait("document.documentElement.dataset.theme === 'dark'");
        } else if (!scoped) {
            await wait('Boolean(document.querySelector(".guide-media-unavailable"))');
        }
        assert.ok(await page.evaluate('Boolean(document.querySelector(".ui-path"))'));
        await save('guide');
        if (existsSync(join(root, 'docs/user/flows-and-environments/index.html')))
            await go('/docs/user/flows-and-environments/', '.theme-doc-markdown');
        if (enabled('circlyre')) await go('/docs/user/circuit-simulation/', '.theme-doc-markdown');
        for (const id of ['modelica-response', 'steam-response']) {
            if (!catalogue.screenshots[id]) continue;
            const image = `document.querySelector('img[src$="/${id}.png"]')`;
            await page.evaluate(`${image}.scrollIntoView({block:'center'})`);
            await wait(`${image}.complete && ${image}.naturalWidth > 0`);
            assert.equal(
                await page.evaluate(`(() => {
                    const frame = ${image}.closest('.guide-screenshot');
                    return frame.scrollTop === 0 && frame.scrollLeft === 0;
                })()`),
                true,
                'Scrolling to a guide image must preserve its measured focus',
            );
        }
        for (const id of ['modelica-joint', 'steam-wave']) {
            if (!catalogue.walkthroughs[id]) continue;
            const poster = `document.querySelector('.guide-video-poster img[src$="/${id}.png"]')?.closest('button')`;
            await page.evaluate(`${poster}?.scrollIntoView({block:'center'})`);
            await page.evaluate(`${poster}?.click()`);
            const player = `document.querySelector('source[src$="/${id}.webm"]')?.parentElement`;
            await wait(`${player} && ${player}.readyState >= 2 && ${player}.currentTime > 0`);
        }
        if (enabled('circlyre'))
            await go('/docs/developer/reference/numerical-modelling/', '#water-and-steam');
        const samples = [];
        if (!scoped)
            for (const kind of ['import', 'viewer']) {
                const overview = '/docs/developer/reference/' + kind + '-compatibility/';
                await go(overview, '.theme-doc-markdown table');
                const { routes, total, formats, survey } =
                    await page.evaluate(`(() => {
                const doc = document.querySelector('.theme-doc-markdown');
                const routes = Array.from(new Set(Array.from(doc.querySelectorAll('a[href*="/${kind}-results/"]'), a => a.pathname)));
                const tables = Array.from(doc.querySelectorAll('table'));
                const total = Array.from(tables.shift().tBodies[0].rows).reduce((n,row) => n + Number(row.cells[${kind === 'viewer' ? 2 : 1}].textContent.replaceAll(',','')), 0);
                const formats = tables.filter(t => t.tHead.rows[0].cells[0].textContent === 'Format')
                    .flatMap(t => Array.from(t.tBodies[0].rows, row => [row.cells[0].textContent, Number(row.cells[2].textContent.replaceAll(',',''))]));
                const readers = tables.find(t => t.tHead.rows[0].cells[0].textContent === 'Reader');
                const columns = Array.from(readers.tHead.rows[0].cells, cell => cell.textContent);
                const survey = Array.from(readers.tBodies[0].rows, row =>
                    ['Files','Opened','Rejected','Partial'].map(key => {
                        const index = columns.indexOf(key);
                        if (key === 'Partial' && index < 0) return 0;
                        return Number(row.cells[index].textContent.replaceAll(',',''));
                    }));
                return {routes, total, formats, survey};
            })()`);
                assert.ok(routes.length >= 3);
                const counts = new Map();
                for (const [name, n] of formats) counts.set(name, (counts.get(name) ?? 0) + n);
                if (kind === 'viewer') assert.ok(counts.has('OBJ') && counts.has('NIfTI-1'));
                const expected = [0, 0, 0];
                for (const [files, opened, rejected, partial] of survey) {
                    assert.equal(files, opened + rejected + partial);
                    expected[0] += opened;
                    expected[1] += rejected;
                    expected[2] += partial;
                }
                const observed = [0, 0, 0];
                let visited = 0;
                for (const route of routes) {
                    await go(route, '.theme-doc-markdown details');
                    const result = await page.evaluate(`(() => {
                    const doc = document.querySelector('.theme-doc-markdown');
                    const tables = Array.from(doc.querySelectorAll('table'));
                    const rows = tables.filter(t => !t.closest('details') && t.tHead.rows[0].cells[1]?.textContent === 'Format')
                        .flatMap(t => Array.from(t.tBodies[0].rows));
                    const samples = tables.filter(t => t.tHead.rows[0].cells[4]?.textContent === 'Reading or first diagnostic')
                        .flatMap(t => Array.from(t.tBodies[0].rows));
                    const valid = samples.every(row => row.cells[0].querySelector('a[href^="https://"]')
                        && row.cells[4].textContent.trim() && /^[a-f0-9]{12}$/.test(row.cells[5].textContent));
                    if (!valid) throw Error('Missing survey source, diagnostic or checksum');
                    const outcomes = ['Opened', 'Rejected', 'Opened with options', 'Section only', 'Schedule only'].map(status => samples.filter(row => row.cells[3].textContent === status).length);
                    if (outcomes.reduce((sum, n) => sum + n, 0) !== samples.length) throw Error('Unexpected survey outcome');
                    const withOptions = Array.from(doc.querySelectorAll('details > summary')).reduce((sum, header) => {
                        const match = /([0-9,]+) with options/.exec(header.textContent);
                        return sum + (match ? Number(match[1].replaceAll(',', '')) : 0);
                    }, 0);
                    return {
                        outcomes, withOptions,
                        linked: rows.length > 0 && rows.every(row => row.cells[0].querySelector('a[href^="https://"]')),
                        formats: rows.map(row => row.cells[1].textContent),
                        back: Boolean(doc.querySelector('a[href*="/${kind}-compatibility"]')),
                    };
                })()`);
                    assert.ok(result.linked && result.back, route);
                    visited += result.formats.length;
                    observed[0] += result.outcomes[0] + result.outcomes[2];
                    observed[1] += result.outcomes[1];
                    assert.equal(result.outcomes[2], result.withOptions, route);
                    observed[2] += result.outcomes[3] + result.outcomes[4];
                    if (kind === 'viewer')
                        for (const name of result.formats) counts.set(name, counts.get(name) - 1);
                }
                assert.deepEqual(observed, expected);
                assert.equal(visited, total);
                assert.ok([...counts.values()].every((n) => n === 0));
                samples.push(routes.find((r) => /experiments|geometry/.test(r)) ?? routes[0]);
            }
        await go('/docs/developer/architecture/', '.theme-doc-markdown');
        assert.match(await page.evaluate('document.body.innerText'), /Architecture/i);
        await save('developer');
        await go('/docs/developer/themes/', '.theme-doc-markdown');
        assert.ok(await page.evaluate('document.body.innerText.includes("lyrelabs-mobile")'));
        const palettes = JSON.parse(await readFile(join(siteDir, 'src/generated/palettes.json'), 'utf8'));
        assert.ok(palettes.length);
        assert.deepEqual(
            await page.evaluate(
                'Array.from(document.querySelectorAll(".theme-doc-markdown figure figcaption"), el => el.textContent)',
            ),
            palettes.map(({ displayName }) => displayName),
        );
        await go('/docs/developer/authentication/', '.theme-doc-markdown');
        assert.ok(await page.evaluate('document.body.innerText.includes("allowUpgradeToAccount")'));
        await go('/docs/user/settings-and-plugins/', '.settings-path');
        assert.ok(
            await page.evaluate(
                'Array.from(document.querySelectorAll(".settings-path")).some(el=>el.textContent.includes("Execution"))',
            ),
        );
        await save('settings');
        await go('/docs/developer/documentation/', '.theme-doc-markdown');
        assert.match(await page.evaluate('document.body.innerText'), /npm run capture:docs/);
        await go('/docs/developer/chat-commands/', '.theme-doc-markdown');
        assert.match(await page.evaluate('document.body.innerText'), /core.workspace.capture_view/);
        await go('/docs/user/author-walkthroughs/', '.ui-path');
        assert.ok(await page.evaluate('document.querySelectorAll(".ui-path").length >= 3'));
        const checkPlotlyCharts = async () => {
            await sleep(300);
            const report = await page.evaluate(`(() => {
                const figures = Array.from(document.querySelectorAll('.plotly-figure'));
                return figures.map((fig) => {
                    const title = fig.querySelector('.plotly-title');
                    const xtitle = fig.querySelector('svg text.xtitle');
                    const ytitle = fig.querySelector('svg text.ytitle');
                    const legend = fig.querySelector('svg .legend');
                    const modebar = fig.querySelector('.modebar');
                    const overlaps = (a, b) => Boolean(
                        a && b && a.height > 0 && b.height > 0 &&
                        a.bottom > b.top + 1 && a.top < b.bottom - 1 &&
                        a.left < b.right - 1 && a.right > b.left + 1
                    );
                    const tRect = title ? title.getBoundingClientRect() : null;
                    const lRect = legend ? legend.getBoundingClientRect() : null;
                    const mRect = modebar ? modebar.getBoundingClientRect() : null;
                    const collides = overlaps(tRect, lRect) || overlaps(mRect, lRect);
                    return {
                        title: title?.textContent?.trim() ?? '',
                        xtitle: xtitle?.textContent?.trim() ?? '',
                        ytitle: ytitle?.textContent?.trim() ?? '',
                        collides,
                    };
                });
            })()`);
            assert.ok(report.length > 0, 'Expected at least one Plotly chart');
            for (const item of report) {
                assert.ok(item.xtitle.length > 0, `Missing X axis title on "${item.title}"`);
                assert.ok(item.ytitle.length > 0, `Missing Y axis title on "${item.title}"`);
                assert.equal(item.collides, false, `Title collided with legend on "${item.title}"`);
            }
        };
        await go('/docs/developer/reference/chelys-benchmarks/', '.plotly-canvas svg.main-svg');
        await checkPlotlyCharts();
        await save('bench-chelys');
        if (enabled('texlyre')) {
            await go('/docs/user/first-document/', '[role=tablist]');
            const tabs = '[role=tablist] [role=tab]';
            const sources = ['typ', 'tex', 'qmd', 'md', 'adoc', 'adoc', 'dj'];
            assert.equal(await page.evaluate(`document.querySelectorAll('${tabs}').length`), sources.length);
            for (const [i, ext] of sources.entries()) {
                await page.evaluate(`document.querySelectorAll('${tabs}')[${i}].click()`);
                await wait(`document.querySelector('[role=tabpanel]:not([hidden])')?.innerText.includes('Coastal survey')`);
                if (ext !== 'tex') {
                    await wait(`document.querySelector('.code-run-toolbar')?.innerText.includes('survey.${ext}')`);
                }
            }
            assert.equal(await page.evaluate(`document.querySelectorAll('.lyre-toolbar-meta [title="Included automatically from page context"]').length`), 0);
            await save('first-document');
            await go('/docs/user/latex/', '.runnable-code');
            assert.ok(
                await page.evaluate(
                    "document.querySelector('.code-run-toolbar').innerText.includes('main.tex')",
                ),
            );
            // Verify page-context companion file registration (+ references.bib) and BibTeX table viewer
            await wait("document.body.innerText.includes('+ references.bib')", 10000);
            await page.evaluate(`(() => {
                const btn = Array.from(document.querySelectorAll('.lyre-toolbar-actions button'))
                    .find((b) => b.textContent.includes('Open in LyreLabs viewer'));
                if (btn) btn.click();
            })()`);
            await wait("document.querySelector('.lyre-bibtex-table')?.innerText.includes('knuth1984literate')");
            await page.evaluate("document.querySelector('.lyre-bibtex-table')?.scrollIntoView({block:'center'})");
            await sleep(200);
            await save('latex');
            await wait('Boolean(document.querySelector(".language-latex .token.keyword"))');
            assert.ok(await page.evaluate(`Array.from(document.querySelectorAll('.runnable-code'))
                .some(block => block.textContent.includes('Libertinus Serif') &&
                    block.querySelector('.lyre-toolbar-meta')?.textContent.includes('https://texlive2026.texlyre.org'))`));
            await go('/docs/user/biblatex/', '.runnable-code');
            await wait('Boolean(document.querySelector(".language-bibtex .token.punctuation"))');
            await wait("document.body.innerText.includes('+ references.bib')");

            await go('/docs/user/typst/', '.runnable-code');
            await wait("document.body.innerText.includes('+ styles/theme.typ')", 10000);
            await wait("document.body.innerText.includes('+ references.bib')", 10000);
            // Compile multi-file Typst block (importing styles/theme.typ + citing references.bib) to SVG
            await page.evaluate(`(() => {
                const blocks = Array.from(document.querySelectorAll('.runnable-code'));
                const multi = blocks.find((b) => b.innerText.includes('#import "styles/theme.typ"')) || blocks[blocks.length - 1];
                multi.dataset.smokeTarget = 'typst-multi';
                const svgBtn = Array.from(multi.querySelectorAll('.lyre-segmented button')).find((b) => b.textContent.trim() === 'SVG');
                if (svgBtn) svgBtn.click();
                multi.scrollIntoView({ block: 'center' });
            })()`);
            await wait("document.querySelector('[data-smoke-target=\"typst-multi\"] .button--primary')?.textContent.includes('Compile SVG')");
            await page.evaluate("document.querySelector('[data-smoke-target=\"typst-multi\"] .button--primary').click()");
            await wait("Boolean(document.querySelector('[data-smoke-target=\"typst-multi\"] .lyre-preview-svg svg'))", 30000);
            await save('typst');
            await wait('Boolean(document.querySelector(".language-typst .token.keyword"))');
            await page.evaluate(`(() => {
                const select = document.querySelector('.lyre-pdf-standard select');
                select.value = '1.7+a-2a+ua-1';
                select.dispatchEvent(new Event('change', { bubbles: true }));
            })()`);
            const sample = "document.querySelector('.lyre-pdf-standard').closest('.runnable-code')";
            await page.evaluate(`${sample}.querySelector('.button--primary').click()`);
            await wait(`Boolean(${sample}.querySelector('iframe.lyre-preview-frame'))`, 30000);
            assert.ok(await page.evaluate(`(async () => {
                const link = ${sample}.querySelector('a[download]');
                const pdf = await (await fetch(link.href)).text();
                return pdf.includes('<pdfaid:part>2</pdfaid:part>') &&
                    pdf.includes('<pdfaid:conformance>A</pdfaid:conformance>') &&
                    pdf.includes('<pdfuaid:part>1</pdfuaid:part>');
            })()`), 'Expected a PDF/A-2a and PDF/UA-1 declaration in the downloaded file');

            const compileHtmlExamples = async (slug, expected) => {
                await go(`/docs/user/${slug}/`, '.runnable-code');
                await page.evaluate(`(() => {
                    for (const button of document.querySelectorAll('.runnable-code .button--primary')) {
                        if (button.textContent.includes('Compile HTML')) button.click();
                    }
                })()`);
                await wait(
                    `document.querySelectorAll('.lyre-preview-html').length === ${expected.length}`,
                    30000,
                );
                const results = await page.evaluate(
                    "Array.from(document.querySelectorAll('.lyre-preview-html'), frame => frame.srcdoc)",
                );
                for (const [i, markers] of expected.entries()) {
                    for (const marker of markers) {
                        assert.ok(
                            results[i].includes(marker),
                            `Missing ${marker} in ${slug} preview ${i + 1}`,
                        );
                    }
                }
            };
            await compileHtmlExamples('publishing', [
                ['data:image/svg+xml', '2.50 V'],
                ['data:image/svg+xml', '36.1 cm'],
            ]);
            await save('texlyre-publishing');
            await page.evaluate(`(() => {
                for (const button of document.querySelectorAll('[aria-label="Output format"] button')) {
                    if (button.textContent.trim() === 'PDF') button.click();
                }
            })()`);
            await wait(
                "document.querySelectorAll('.lyre-preview-frame:not(.lyre-preview-html)').length === 2",
                30000,
            );

            await compileHtmlExamples('quarto-and-notebooks', [
                ['lang="de"', 'lang="en"', 'Alice'],
                ['100 pixels', '1060'],
            ]);
            await save('texlyre-quarto');
            await go('/docs/user/references-and-editors/', '.theme-doc-markdown');
            await save('texlyre-references');
            await go('/docs/developer/reference/publication-benchmarks/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-texlyre');
        }
        await go('/docs/user/explore-and-sessions/', '.runnable-code');
        await page.evaluate(`(() => {
            const buttons = Array.from(document.querySelectorAll('.lyre-toolbar-actions button'))
                .filter((b) => b.textContent.includes('Open in LyreLabs viewer'));
            for (const btn of buttons) btn.click();
        })()`);
        await wait("document.querySelectorAll('.lyre-viewer-host').length >= 2", 20000);
        await wait("!document.body.innerText.includes('Loading LyreLabs viewport')", 20000);
        const exploreErrors = await page.evaluate(
            "Array.from(document.querySelectorAll('.runnable-code [role=alert]'), (el) => el.textContent)",
        );
        assert.deepEqual(exploreErrors, [], `Viewer errors on explore page: ${exploreErrors.join('; ')}`);
        await page.evaluate("document.querySelector('.lyre-viewer-shell')?.scrollIntoView({block:'center'})");
        await sleep(300);
        await save('explore-viewers');
        if (enabled('codelyre')) {
            await go('/docs/user/ide-and-tasks/', '.runnable-code');
            await page.evaluate('document.querySelector(".code-run-toolbar button").click()');
            await wait(
                'document.querySelector(".code-output")?.innerText.includes("After 5 s: 99.33% of the input voltage")',
                20000,
            );
            await page.evaluate(
                'document.querySelector(".runnable-code").scrollIntoView({block:"center"})',
            );
            await save('code');
            await go('/docs/developer/reference/execution-benchmarks/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-codelyre');
        }
        if (enabled('mlyre')) {
            await go('/docs/user/evaluation/', '.theme-doc-markdown');
            await save('mlyre-evaluation');
            await go('/docs/developer/reference/evaluation-benchmarks/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-mlyre');
        }
        if (enabled('circlyre')) {
            await go('/docs/developer/reference/benchmarks/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-circlyre');
        }
        if (!scoped) {
            await go('/docs/developer/reference/import-compatibility/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-imports');
            await go('/docs/developer/reference/viewer-compatibility/', '.plotly-canvas svg.main-svg');
            await checkPlotlyCharts();
            await save('bench-viewers');
        }
        for (const [pack, path, shotName] of [
            ['data', '/docs/user/datasets/', 'datalyre-datasets'],
            ['scilyre', '/docs/user/scientific-viewers-and-simulation/', 'scilyre-viewers'],
            ['cadlyre', '/docs/user/cad-design/', 'cadlyre-design'],
            ['simlyre', '/docs/user/simulation-and-training/', 'simlyre-simulation'],
            ['explyre', '/docs/user/psychopy/', 'explyre-psychopy'],
        ]) {
            if (!enabled(pack)) continue;
            await go(path, '.theme-doc-markdown');
            if (pack === 'scilyre') {
                await page.evaluate(`(() => {
                    const buttons = Array.from(document.querySelectorAll('.lyre-toolbar-actions button'))
                        .filter((b) => b.textContent.includes('Open in LyreLabs viewer'));
                    for (const btn of buttons) btn.click();
                })()`);
                await wait("document.querySelectorAll('.lyre-viewer-host').length >= 3", 20000);
                await wait("!document.body.innerText.includes('Loading LyreLabs viewport')", 25000);
                const viewerErrors = await page.evaluate(
                    "Array.from(document.querySelectorAll('.runnable-code [role=alert]'), (el) => el.textContent)",
                );
                assert.deepEqual(viewerErrors, [], `Viewer errors on scilyre page: ${viewerErrors.join('; ')}`);
                // Verify dynamic multi-viewer discovery on charging.csv (Paged CSV / TSV + Multichannel signals)
                const csvMulti = await page.evaluate(
                    "document.querySelectorAll('.runnable-code [aria-label=\"Compatible viewers\"] button').length >= 2",
                );
                assert.ok(csvMulti, 'Expected dynamic viewer switcher with >= 2 compatible viewers for CSV');
                await page.evaluate(
                    "document.querySelectorAll('.lyre-viewer-shell')[2]?.scrollIntoView({block:'center'})",
                );
                await sleep(300);
                await save('scilyre-3d');
                // Verify spatial-scene-surface fills the viewer host (not collapsed to 100px)
                const moleculeHeight = await page.evaluate(
                    "document.querySelectorAll('.lyre-viewer-shell')[2]?.querySelector('.spatial-scene-surface')?.getBoundingClientRect().height || 0",
                );
                assert.ok(moleculeHeight > 220, `Expected full-height 3D molecular viewport (>220px), got ${moleculeHeight}px`);
                await page.evaluate(
                    "document.querySelector('.lyre-viewer-shell')?.scrollIntoView({block:'center'})",
                );
                await sleep(200);
            }
            await save(shotName);
        }
        const href = await page.evaluate('document.querySelector(".doc-download a").href');
        assert.ok((await fetch(href)).ok);
        await go('/docs/user/chelys/', '.theme-doc-markdown');
        await go('/docs/developer/chelys/', '.theme-doc-markdown');
        await go('/download/', '.download-page');
        assert.ok(await page.evaluate(`Boolean(document.querySelector('#chelys a[href*="apps.microsoft.com/detail/9P96Z1WPB4WK"] svg'))`));
        assert.ok(await page.evaluate(`(() => {
            const control = document.querySelector('#chelys summary');
            const closed = getComputedStyle(control, '::before').transform;
            control.click();
            return control.parentElement.open && getComputedStyle(control).cursor === 'pointer'
                && closed !== 'none' && closed !== getComputedStyle(control, '::before').transform;
        })()`));
        for (const manager of ['pnpm', 'yarn', 'bun', 'npm']) {
            await page.evaluate(`Array.from(document.querySelectorAll('#chelys [role=tab]')).find(t => t.textContent === '${manager}').click()`);
            await wait(`document.querySelector('#chelys').innerText.includes('${manager} run dev') && document.querySelectorAll('.download-page [role=tab][aria-selected=true]').length === 2`);
        }
        await page.evaluate("document.querySelector('#chelys details').open = false");
        for (const href of await page.evaluate(
            'Array.from(document.querySelectorAll("a[download]"), a=>a.href)',
        )) {
            const bytes = new Uint8Array(await (await fetch(href)).arrayBuffer());
            assert.equal(String.fromCharCode(...bytes.slice(0, 2)), 'PK');
        }
        await save('download');
        await go('/docs/user/walkthroughs/', '.theme-doc-markdown');
        const wtCheck = await page.evaluate(`(() => ({
            cards: document.querySelectorAll('.walkthrough-grid .guide-card').length,
            initialVideos: document.querySelectorAll('.walkthrough-grid video').length,
            posters: document.querySelectorAll('.walkthrough-grid .guide-video-poster').length,
        }))()`);
        assert.ok(wtCheck.cards > 0 && wtCheck.cards <= 9, `Expected paginated cards (<=9), got ${wtCheck.cards}`);
        assert.equal(wtCheck.initialVideos, 0, 'Expected zero active <video> decoders before clicking Play');
        if (wtCheck.posters >= 2) {
            await page.evaluate('document.querySelectorAll(".walkthrough-grid .guide-video-poster")[0].click()');
            await wait('document.querySelectorAll(".walkthrough-grid video").length === 1');
            await page.evaluate('document.querySelectorAll(".walkthrough-grid .guide-video-poster")[0].click()');
            await wait('document.querySelectorAll(".walkthrough-grid video").length === 1');
        }
        if (
            catalogue.walkthroughs['vehicle-link']?.variants?.some(
                (v) => v.theme === 'dark' && v.language === 'de',
            )
        ) {
            await page.evaluate(
                `(()=>{const select=document.querySelector('.media-language-control select');select.value='de';select.dispatchEvent(new Event('change',{bubbles:true}));})()`,
            );
            await wait(
                `Array.from(document.querySelectorAll('.walkthrough-grid img')).some((img) => img.src.includes('/variants/dark/de/'))`,
            );
            await go('/docs/user/getting-started/', '.guide-media');
            await wait(
                `document.querySelector('.guide-media img')?.src.includes('/variants/dark/de/')`,
            );
            await page.evaluate(`localStorage.removeItem('lyrelabs-docs-media-language')`);
            await go('/docs/user/walkthroughs/', '.walkthrough-grid');
        }
        await save('walkthroughs');
        await go('/', '.navbar__search-input');
        await page.evaluate(
            `(()=>{const input=document.querySelector(".navbar__search-input");input.focus();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"annotation");input.dispatchEvent(new Event("input",{bubbles:true}));})()`,
        );
        await wait(
            'document.querySelector(".navbar")?.innerText.toLowerCase().includes("annotation") || document.querySelector("[class*=suggestion]")?.innerText.toLowerCase().includes("annotation")',
        );
        await save('search');
        await page.viewport(390, 844);
        await go('/', '.home-hero');
        assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
        await checkCarousel();
        await save('mobile');
        await go('/contact/', 'footer a[href$="/privacy/"]');
        await go('/privacy/', 'article #contact-form');
        assert.ok(await page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'));
        assert.ok(await page.evaluate(`document.querySelector('#contact-form + p + p + p a')?.href === 'https://www.cloudflare.com/privacypolicy/'`));
        assert.ok(await page.evaluate(`document.querySelector('article').innerText.trim().endsWith('Version 1')`));
        await go('/docs/user/settings-and-plugins/', '.settings-path');
        assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
        assert.ok(
            await page.evaluate(
                'Array.from(document.querySelectorAll(".ui-path")).every(el=>el.getBoundingClientRect().width<=innerWidth)',
            ),
        );
        await save('mobile-settings');
        for (const path of samples) {
            await go(path, '.theme-doc-markdown details');
            await page.evaluate(
                "document.querySelector('.theme-doc-markdown details summary').click()",
            );
            await wait(
                "document.querySelector('.theme-doc-markdown details[open] table a')?.getBoundingClientRect().height > 0",
            );
            assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
        }
        console.log(
            'Documentation browser checks passed for the selected chapters, downloads, search and responsive layout.',
        );
    });
} finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
}
