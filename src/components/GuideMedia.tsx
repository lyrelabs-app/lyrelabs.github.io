// src/components/GuideMedia.tsx

import Link from '@docusaurus/Link';
import { useColorMode } from '@docusaurus/theme-common';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import React, { useEffect, useRef, useState } from 'react';

import catalogue from '../generated/media.json';

type Variant = { mode?: string; theme: string; language: string; src: string; poster?: string };
type Framing = {
    imageWidth: number;
    imageHeight: number;
    x: number;
    y: number;
    width: number;
    height: number;
    padding: number;
    maxZoom: number;
    highlight: boolean;
};
type Still = { src: string; framing?: Framing | null };
type Shot = Still & { alt: string; variants?: (Variant & Still)[] };
type Clip = {
    src: string;
    poster: string;
    title: string;
    description: string;
    chapter: string;
    variants?: Variant[];
};
const shots: Record<string, Shot> = catalogue.screenshots;
const clips: Record<string, Clip> = catalogue.walkthroughs;
const languages = [
    ...new Set([
        'en',
        ...Object.values(shots).flatMap((s) => s.variants?.map((v) => v.language) ?? []),
        ...Object.values(clips).flatMap((c) => c.variants?.map((v) => v.language) ?? []),
    ]),
];
const mediaLanguageKey = 'lyrelabs-docs-media-language';
function useMediaLanguage() {
    const {
        i18n: { currentLocale },
    } = useDocusaurusContext();
    const [language, setLanguage] = useState(currentLocale);
    useEffect(() => {
        const refresh = () => setLanguage(localStorage.getItem(mediaLanguageKey) || currentLocale);
        refresh();
        window.addEventListener('lyrelabs-media-language', refresh);
        return () => window.removeEventListener('lyrelabs-media-language', refresh);
    }, [currentLocale]);
    return language;
}
export function MediaPreferences() {
    const selected = useMediaLanguage();
    if (languages.length < 2) return null;
    return (
        <label className="media-language-control">
            Recording language{' '}
            <select
                value={languages.includes(selected) ? selected : 'en'}
                onChange={(event) => {
                    localStorage.setItem(mediaLanguageKey, event.currentTarget.value);
                    window.dispatchEvent(new Event('lyrelabs-media-language'));
                }}
            >
                {languages.map((id) => (
                    <option key={id} value={id}>
                        {id === 'de' ? 'Deutsch (preview)' : id === 'en' ? 'English' : id}
                    </option>
                ))}
            </select>
        </label>
    );
}

function useAppearance<
    T extends {
        src: string;
        theme?: string;
        mode?: string;
        language?: string;
        variants?: Variant[];
    },
>(entry: T | undefined): (T & { appearanceFallback?: string }) | undefined {
    const { colorMode } = useColorMode();
    const currentLocale = useMediaLanguage();
    if (!entry) return undefined;
    const variant = [currentLocale, currentLocale.split('-')[0], 'en']
        .map((language) =>
            entry.variants?.find(
                (v) => (v.mode ?? v.theme) === colorMode && v.language === language,
            ),
        )
        .find(Boolean);
    const theme = variant?.mode ?? variant?.theme ?? entry.mode ?? entry.theme ?? 'dark',
        language = variant?.language ?? entry.language ?? 'en';
    const appearanceFallback =
        theme !== colorMode || language !== currentLocale
            ? `Available in ${language.toUpperCase()}, ${theme} theme`
            : undefined;
    return { ...entry, ...variant, appearanceFallback };
}

const percent = (value: number) => `${value * 100}%`;

// Project the measured target into the preview. Only the image width changes,
// so the browser samples the original pixels at their intrinsic aspect ratio.
function screenshotLayout(frame: Framing) {
    const { x, y, width, height, imageWidth, imageHeight, padding, maxZoom } = frame;
    const ratio = imageWidth / imageHeight / (16 / 9);
    const fitImage = Math.min(1, ratio);
    const fitTarget = Math.min(1 / (width + 2 * padding), ratio / (height + 2 * padding));
    const scale = Math.max(fitImage, Math.min(fitImage * maxZoom, fitTarget));
    const offset = (center: number, size: number) =>
        percent(size < 1 ? (1 - size) / 2 : Math.min(0, Math.max(1 - size, 0.5 - center * size)));
    return { width: percent(scale), left: offset(x, scale), top: offset(y, scale / ratio) };
}

function useMediaUrl(path: string) {
    const local = useBaseUrl(path);
    const { siteConfig } = useDocusaurusContext();
    const origin = siteConfig.customFields?.mediaOrigin;
    return origin ? new URL(local, String(origin)).href : local;
}

