// src/pages/download.tsx

import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import InstallCommands from '../components/InstallCommands';
import Layout from '@theme/Layout';
import React from 'react';

import ChelysLogo from '../home/chelys.svg';
import StoreBadge from '../components/microsoft-store-badge.svg';
import BrandMark from '../components/BrandMark';

export default function Download() {
    const user = useBaseUrl('downloads/lyrelabs-user-guide.zip');
    const dev = useBaseUrl('downloads/lyrelabs-developer-reference.zip');
    const {
        siteConfig: { title, customFields },
    } = useDocusaurusContext();
    const repository = String(customFields?.appId);
    return (
        <Layout
            title="Download and install"
            description={`Install ${title} and take the guides offline.`}
        >
            <main className="download-page">
                <div className="download-title">
                    <BrandMark size={48} />
                    <h1>Download and install {title}</h1>
                </div>
                <div className="home-sections two-columns">
                    <section className="guide-card">
                        <h2>Browser workspace</h2>
                        <p>
                            Open {title} and start a project on this device. No installation is
                            required.
                        </p>
                        <a className="button button--primary" href={String(customFields?.appUrl)}>
                            Open workspace ↗
                        </a>
                    </section>
                    <section className="guide-card">
                        <h2>Examples and recordings</h2>
                        <p>
                            Choose the archives that start with <code>{repository}-</code> for
                            project files, screenshots and video guides.
                        </p>
                        <a
                            className="button button--secondary"
                            href={String(customFields?.mediaRelease)}
                        >
                            Browse release files ↗
                        </a>
                    </section>
                </div>
                <section className="guide-card" id="chelys">
                    <h2 className="download-title"><ChelysLogo width="32" height="32" aria-hidden="true" />Chelys desktop</h2>
                    <p>
                        Install Chelys on the computer that runs your tools. Once you have installed it,
                        <Link to="/docs/user/chelys"> pair that computer with {title}</Link> so you can use
                        its services from the browser.
                    </p>
                    <div className="download-channels">
                        <a className="button button--secondary" href="https://github.com/lyrelabs-app/chelys/releases">
                            Download Chelys ↗
                        </a>
                        <a href="https://apps.microsoft.com/detail/9P96Z1WPB4WK" aria-label="Get Chelys from the Microsoft Store">
                            <StoreBadge width="161" height="44" aria-hidden="true" />
                        </a>
                    </div>
                    <details>
                        <summary>Build Chelys from source</summary>
                        <p>Use a new directory with access to both repositories. Install Node.js 24, Rust 1.90 or later and the <a href="https://v2.tauri.app/start/prerequisites/">Tauri prerequisites</a> for your system.</p>
                        <InstallCommands repository="chelys" />
                    </details>
                </section>
                <section className="guide-card">
                    <h2>Local build</h2>
                    <p>
                        With Node.js 24 or later and access to the source repositories, run these
                        commands from the parent directory.
                    </p>
                    <InstallCommands repository={repository} />
                    {repository !== 'lyrelabs' && (
                        <p>
                            To use local changes in the sibling repositories, replace{' '}
                            <code>npm run build</code> with <code>npm run build -- --local</code>.
                        </p>
                    )}
                    <Link to="/docs/user/getting-started">Read installation instructions →</Link>
                </section>
                {customFields?.hasExtension === true && (
                    <section className="guide-card">
                        <h2>Browser extension</h2>
                        <p>
                            After building {title}, open the browser extension manager, enable
                            Developer mode and load the unpacked{' '}
                            <code>
                                {repository === 'lyrelabs'
                                    ? 'dist/apps/lyrelabs/extension/'
                                    : 'dist/extension/'}
                            </code>{' '}
                            directory.
                        </p>
                    </section>
                )}
                <h2>Offline documentation</h2>
                <div className="home-sections two-columns">
                    <article className="guide-card">
                        <h3>User guide</h3>
                        <p>Markdown chapters, screenshots and links to walkthroughs.</p>
                        <a href={user} download className="button button--secondary">
                            Download ZIP
                        </a>
                    </article>
                    <article className="guide-card">
                        <h3>Developer reference</h3>
                        <p>Architecture, contracts, resources and interface standards.</p>
                        <a href={dev} download className="button button--secondary">
                            Download ZIP
                        </a>
                    </article>
                </div>
            </main>
        </Layout>
    );
}
