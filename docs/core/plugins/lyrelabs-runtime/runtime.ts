// docs/core/plugins/lyrelabs-runtime/runtime.ts
// Singleton browser loader for the unified LyreLabs runtime API (window.LyreLabs).

import useBaseUrl from '@docusaurus/useBaseUrl';
import { usePluginData } from '@docusaurus/useGlobalData';
import { useMemo } from 'react';

import { createBrowserRuntime } from './browser-entry.mjs';

export interface LyreLabsCompileResult {
    blob?: Blob;
    mime?: string;
    pages?: unknown[];
    warnings?: string[];
    compiler: { id: string; label: string };
    format: string;
}

export interface LyreLabsViewerDescriptor {
    id: string;
    name: string;
    description: string;
}

export interface LyreLabsMountedViewer {
    descriptor: LyreLabsViewerDescriptor;
    compatible: readonly LyreLabsViewerDescriptor[];
    update(next?: Record<string, unknown>): void;
    dispose(): void;
}

export interface LyreLabsViewerInput {
    name?: string;
    content?: string | Blob;
    src?: string;
    mime?: string;
    files?: ReadonlyMap<string, string | Blob> | Record<string, string | Blob>;
    signal?: AbortSignal;
}

export interface LyreLabsDocsRuntime {
    readonly baseUrl: string;
    readonly compilers: {
        list(): readonly { id: string; label: string; extensions: readonly string[] }[];
        forPath(path: string): readonly { id: string; label: string }[];
        find(path: string, preferredId?: string): { id: string; label: string } | undefined;
        compile(request: {
            path: string;
            source: string | Blob;
            files?: ReadonlyMap<string, string | Blob> | Record<string, string | Blob>;
            compiler?: string;
            format?: string;
            options?: Record<string, string | number | boolean>;
            signal?: AbortSignal;
            log?: (line: string) => void;
            clean?: boolean;
        }): Promise<LyreLabsCompileResult>;
    };
    readonly viewers: {
        list(): readonly LyreLabsViewerDescriptor[];
        get(id: string): LyreLabsViewerDescriptor | undefined;
        resolve(request: LyreLabsViewerInput): Promise<{
            primary: LyreLabsViewerDescriptor | undefined;
            compatible: readonly LyreLabsViewerDescriptor[];
        }>;
        mount(
            request: LyreLabsViewerInput & {
                host: HTMLElement;
                viewerId?: string;
                state?: Record<string, unknown>;
            },
        ): Promise<LyreLabsMountedViewer>;
    };
    readonly ide: {
        previewFile(
            request: LyreLabsViewerInput & {
                host: HTMLElement;
                viewerId?: string;
                state?: Record<string, unknown>;
            },
        ): Promise<LyreLabsMountedViewer>;
    };
}

export function useRuntimePaths() {
    const assets = useBaseUrl('runtime/lyrelabs/');
    const { appPath } = usePluginData('lyrelabs-runtime', 'lyrelabs-runtime') as {
        appPath: string | null;
    };
    return useMemo(() => ({ assets, api: appPath ?? assets }), [assets, appPath]);
}

export type RuntimePaths = ReturnType<typeof useRuntimePaths>;

let cachedRuntime: Promise<LyreLabsDocsRuntime> | undefined;
let viewerCssLoaded = false;

export function ensureViewerStyles(paths: RuntimePaths): void {
    if (viewerCssLoaded || typeof document === 'undefined') return;
    viewerCssLoaded = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('viewer.css', new URL(paths.assets, window.location.href)).href;
    document.head.append(link);
}

export function loadLyreLabsRuntime(paths: RuntimePaths): Promise<LyreLabsDocsRuntime> {
    if (!cachedRuntime) {
        const resolvedBase = new URL(paths.api, window.location.href).href;
        cachedRuntime = createBrowserRuntime(resolvedBase).catch((error) => {
            cachedRuntime = undefined;
            throw error;
        });
    }
    return cachedRuntime;
}