function ScreenshotPreview({ shot }: { shot: Shot }) {
    const src = useMediaUrl(shot.src);
    return <ScreenshotLink shot={shot} src={src} eager={false} />;
}

function ScreenshotLink({ shot, src, eager }: { shot: Shot; src: string; eager: boolean }) {
    const frame = shot.framing;
    return (
        <a
            className={frame ? 'guide-screenshot is-framed' : 'guide-screenshot'}
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            title="Open full-size screenshot"
        >
            <span style={frame ? screenshotLayout(frame) : undefined}>
                <img
                    src={src}
                    alt={shot.alt}
                    width={frame?.imageWidth}
                    height={frame?.imageHeight}
                    loading={eager ? 'eager' : 'lazy'}
                    decoding="async"
                />
                {frame?.highlight && (
                    <span
                        className="screenshot-highlight"
                        style={{
                            left: percent(frame.x - frame.width / 2),
                            top: percent(frame.y - frame.height / 2),
                            width: percent(frame.width),
                            height: percent(frame.height),
                        }}
                    />
                )}
            </span>
        </a>
    );
}

// Keep the displayed crop and its link together until the next frame is decoded.
function PreviewStack({ shot, prefix = '' }: { shot: Shot; prefix?: string }) {
    const src = useMediaUrl(prefix + shot.src);
    const [frames, setFrames] = useState([{ shot, src }]);
    const visible = frames[frames.length - 1];
    const [failed, setFailed] = useState('');
    useEffect(() => {
        if (src === visible.src) return;
        let cancelled = false;
        const image = new Image();
        image.src = src;
        image.decode().then(
            () => {
                if (cancelled) return;
                const next = { shot, src };
                setFailed('');
                setFrames(window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? [next] : [visible, next]);
            },
            () => {
                if (!cancelled) setFailed(src);
            },
        );
        return () => { cancelled = true; };
    }, [src, shot, visible]);
    return (
        <div className="preview-stack" aria-busy={src !== visible.src && failed !== src}>
            {frames.map((frame) => (
                <div
                    key={frame.src}
                    inert={frame !== visible}
                    onAnimationEnd={() => {
                        if (frame === visible) setFrames([visible]);
                    }}
                >
                    <ScreenshotLink {...frame} eager />
                </div>
            ))}
            {failed === src && <span role="status">Preview unavailable</span>}
        </div>
    );
}

export function WorkspacePreview({ id, prefix }: { id: string; prefix?: string }) {
    const shot = useAppearance(shots[id]);
    return shot ? <PreviewStack shot={shot} prefix={prefix} /> : null;
}

export function Screenshot({ id }: { id: string }) {
    const shot = useAppearance(shots[id]);
    if (!shot)
        return (
            <p className="guide-media-unavailable">
                This screenshot requires a capture that has not been published yet.
            </p>
        );
    return (
        <figure className="guide-media">
            <ScreenshotPreview shot={shot} />
            <figcaption>
                {shot.alt}
                {shot.appearanceFallback && <small> · {shot.appearanceFallback}</small>}
            </figcaption>
        </figure>
    );
}

const walkthroughActivateEvent = 'lyrelabs-walkthrough-activate';
let nextPlayerId = 1;

