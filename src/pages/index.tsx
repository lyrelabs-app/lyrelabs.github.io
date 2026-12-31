// src/pages/index.tsx

import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import React from 'react';

import { WorkspaceCarousel } from '../components/GuideMedia';
import navigation from '../generated/navigation.json';
import ChelysLogo from '../home/chelys.svg';

export default function Home() {
    const {
        siteConfig: { title, tagline, customFields },
    } = useDocusaurusContext();
    return (
        <Layout title="Documentation" description={tagline}>
            <main className="docs-home">
                <div className="home-hero">
                    <div className="home-copy">
                        <p className="home-kicker">{title} documentation</p>
                        <h1>{title} guides</h1>
                        <p className="home-description">
                            {title !== 'LyreLabs' ? (
                                tagline
                            ) : (
                                <>
                                    Explore data, annotate observations, build computational Flows
                                    and run interactive experiments. Learn the workspace, or extend
                                    the platform.
                                </>
                            )}
                        </p>
                        <div className="home-actions">
                            <Link
                                className="button button--primary"
                                to="/docs/user/getting-started"
                            >
                                Get started
                            </Link>
                            <Link className="button button--secondary" to="/docs/user/walkthroughs">
                                Watch video guides
                            </Link>
                        </div>
                    </div>
                    <WorkspaceCarousel />
                </div>
                <section className="guide-card desktop-guide">
                    <ChelysLogo width="48" height="48" aria-hidden="true" />
                    <div>
                        <h2>Chelys desktop</h2>
                        <p>Connect {title} to a workstation and share its tools with a project.</p>
                        <div className="desktop-links">
                            <Link to="/docs/user/chelys">Set up a host</Link>
                            <Link to="/docs/developer/chelys">Develop a recipe</Link>
                            <Link to="/docs/developer/reference/chelys-benchmarks">Benchmarks</Link>
                        </div>
                    </div>
                </section>
                <div className="home-sections">
                    <article className="guide-card">
                        <h2>User guide</h2>
                        <p>
                            Create a project, open an example and choose the tools you need.
                        </p>
                        <Link to="/docs/user">Explore the user guide →</Link>
                        <ul>
                            {navigation.some(({ id }) => id === 'user/explore-and-sessions') && (
                                <li>
                                    <Link to="/docs/user/explore-and-sessions">
                                        Explore and sessions
                                    </Link>
                                </li>
                            )}
                            {navigation.some(({ id }) => id === 'user/flows-and-environments') && (
                                <li>
                                    <Link to="/docs/user/flows-and-environments">
                                        Flows and environments
                                    </Link>
                                </li>
                            )}
                            <li>
                                <Link to="/docs/user/examples">Example projects</Link>
                            </li>
                        </ul>
                    </article>
                    <article className="guide-card">
                        <h2>Developer reference</h2>
                        <p>
                            Architecture, APIs, runtime boundaries, plugins and interface standards.
                        </p>
                        <Link to="/docs/developer">Browse the developer reference →</Link>
                        <ul>
                            <li>
                                <Link to="/docs/developer/architecture">Platform architecture</Link>
                            </li>
                            {navigation.some(({ id }) => id === 'developer/execution') && (
                                <li>
                                    <Link to="/docs/developer/execution">
                                        Execution and backends
                                    </Link>
                                </li>
                            )}
                            <li>
                                <Link to="/docs/developer/themes">Layouts and palettes</Link>
                            </li>
                            <li>
                                <Link to="/docs/developer/testing">Testing and capture</Link>
                            </li>
                        </ul>
                    </article>
                    <article className="guide-card">
                        <h2>Install and configure</h2>
                        <p>
                            {customFields?.hasExtension
                                ? `Run ${title} locally, install the browser extension or download the guides.`
                                : `Run ${title} locally or download the guides for offline use.`}
                        </p>
                        <Link to="/download">Download and install →</Link>
                        <ul>
                            <li>
                                <Link to="/docs/user/settings-and-plugins">
                                    Settings and plugins
                                </Link>
                            </li>
                            <li>
                                <Link to="/docs/user/projects-and-chelys">
                                    Projects and storage
                                </Link>
                            </li>
                        </ul>
                    </article>
                </div>
            </main>
        </Layout>
    );
}
