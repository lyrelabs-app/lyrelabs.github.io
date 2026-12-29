// docs/core/plugins/lyrelabs-runtime/Viewer.tsx
// Declarative MDX component that dynamically resolves and mounts any registered
// LyreLabs Explore or IDE viewer for inline text or remote/binary URL assets.

import useBaseUrl from '@docusaurus/useBaseUrl';
import React, { useEffect, useRef, useState } from 'react';

import { getPageFiles } from './pageContext';
import {
    type LyreLabsMountedViewer,
    type LyreLabsViewerDescriptor,
    ensureViewerStyles,
    loadLyreLabsRuntime,
    useRuntimePaths,
} from './runtime';

export interface LyreLabsViewerProps {
    viewer?: string;
    name?: string;
    source?: string;
    src?: string;
    mime?: string;
    caption?: string;
    height?: number;
    open?: boolean;
}

export default function LyreLabsViewer({
    viewer,
    name,
    source,
    src,
    mime,
    caption,
    height = 380,
    open = false,
}: LyreLabsViewerProps) {
    const runtimePaths = useRuntimePaths();
    const resolvedSrc = useBaseUrl(src || '');
    const displayName = name || (src ? src.split('/').pop() || 'asset' : 'asset.txt');
    const [active, setActive] = useState(open);
    const [loading, setLoading] = useState(false);
    const [selectedViewer, setSelectedViewer] = useState<string | undefined>(viewer);
    const [compatible, setCompatible] = useState<readonly LyreLabsViewerDescriptor[]>([]);
    const [label, setLabel] = useState(viewer || 'LyreLabs Explore viewer');
    const [error, setError] = useState('');
    const hostRef = useRef<HTMLDivElement>(null);
    const mountedRef = useRef<LyreLabsMountedViewer | null>(null);

    useEffect(() => {
        if (!active) return;
        const host = hostRef.current;
        if (!host) return;
        const controller = new AbortController();
        setLoading(true);
        setError('');
        ensureViewerStyles(runtimePaths);
        host.innerHTML = '';

        loadLyreLabsRuntime(runtimePaths)
            .then((api) =>
                api.viewers.mount({
                    host,
                    name: displayName,
                    content: source,
                    src: src ? resolvedSrc : undefined,
                    mime,
                    viewerId: selectedViewer,
                    files: getPageFiles(displayName),
                    signal: controller.signal,
                }),
            )
            .then((mounted) => {
                if (controller.signal.aborted) {
                    mounted.dispose();
                    return;
                }
                mountedRef.current = mounted;
                setCompatible(mounted.compatible);
                setSelectedViewer(mounted.descriptor.id);
                setLabel(`${mounted.descriptor.name} (${mounted.descriptor.id})`);
                setLoading(false);
            })
            .catch((cause) => {
                if (!controller.signal.aborted) {
                    setError(String(cause));
                    setLoading(false);
                }
            });

        return () => {
            controller.abort();
            mountedRef.current?.dispose();
            mountedRef.current = null;
        };
    }, [active, runtimePaths, displayName, source, src, resolvedSrc, mime, selectedViewer]);

    return (
        <figure className="runnable-code lyre-embedded-viewer">
            <div className="code-run-toolbar lyre-runtime-toolbar">
                <div className="lyre-toolbar-meta">
                    <span>
                        {label} · <code>{displayName}</code>
                    </span>
                </div>
                <div className="lyre-toolbar-actions">
                    {active && compatible.length > 1 && (
                        <div className="lyre-segmented" role="group" aria-label="Compatible viewers">
                            {compatible.map((desc) => (
                                <button
                                    key={desc.id}
                                    type="button"
                                    aria-pressed={selectedViewer === desc.id}
                                    onClick={() => setSelectedViewer(desc.id)}
                                >
                                    {desc.name}
                                </button>
                            ))}
                        </div>
                    )}
                    <button
                        className="button button--primary button--sm"
                        type="button"
                        onClick={() => setActive((prev) => !prev)}
                    >
                        {active ? 'Hide viewer' : 'Open in LyreLabs viewer'}
                    </button>
                </div>
            </div>
            {error && (
                <pre className="code-output" role="alert">
                    {error}
                </pre>
            )}
            {active && (
                <div className="lyre-viewer-shell">
                    {loading && <div className="lyre-viewer-status">Loading LyreLabs viewport…</div>}
                    <div
                        ref={hostRef}
                        className="lyre-viewer-host"
                        style={{ height: `${height}px` }}
                    />
                </div>
            )}
            {caption && <figcaption className="lyre-viewer-caption">{caption}</figcaption>}
        </figure>
    );
}
