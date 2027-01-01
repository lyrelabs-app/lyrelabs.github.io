// docusaurus.home.ts
import type { Options, ThemeConfig } from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import guides from './docusaurus.config.ts';

const theme = guides.themeConfig as ThemeConfig;
const guide = (path = '') => new URL(guides.baseUrl + path, guides.url).href;
const external = (label: string, href: string) => ({ label, href, target: '_self' });
const config: Config = {
    title: guides.title,
    url: guides.url,
    baseUrl: '/',
    tagline: 'A research lab in your browser',
    trailingSlash: true,
    staticDirectories: ['public'],
    favicon: 'favicon.ico',
    plugins: [require.resolve('./scripts/robots.cjs'), require.resolve('./scripts/home-assets.cjs')],
    customFields: {
        ...guides.customFields,
        guideBase: guides.baseUrl,
        viewerEntry: process.env.LYRELABS_DOCS_RUNTIME_ROOT ? '/assets/explore/docs-api.js' : undefined,
        splash: process.env.LYRELABS_SITE_SPLASH,
        applications: JSON.parse(process.env.LYRELABS_SITE_APPS || '[]'),
    },
    presets: [
        [
            'classic',
            {
                docs: false,
                blog: { showReadingTime: true },
                pages: { path: 'src/home', include: ['index.tsx', 'contact.tsx', 'privacy.tsx'] },
                theme: { customCss: ['./src/css/custom.css', './src/generated/theme.css'] },
            } satisfies Options,
        ],
    ],
    themeConfig: {
        colorMode: theme.colorMode,
        navbar: {
            title: guides.title,
            logo: theme.navbar?.logo,
            items: [
                { href: '/#workspace', label: 'Workspace', position: 'left' },
                { href: '/#apps', label: 'Apps', position: 'left' },
                { ...external('Documentation', guide()), position: 'left' },
                { ...external('Chelys', '/#chelys'), position: 'left' },
                { to: '/blog', label: 'Blog', position: 'left' },
                {
                    ...external('Download', guide('download/')),
                    position: 'right',
                    className: 'navbar-download',
                },
                {
                    ...external('Open LyreLabs', String(guides.customFields?.appUrl)),
                    position: 'right',
                    className: 'navbar-workspace',
                },
            ],
        },
        footer: {
            links: [
                {
                    title: 'Learn',
                    items: [
                        external('Getting started', guide('docs/user/getting-started/')),
                        external('Example projects', guide('docs/user/examples/')),
                        external('Video guides', guide('docs/user/walkthroughs/')),
                    ],
                },
                {
                    title: 'Build',
                    items: [
                        external('Download and install', guide('download/')),
                        external('Architecture', guide('docs/developer/architecture/')),
                        external('Settings and plugins', guide('docs/user/settings-and-plugins/')),
                    ],
                },
                {
                    title: 'Project',
                    items: [
                        external('Contact', '/contact/'),
                        external('Privacy policy', '/privacy/'),
                        external('GitHub', 'https://github.com/lyrelabs-app/lyrelabs'),
                        external('Release media', String(guides.customFields?.mediaRelease)),
                        external('Attributions', guide('docs/user/attributions/')),
                        external('Example credits', new URL('/assets/explore/credits.txt', guides.url).href),
                    ],
                },
            ],
            copyright: guides.title,
        },
    } satisfies ThemeConfig,
};
export default config;