function Player({ clip: original, id }: { clip: Clip; id?: string }) {
    const clip = useAppearance(original)!;
    const src = useMediaUrl(clip.src);
    const poster = useMediaUrl(clip.poster);
    const [active, setActive] = useState(false);
    const playerId = useRef<string>(id || `player-${nextPlayerId++}`);
    const container = useRef<HTMLElement>(null);
    const video = useRef<HTMLVideoElement>(null);

    // Release decoder when theme/language switches or another video starts playing.
    useEffect(() => {
        setActive(false);
    }, [src]);

    useEffect(() => {
        const onActivate = (event: Event) => {
            const targetId = (event as CustomEvent<string>).detail;
            if (targetId !== playerId.current) {
                video.current?.pause();
                setActive(false);
            }
        };
        window.addEventListener(walkthroughActivateEvent, onActivate);
        return () => window.removeEventListener(walkthroughActivateEvent, onActivate);
    }, []);

    // Unmount active video decoder when scrolled out of view so browser memory stays bounded.
    useEffect(() => {
        if (!active) return;
        const host = container.current;
        if (!host || !('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) {
                    video.current?.pause();
                    setActive(false);
                }
            },
            { threshold: 0.15 },
        );
        observer.observe(host);
        return () => observer.disconnect();
    }, [active]);

    const activate = () => {
        window.dispatchEvent(
            new CustomEvent(walkthroughActivateEvent, { detail: playerId.current }),
        );
        setActive(true);
    };

    return (
        <figure className="guide-media guide-video" ref={container}>
            {active ? (
                <video
                    key={src}
                    ref={video}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                    preload="metadata"
                    poster={poster}
                    aria-label={clip.title}
                >
                    <source src={src} type="video/webm" />
                    <a href={src}>Open {clip.title}</a>
                </video>
            ) : (
                <button
                    type="button"
                    className="guide-video-poster"
                    onClick={activate}
                    aria-label={`Play walkthrough: ${clip.title}`}
                >
                    <img src={poster} alt={clip.title} loading="lazy" decoding="async" />
                    <span className="guide-video-play" aria-hidden="true">
                        <span className="guide-video-play-badge">▶ Play walkthrough</span>
                    </span>
                </button>
            )}
            <figcaption>
                <span>
                    {clip.description}
                    {clip.appearanceFallback && <small> · {clip.appearanceFallback}</small>}
                </span>
                <a href={src} target="_blank" rel="noopener noreferrer">
                    Open video ↗
                </a>
            </figcaption>
        </figure>
    );
}

export function Walkthrough({ id }: { id: string }) {
    const clip = clips[id];
    return clip ? (
        <Player clip={clip} id={`inline-${id}`} />
    ) : (
        <p className="guide-media-unavailable">
            The recording for this procedure is not yet published. Follow the written instructions
            above.
        </p>
    );
}

function walkthroughCategory(clip: Clip): string {
    const chapter = clip.chapter.toLowerCase();
    if (/publishing|latex|typst|quarto|references/.test(chapter)) return 'TeXlyre';
    if (/ide-and-tasks/.test(chapter)) return 'CodeLyre';
    if (/datasets/.test(chapter)) return 'DataLyre';
    if (/evaluation/.test(chapter)) return 'MLyre';
    if (/scientific/.test(chapter)) return 'SciLyre';
    if (/cad-design/.test(chapter)) return 'CADLyre';
    if (/circuit/.test(chapter)) return 'CircLyre';
    if (/simulation/.test(chapter)) return 'SimLyre';
    if (/psychopy/.test(chapter)) return 'ExpLyre';
    return 'Workspace';
}

const WALKTHROUGHS_PER_PAGE = 9;

