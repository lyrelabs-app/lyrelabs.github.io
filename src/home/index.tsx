// src/home/index.tsx
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import React, { useState } from 'react';

import { WorkspacePreview } from '../components/GuideMedia';
import catalogue from '../generated/media.json';
import AppDirectory, { type App } from './AppDirectory';
import ExploreCarousel from './ExploreCarousel';
import ChelysLogo from './chelys.svg';
import './home.css';

const examples = [
    {
        id: 'robot-replay-motion',
        label: 'Inspect a recording',
        text: 'Replay a robot arm movement and scrub through the joint positions frame by frame.',
        guide: 'simulation-and-training',
    },
    {
        id: 'flow-canvas',
        label: 'Build an analysis',
        text: 'Connect inputs, processing steps and viewers in a flow. Run it again with a different recording.',
        guide: 'flows-and-environments',
    },
    {
        id: 'optical-diffraction',
        label: 'Test a prediction',
        text: 'Adjust the spacing between two slits and see how the bright fringes move on the screen.',
        guide: 'scientific-viewers-and-simulation',
    },
    {
        id: 'texlyre-touying',
        label: 'Present the results',
        text: 'Write slides in Typst and check each step of an animation beside the source.',
        guide: 'typst',
    },
].filter(({ id }) => id in catalogue.screenshots);

function Examples({ base }: { base: string }) {
    const [current, select] = useState(0);
    if (!examples.length)
        return (
            <p>
                Compare recordings on a common timeline, connect analysis steps in a flow and
                compile a manuscript alongside the results.
            </p>
        );
    return (
        <div className="lab-examples">
            <div>
                {examples.map(({ id, label, text, guide }, i) => (
                    <div className="lab-choice" data-selected={current === i} key={id}>
                        <button
                            type="button"
                            aria-expanded={current === i}
                            aria-controls={id}
                            onClick={() => select(i)}
                        >
                            {label}
                        </button>
                        <div id={id} hidden={current !== i}>
                            <p>{text}</p>
                            <a href={base + 'docs/user/' + guide + '/'}>Read the guide →</a>
                        </div>
                    </div>
                ))}
            </div>
            <WorkspacePreview id={examples[current].id} prefix={base} />
        </div>
    );
}

export default function Home() {
    const {
        siteConfig: { customFields },
    } = useDocusaurusContext();
    const brokenLinks = useBrokenLinks();
    brokenLinks.collectAnchor('workspace');
    brokenLinks.collectAnchor('chelys');
    brokenLinks.collectAnchor('apps');
    const base = String(customFields?.guideBase);
    const apps = customFields?.applications as App[];
    return (
        <Layout description="Analyse recordings, simulate experiments and publish research in LyreLabs. Open the full workspace or choose a specialised browser app.">
            <main className="lab-home">
                <section className="lab-hero">
                    <div>
                        <h1>
                            A research lab
                            <br />
                            <span>in your browser</span>
                        </h1>
                        <p>
                            Analyse recordings, run simulations and write papers in one project.
                            Keep files on your device or invite collaborators to work with you.
                        </p>
                        <div className="home-actions">
                            <a
                                className="button button--primary"
                                href={String(customFields?.appUrl)}
                            >
                                Open LyreLabs ↗
                            </a>
                            <a
                                className="button button--secondary"
                                href={base + 'docs/user/examples/'}
                            >
                                Explore examples →
                            </a>
                        </div>
                    </div>
                    <ExploreCarousel />
                </section>
                <section id="workspace">
                    <p className="home-kicker">Workspace</p>
                    <h2>Working with LyreLabs</h2>
                    <Examples base={base} />
                    <a className="lab-more" href={base + 'docs/user/walkthroughs/'}>
                        Watch the video guides →
                    </a>
                </section>
                <section id="chelys">
                    <p className="home-kicker">Desktop infrastructure</p>
                    <h2 className="lab-host"><ChelysLogo width="44" height="44" aria-hidden="true" />Chelys</h2>
                    <p>
                        Run tools on a computer you control. Connect a workspace to use its language
                        servers, compile a document or share a service with collaborators.
                    </p>
                    <div className="home-actions">
                        <a className="button button--primary" href={base + 'download/#chelys'}>Download Chelys</a>
                        <a className="button button--secondary" href={base + 'docs/user/chelys/'}>Connect a workspace</a>
                    </div>
                </section>
                <section id="apps">
                    <p className="home-kicker">Apps</p>
                    <AppDirectory apps={apps} guideBase={base} />
                </section>
                <section className="lab-offline">
                    <div>
                        <h2>Work offline</h2>
                        <p>
                            Download the guides, install the browser extension or build a local copy
                            of LyreLabs.
                        </p>
                    </div>
                    <a className="button button--secondary" href={base + 'download/'}>
                        Download and install →
                    </a>
                </section>
            </main>
        </Layout>
    );
}
