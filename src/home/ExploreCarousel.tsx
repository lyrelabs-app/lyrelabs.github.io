// src/home/ExploreCarousel.tsx
import { useColorMode } from '@docusaurus/theme-common';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import React, { useEffect, useRef, useState } from 'react';

import { CarouselControls } from '../components/GuideMedia';
import {
    type LyreLabsMountedViewer,
    loadViewerRuntime,
} from '../generated/plugins/core/plugins/lyrelabs-runtime/runtime';
import { figure } from './figures';
import './explore.css';

const examples = [
    { id: 'arm', caption: 'Robot arm', viewerId: 'robot.urdf', file: 'arm.urdf',
        hint: 'Drag to orbit the arm.' },
    { id: 'waves', caption: 'Wave interference', viewerId: 'graph.plotly',
        hint: 'Change the wavelength of both sources.' },
    { id: 'protein', caption: 'Crambin · PDB 1CRN', viewerId: 'molecule.structure',
        file: '1crn-complete-atoms.pdb', hint: 'Rotate the protein to find three gold disulfide bridges.' },
    { id: 'lorenz', caption: 'Lorenz attractor', viewerId: 'graph.plotly',
        hint: 'Drag a box to zoom in. Double-click to reset.' },
    { id: 'novel', caption: 'Les Misérables', viewerId: 'network.relationships',
        file: 'novel.network.json', hint: 'Point to a character to see who appears with them.' },
    { id: 'sky', caption: 'Hubble eXtreme Deep Field', viewerId: 'image.deep-zoom',
        file: 'hubble_deep_field.jpg', hint: 'Pinch or scroll to zoom. Drag to explore the galaxies.' },
] as const;

type Layer = { host: HTMLElement; viewer: LyreLabsMountedViewer; dispose(): void };
const pose = (degrees: number) => {
    const offset = degrees * Math.PI / 180;
    return { previewParameters: { 'joint:elbow': offset, 'joint:wrist': -offset } };
};

export default function ExploreCarousel() {
    const { siteConfig: { customFields } } = useDocusaurusContext();
    const { colorMode } = useColorMode();
    const [index, select] = useState(0);
    const [angle, setAngle] = useState(0);
    const [wavelength, setWavelength] = useState(41);
    const [attempt, retry] = useState(0);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const stage = useRef<HTMLDivElement>(null);
    const active = useRef<Layer | null>(null);
    const splash = useRef<HTMLDivElement>(null);
    const example = examples[index];
    const api = String(customFields?.appUrl);
    const entry = customFields?.viewerEntry as string | undefined;
    const assets = customFields?.guideBase + 'runtime/lyrelabs/';

    useEffect(() => () => {
        active.current?.dispose();
        active.current = null;
    }, []);

    useEffect(() => {
        const parent = stage.current!;
        const controller = new AbortController();
        const { signal } = controller;
        const host = document.createElement('div');
        host.className = 'lyre-viewer-host';
        host.dataset.example = example.id;
        host.inert = true;
        parent.append(host);
        setStatus('loading');
        let viewer: LyreLabsMountedViewer | undefined;
        const dispose = () => {
            controller.abort();
            viewer?.dispose();
            host.remove();
        };

        async function open() {
            const runtime = await loadViewerRuntime({ assets, api, entry });
            signal.throwIfAborted();
            const input = 'file' in example
                ? { src: '/assets/explore/' + example.file }
                : figure(example.id, colorMode === 'dark', wavelength, host.clientHeight);
            viewer = await runtime.viewers.mount({ host, signal, viewerId: example.viewerId, ...input });
            if (signal.aborted) {
                viewer.dispose();
                return;
            }
            // Keep the current canvas until its replacement has painted.
            await new Promise(requestAnimationFrame);
            signal.throwIfAborted();
            const previous = active.current;
            active.current = { host, viewer, dispose };
            host.inert = false;
            host.classList.add('is-current');
            if (previous) {
                previous.host.inert = true;
                previous.host.classList.remove('is-current');
                const fade = host.getAnimations()[0];
                if (fade) fade.finished.then(previous.dispose, previous.dispose);
                else previous.dispose();
            }
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                splash.current?.querySelector<SVGAnimationElement>('[data-ready]')?.beginElement?.();
            setStatus('ready');
        }
        void open().catch(() => {
            if (signal.aborted) return;
            dispose();
            setStatus('error');
        });
        return () => {
            if (active.current?.host !== host) dispose();
        };
    }, [api, assets, entry, example, attempt, colorMode, wavelength]);

    useEffect(() => {
        if (status === 'ready' && example.id === 'arm') active.current?.viewer.update(pose(angle));
    }, [angle, status, example]);

    return (
        <figure className="lab-demo" aria-label="Interactive Explore examples" data-status={status}>
            <div className="lab-demo-scene">
                <div ref={stage} className="lab-demo-stage" aria-busy={status === 'loading'} />
                {status === 'error' ? (
                    <div role="status" className="lab-demo-error">
                        Could not load this example.
                        <button type="button" onClick={() => retry(attempt + 1)}>Retry</button>
                    </div>
                ) : (
                    <div className="lab-demo-loader" ref={splash} key={example.id}
                        role="status" aria-label="Loading example" aria-hidden={status !== 'loading'}
                        dangerouslySetInnerHTML={{ __html: String(customFields?.splash || '') }} />
                )}
            </div>
            <figcaption>
                <CarouselControls items={examples} index={index} select={select}>
                    <strong>{example.caption}</strong>
                </CarouselControls>
                <div className="lab-demo-action">
                    {example.id === 'arm' ? (
                        <label>Elbow
                            <input type="range" min="-32" max="32" value={angle}
                                aria-valuetext={angle + ' degrees'}
                                onChange={(e) => setAngle(e.currentTarget.valueAsNumber)} />
                            <output>{angle}°</output>
                        </label>
                    ) : example.id === 'waves' ? (
                        <div role="group" aria-label="Wavelength">
                            {[28, 41, 65].map((cm) => (
                                <button key={cm} type="button" aria-pressed={cm === wavelength}
                                    onClick={() => setWavelength(cm)}>{cm} cm</button>
                            ))}
                        </div>
                    ) : null}
                    <span>{example.hint}</span>
                </div>
            </figcaption>
        </figure>
    );
}
