// src/components/PlotlyChart.tsx
import { useColorMode } from '@docusaurus/theme-common';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useEffect, useRef, useState } from 'react';

interface PlotlyGlobal {
    react: (
        el: HTMLElement,
        data: Record<string, unknown>[],
        layout: Record<string, unknown>,
        config: Record<string, unknown>,
    ) => Promise<void>;
    purge: (el: HTMLElement) => void;
    Plots?: { resize: (el: HTMLElement) => void };
}

declare global {
    interface Window {
        Plotly?: PlotlyGlobal;
    }
}

export interface PlotlyChartProps {
    title?: string;
    caption?: string;
    data: Record<string, unknown>[];
    layout?: Record<string, unknown>;
    config?: Record<string, unknown>;
    height?: number;
}

let plotlyLoader: Promise<PlotlyGlobal> | null = null;

function loadPlotly(src: string): Promise<PlotlyGlobal> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Plotly runs in the browser only'));
    }
    if (window.Plotly) return Promise.resolve(window.Plotly);
    if (!plotlyLoader) {
        plotlyLoader = new Promise<PlotlyGlobal>((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>('script[data-lyrelabs-plotly]');
            if (existing) {
                existing.addEventListener('load', () =>
                    window.Plotly ? resolve(window.Plotly) : reject(new Error('Plotly failed to initialize')),
                );
                existing.addEventListener('error', () => reject(new Error('Failed to load Plotly script')));
                return;
            }
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.dataset.lyrelabsPlotly = '1';
            script.onload = () =>
                window.Plotly ? resolve(window.Plotly) : reject(new Error('Plotly failed to initialize'));
            script.onerror = () => reject(new Error('Failed to load Plotly script'));
            document.head.appendChild(script);
        });
    }
    return plotlyLoader;
}

function normalizeAxisTitle(title: unknown, textColor: string): unknown {
    if (typeof title === 'string') {
        return { text: title, font: { size: 12, color: textColor }, standoff: 10 };
    }
    if (title && typeof title === 'object' && !Array.isArray(title)) {
        const obj = title as Record<string, unknown>;
        return {
            standoff: 10,
            ...obj,
            font: {
                size: 12,
                color: textColor,
                ...((obj.font && typeof obj.font === 'object'
                    ? (obj.font as Record<string, unknown>)
                    : {}) as Record<string, unknown>),
            },
        };
    }
    return title;
}

function mergeAxis(
    base: Record<string, unknown>,
    override: unknown,
    textColor: string,
): Record<string, unknown> {
    if (!override || typeof override !== 'object' || Array.isArray(override)) return base;
    const merged: Record<string, unknown> = { ...base, ...(override as Record<string, unknown>) };
    if ('title' in merged) {
        merged.title = normalizeAxisTitle(merged.title, textColor);
    }
    return merged;
}

export default function PlotlyChart({
    title,
    caption,
    data,
    layout = {},
    config = {},
    height = 360,
}: PlotlyChartProps) {
    const { colorMode } = useColorMode();
    const plotlyUrl = useBaseUrl('/vendor/plotly-strict.min.js');
    const containerRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState<string | null>(null);

    const dataKey = JSON.stringify(data);
    const layoutKey = JSON.stringify(layout);
    const configKey = JSON.stringify(config);

    const layoutTitleText =
        typeof layout.title === 'string'
            ? layout.title
            : layout.title &&
                typeof layout.title === 'object' &&
                'text' in layout.title &&
                typeof (layout.title as { text?: unknown }).text === 'string'
              ? (layout.title as { text: string }).text
              : undefined;
    const resolvedTitle = title ?? layoutTitleText;

    useEffect(() => {
        let cancelled = false;
        const el = containerRef.current;
        if (!el) return;

        const dark = colorMode === 'dark';
        const textColor = dark ? '#e2e8f0' : '#253342';
        const gridColor = dark ? '#334155' : '#dce4ec';
        const zeroLine = dark ? '#475569' : '#94a3b8';

        const axisDefaults = {
            color: textColor,
            gridcolor: gridColor,
            zerolinecolor: zeroLine,
            automargin: true,
        };

        const parsedData = JSON.parse(dataKey) as Record<string, unknown>[];
        const parsedLayout = JSON.parse(layoutKey) as Record<string, unknown>;
        const parsedConfig = JSON.parse(configKey) as Record<string, unknown>;
        const { title: _omittedTitle, ...restLayout } = parsedLayout;
        const showLegend = parsedData.length > 1;

        const mergedLayout: Record<string, unknown> = {
            autosize: true,
            height,
            showlegend: showLegend,
            paper_bgcolor: 'rgba(0,0,0,0)',
            plot_bgcolor: 'rgba(0,0,0,0)',
            font: {
                family: 'Inter, ui-sans-serif, system-ui, sans-serif',
                color: textColor,
                size: 12,
            },
            margin: { l: 64, r: 24, t: showLegend ? 46 : 28, b: 60 },
            legend: {
                orientation: 'h',
                yanchor: 'bottom',
                y: 1.06,
                xanchor: 'left',
                x: 0,
            },
            ...restLayout,
            xaxis: mergeAxis(axisDefaults, restLayout.xaxis, textColor),
            yaxis: mergeAxis(axisDefaults, restLayout.yaxis, textColor),
        };
        if (restLayout.yaxis2) {
            mergedLayout.yaxis2 = mergeAxis(axisDefaults, restLayout.yaxis2, textColor);
        }

        const mergedConfig: Record<string, unknown> = {
            responsive: true,
            displaylogo: false,
            displayModeBar: 'hover',
            modeBarButtonsToRemove: ['lasso2d', 'select2d'],
            ...parsedConfig,
        };

        let observer: ResizeObserver | undefined;

        loadPlotly(plotlyUrl)
            .then(async (Plotly) => {
                if (cancelled || !el) return;
                await Plotly.react(el, parsedData, mergedLayout, mergedConfig);
                setError(null);
                if (typeof ResizeObserver !== 'undefined') {
                    observer = new ResizeObserver(() => {
                        Plotly.Plots?.resize(el);
                    });
                    observer.observe(el);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err instanceof Error ? err.message : String(err));
            });

        return () => {
            cancelled = true;
            observer?.disconnect();
            if (el && window.Plotly) {
                window.Plotly.purge(el);
            }
        };
    }, [colorMode, plotlyUrl, dataKey, layoutKey, configKey, height]);

    return (
        <figure className="plotly-figure">
            {resolvedTitle && <div className="plotly-title">{resolvedTitle}</div>}
            {error ? (
                <div className="plotly-fallback">
                    <strong>{resolvedTitle ?? 'Interactive chart'}</strong>
                    <p>{error}</p>
                </div>
            ) : (
                <div
                    ref={containerRef}
                    className="plotly-canvas"
                    style={{ minHeight: `${height}px` }}
                    role="img"
                    aria-label={resolvedTitle ?? caption ?? 'Interactive benchmark chart'}
                />
            )}
            {caption && <figcaption>{caption}</figcaption>}
        </figure>
    );
}
