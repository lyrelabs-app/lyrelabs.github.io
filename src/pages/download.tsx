// src/pages/download.tsx

import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CodeBlock from '@theme/CodeBlock';
import Layout from '@theme/Layout';
import React from 'react';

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
                <h1>Download and install</h1>
                <p className="home-description">
                    Open {title} in your browser or build it locally. Download the guides to read
                    them offline.
                </p>
                <section className="guide-card">
                    <h2>Browser workspace</h2>
                    <p>
                        To build {title} locally, install Node.js 24 or later and run these
                        commands from the directory containing the repository.
                    </p>
                    <a
                        className="button button--primary"
                        href={String(customFields?.appUrl)}
                    >
                        Open workspace ↗
                    </a>
                    <CodeBlock language="bash">
                        {repository === 'lyrelabs' ? 'git clone https://github.com/lyrelabs-app/lyrelabs.git\ncd lyrelabs\nnpm run install:apps\nnpm run build:full:apps\nnpm run preview:apps' : `cd ${repository}\nnpm ci\nnpm run build\nnpm run preview`}
                    </CodeBlock>
                    <p>
                        To use local changes in the sibling repositories, replace{' '}
                        <code>npm run build</code> with <code>npm run build -- --local</code>.
                    </p>
                    <Link to="/docs/user/getting-started">Read installation instructions →</Link>
                </section>
                {customFields?.hasExtension === true && (
                    <section className="guide-card">
                        <h2>Browser extension</h2>
                        <p>
                            After building {title}, open the browser extension manager, enable
                            Developer mode and load the unpacked <code>dist/extension/</code> directory.
                        </p>
                    </section>
                )}
                <h2>Offline documentation</h2>
                <p>
                    For original screenshots, walkthroughs and example projects, open the{' '}
                    <a href={String(customFields?.mediaRelease)}>LyreLabs release</a> and
                    download the archives that start with <code>{repository}-</code>.
                </p>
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
