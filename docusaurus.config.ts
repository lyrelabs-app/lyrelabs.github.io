// docusaurus.config.ts
import type { Options, ThemeConfig } from '@docusaurus/preset-classic';
import npm2yarn from '@docusaurus/remark-plugin-npm2yarn';
import type { Config } from '@docusaurus/types';
import { themes } from 'prism-react-renderer';

import { version } from './package.json';
import branding from './src/generated/branding.json';
import navigation from './src/generated/navigation.json';
import pluginList from './src/generated/plugins.json';

const configOrigin = process.env.LYRELABS_DOCS_URL || 'http://localhost:3000';
const appTitle = process.env.LYRELABS_DOCS_TITLE || 'LyreLabs';
const appUrl = process.env.LYRELABS_APP_URL || 'http://localhost:8000';
const baseUrl = '/' + (process.env.LYRELABS_DOCS_BASE_URL || '').replace(/^\/+|\/+$/g, '');
const mediaOrigin = process.env.LYRELABS_DOCS_MEDIA_ORIGIN;
if (mediaOrigin && (!mediaOrigin.startsWith('https://') || new URL(mediaOrigin).origin !== mediaOrigin))
    throw Error('Use an HTTPS media origin without a path or trailing slash');
const plugins: { id: string; owner: string; entry: string; options?: Record<string, unknown> }[] =
    pluginList;
const config: Config = {
    plugins: [
        baseUrl === '/' && require.resolve('./scripts/robots.cjs'),
        ...plugins.map(({ id, owner, entry, options }) => [
            require.resolve('./src/generated/plugins/' + owner + '/' + entry),
            { ...options, id },
        ] as [string, Record<string, unknown>]),
    ],
    staticDirectories: baseUrl === '/' ? ['static', 'public'] : ['static'],
    title: appTitle,
    tagline: process.env.LYRELABS_DOCS_TAGLINE || 'Research workspace documentation',
    url: configOrigin,
    baseUrl: baseUrl === '/' ? '/' : baseUrl + '/',
    favicon: branding.srcDark ? undefined : branding.icon,
    trailingSlash: true,
    onBrokenLinks: 'throw',
    markdown: { format: 'detect', hooks: { onBrokenMarkdownLinks: 'throw' } },
    i18n: { defaultLocale: 'en', locales: ['en'] },
    customFields: {
        appUrl,
        mediaOrigin: mediaOrigin || '',
        mediaRelease: `https://github.com/lyrelabs-app/lyrelabs/releases/tag/${encodeURIComponent(process.env.LYRELABS_MEDIA_TAG || 'v' + version)}`,
        appId: process.env.LYRELABS_DOCS_APP || 'lyrelabs',
        hasExtension: process.env.LYRELABS_DOCS_EXTENSION !== 'false',
    },
    presets: [
        [
            'classic',
            {
                docs: {
                    path: './.synced-docs',
                    sidebarPath: './sidebars.ts',
                    showLastUpdateTime: false,
                    remarkPlugins: [[npm2yarn, { sync: true }]],
                },
                blog: baseUrl === '/' ? { showReadingTime: true } : false,
                pages: baseUrl === '/' ? {} : { exclude: ['**/contact.tsx', '**/privacy.tsx'] },
                theme: { customCss: ['./src/css/custom.css', './src/generated/theme.css'] },
            } satisfies Options,
        ],
    ],
    themes: [
        [
            '@easyops-cn/docusaurus-search-local',
            {
                docsDir: '.synced-docs',
                hashed: true,
                indexDocs: true,
                indexPages: true,
                indexBlog: false,
                docsRouteBasePath: '/docs',
                explicitSearchResultPath: true,
            },
        ],
    ],
    themeConfig: {
        colorMode: { defaultMode: 'dark', respectPrefersColorScheme: true },
        navbar: {
            title: appTitle,
            logo: {
                alt: appTitle,
                src: branding.src,
                srcDark: branding.srcDark ?? undefined,
                href: new URL('/', configOrigin).href,
            },
            items: [
                { type: 'docSidebar', sidebarId: 'user', position: 'left', label: 'User guide' },
                {
                    type: 'docSidebar',
                    sidebarId: 'developer',
                    position: 'left',
                    label: 'Developer',
                },
                { to: '/docs/user/walkthroughs', label: 'Video guides', position: 'left' },
                { type: 'search', position: 'right' },
                {
                    to: '/download',
                    label: 'Download',
                    position: 'right',
                    className: 'navbar-download',
                },
                {
                    href: appUrl,
                    label: 'Open workspace',
                    position: 'right',
                    className: 'navbar-workspace',
                },
            ],
        },
        footer: {
            style: 'dark',
            links: [
                {
                    title: 'Workspace',
                    items: [
                        { label: 'Getting started', to: '/docs/user/getting-started' },
                        { label: 'Examples', to: '/docs/user/examples' },
                        { label: 'Video guides', to: '/docs/user/walkthroughs' },
                    ],
                },
                {
                    title: 'Development',
                    items: [
                        { label: 'Architecture', to: '/docs/developer/architecture' },
                        ...(navigation.some(({ id }) => id === 'developer/execution')
                            ? [{ label: 'Execution', to: '/docs/developer/execution' }]
                            : []),
                        { label: 'Testing', to: '/docs/developer/testing' },
                    ],
                },
                {
                    title: 'Resources',
                    items: [
                        ...(process.env.LYRELABS_DOCS_SHARED_RUNTIME === '1' && baseUrl !== '/'
                            ? [{ label: 'LyreLabs home', href: configOrigin, target: '_self' }]
                            : []),
                        { label: 'Download and install', to: '/download' },
                        { label: 'Settings and plugins', to: '/docs/user/settings-and-plugins' },
                        { label: 'Attributions', to: '/docs/user/attributions' },
                        { label: 'Chelys', to: '/docs/user/chelys' },
                        { label: 'Privacy policy', href: new URL('/privacy/', configOrigin).href, target: '_self' },
                        { label: 'Contact', href: new URL('/contact/', configOrigin).href, target: '_self' },
                        { label: 'Blog', href: new URL('/blog/', configOrigin).href },
                    ],
                },
            ],
            copyright: appTitle + ' documentation',
        },
        prism: {
            theme: themes.github,
            darkTheme: themes.vsDark,
            additionalLanguages: ['bash', 'python', 'matlab', 'cpp', 'yaml', 'json', 'rust', 'latex', 'asciidoc'],
        },
        docs: { sidebar: { hideable: true, autoCollapseCategories: true } },
    } satisfies ThemeConfig,
};
export default config;
