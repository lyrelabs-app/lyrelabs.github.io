// scripts/robots.cjs
const { writeFile } = require('node:fs/promises');
const { join } = require('node:path');

module.exports = ({ siteConfig: { url } }) => ({
    name: 'robots',
    async postBuild({ outDir }) {
        const sitemap = new URL('/sitemap.xml', url);
        await writeFile(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${sitemap.href}\n`);
    },
});