export function WalkthroughGallery() {
    const entries = Object.entries(clips);
    const categories = ['All', ...new Set(entries.map(([, clip]) => walkthroughCategory(clip)))];
    const [category, setCategory] = useState('All');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);

    const normalizedQuery = query.trim().toLowerCase();
    const filtered = entries.filter(([id, clip]) => {
        if (category !== 'All' && walkthroughCategory(clip) !== category) return false;
        if (!normalizedQuery) return true;
        return (
            id.toLowerCase().includes(normalizedQuery) ||
            clip.title.toLowerCase().includes(normalizedQuery) ||
            clip.description.toLowerCase().includes(normalizedQuery)
        );
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / WALKTHROUGHS_PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * WALKTHROUGHS_PER_PAGE;
    const visible = filtered.slice(start, start + WALKTHROUGHS_PER_PAGE);

    const stopActive = () => {
        window.dispatchEvent(new CustomEvent(walkthroughActivateEvent, { detail: '' }));
    };

    const selectCategory = (next: string) => {
        stopActive();
        setCategory(next);
        setPage(1);
    };

    const selectPage = (next: number) => {
        stopActive();
        setPage(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return entries.length ? (
        <>
            <MediaPreferences />
            <div className="walkthrough-controls">
                <div className="walkthrough-filters" role="group" aria-label="Filter by app">
                    {categories.map((item) => (
                        <button
                            key={item}
                            type="button"
                            className="walkthrough-filter"
                            aria-pressed={category === item}
                            onClick={() => selectCategory(item)}
                        >
                            {item}
                        </button>
                    ))}
                </div>
                <input
                    type="search"
                    className="walkthrough-search"
                    placeholder="Filter walkthroughs…"
                    aria-label="Filter walkthroughs"
                    value={query}
                    onChange={(event) => {
                        stopActive();
                        setQuery(event.currentTarget.value);
                        setPage(1);
                    }}
                />
            </div>
            {visible.length ? (
                <div className="walkthrough-grid">
                    {visible.map(([id, clip]) => (
                        <article className="guide-card" key={id} id={id}>
                            <h2>{clip.title}</h2>
                            <Player clip={clip} id={`gallery-${id}`} />
                            <Link to={clip.chapter}>Read the guide →</Link>
                        </article>
                    ))}
                </div>
            ) : (
                <p>No walkthroughs match the current filter.</p>
            )}
            {filtered.length > WALKTHROUGHS_PER_PAGE && (
                <nav className="walkthrough-pagination" aria-label="Walkthrough pages">
                    <span>
                        Showing {start + 1}–{Math.min(start + visible.length, filtered.length)} of{' '}
                        {filtered.length} walkthroughs
                    </span>
                    <div className="walkthrough-pagination-buttons">
                        <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => selectPage(currentPage - 1)}
                        >
                            <PageArrow previous /> Previous
                        </button>
                        {Array.from({ length: totalPages }, (_, index) => index + 1).map((n) => (
                            <button
                                key={n}
                                type="button"
                                aria-current={n === currentPage ? 'page' : undefined}
                                onClick={() => selectPage(n)}
                            >
                                {n}
                            </button>
                        ))}
                        <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => selectPage(currentPage + 1)}
                        >
                            Next <PageArrow />
                        </button>
                    </div>
                </nav>
            )}
        </>
    ) : (
        <p>No recordings have been published yet. Use the written guides for each procedure.</p>
    );
}

function PageArrow({ previous = false }: { previous?: boolean }) {
    return (
        <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d={previous ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
        </svg>
    );
}

const coverHighlights = {
    'texlyre-touying': 'Compile Typst slides to SVG and play animations in the browser.',
    'cad-shaft-preview': 'Inspect how parts fit together in a 3D assembly.',
    'circuit-editor': 'Simulate a circuit and track voltage over time.',
    'optical-diffraction': 'Change the slit spacing and compare interference patterns.',
    'maze-running': 'Build a 3D environment and explore it with keyboard controls.',
    'evaluation-reports': 'Turn evaluation results into reports with charts.',
    'texlyre-source': 'Edit a manuscript and preview the compiled pages side by side.',
    'pca-controls': 'Explore principal components in a 3D plot.',
    'spatial-annotations': 'Attach annotations to locations on a molecular structure.',
    'texlyre-latex-editor': 'Compile LaTeX to PDF and jump from a passage to its source.',
    'texlyre-asciidoc-compiler': 'Preview AsciiDoc and export the report as a PDF.',
    'texlyre-bibtex-cleaner': 'Find and merge duplicate bibliography entries.',
    'texlyre-reference-library': 'Organise references and insert citations into a manuscript.',
    'simulation-scene': 'Adjust simulation controls while agents navigate a scene.',
};

const highlights = Object.entries(coverHighlights)
    .filter(([id]) => id in shots)
    .slice(0, 6)
    .map(([id, caption]) => ({ id, caption }));

export function WorkspaceCarousel() {
    const [index, setIndex] = useState(0);
    if (!highlights.length) return null;
    return (
        <section className="workspace-carousel" aria-label="Workspace preview">
            <WorkspacePreview id={highlights[index].id} />
            <CarouselControls items={highlights} index={index} select={setIndex} />
        </section>
    );
}

export function CarouselControls({ items, index, select, children }: {
    items: readonly { id: string; caption: string }[];
    index: number;
    select(index: number): void;
    children?: React.ReactNode;
}) {
    return (
        <>
            <div className="carousel-toolbar">
                {items.length > 1 && (
                    <button
                        type="button"
                        aria-label="Previous preview"
                        onClick={() =>
                            select((index + items.length - 1) % items.length)
                        }
                    >
                        <PageArrow previous />
                    </button>
                )}
                <div className="carousel-caption" aria-live="polite" aria-atomic="true">
                    {children ?? items.map(({ id, caption }, i) => (
                        <span key={id} aria-hidden={i !== index}>
                            {caption}
                        </span>
                    ))}
                </div>
                {items.length > 1 && (
                    <button
                        type="button"
                        aria-label="Next preview"
                        onClick={() => select((index + 1) % items.length)}
                    >
                        <PageArrow />
                    </button>
                )}
            </div>
            {items.length > 1 && (
                <div className="carousel-dots">
                    {items.map(({ id, caption }, i) => (
                        <button
                            type="button"
                            key={id}
                            aria-label={caption}
                            aria-current={i === index ? 'true' : undefined}
                            onClick={() => select(i)}
                        />
                    ))}
                </div>
            )}
        </>
    );
}
